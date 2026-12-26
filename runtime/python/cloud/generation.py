"""Hosted Character Core jobs: bounded operator spending and durable validated commit."""

import asyncio
from contextlib import aclosing

import anyio
import json
import time
from decimal import Decimal
from typing import Literal
from pydantic import Field, StrictBool, BaseModel
from python.api.chat import ChatRequest, ChatMessage, SessionSettings, _load_settings, _session_identity
from python.core.generation import generate_events
from python.core.prompt_compiler import compile_prompt
from python.core.schemas import GenerationOutputWithMemory, GenerationOutput, RuntimeState
from python.storage import generations, memories, db as storage
from python.storage.context import get_db_path
from python.providers.deepseek import DeepSeekProvider
from .contracts import ROUTES, TARIFF
from .meter import CostMeter, MeteredProvider, call_bound, MAX_OUTPUT, MAX_PROMPT_BYTES
from .safety import declared_sfw
from .backups import storage_usage
from .store import CloudError, fingerprint, run_attached_transaction
from .router import (DEEPSEEK, MIMO, GO_TARIFFS, select_model, operator_provider, public_route,
                     require_current_consent, OPENROUTER_TARIFFS, or_provider)
from .router import OPENROUTER_ROUTE_TARIFFS
from .model_choices import CHOICES

CHARACTER_CONSTRAINTS = (
    "\nKeep the character's established voice, familiarity and speech style. "
    "Do not invent the user's past, work, feelings, expressions or actions. "
    "Only treat user facts stated in this conversation or saved memory as known. "
    "Roleplay your own character's actions; let the user choose theirs. "
    "If a user fact is missing, ask naturally or leave it open."
)


def standard_credit_ceiling(config):
    tariffs = {
        "deepseek": (TARIFF,),
        "openrouter": (OPENROUTER_TARIFFS[or_provider.DEEPSEEK],),
        "opencode-go": (GO_TARIFFS[DEEPSEEK], GO_TARIFFS[MIMO]),
    }[config.operator_backend]
    return TARIFF.credits(max(3 * (MAX_PROMPT_BYTES * tariff.input_miss + MAX_OUTPUT * tariff.output)
                              for tariff in tariffs))


class CloudChat(ChatRequest):
    quote_id: str | None = Field(default=None, max_length=128)
    max_credits: int | None = Field(default=None, ge=0)
    session_id: str = Field(default="default", min_length=1, max_length=200)
    route_profile: Literal["auto", "structured", "contributor"] = "auto"
    contributor_training_consent: StrictBool = False
    provider_training_consent: StrictBool = False


class OneShotChat(BaseModel):
    session_id: str = Field(min_length=1, max_length=200)
    generation_id: str = Field(min_length=1, max_length=128)
    model_id: str = "cloud-standard"
    text: str = Field(min_length=1, max_length=12000)
    character_id: str | None = Field(default=None, max_length=80)
    history_revision: str | None = Field(default=None, pattern=r"^[a-f0-9]{64}$")
    max_credits: int = Field(ge=0)
    regenerate_message_id: int | None = Field(default=None, gt=0)
    temperature: float | None = None
    system_prompt: str | None = None
    route_profile: Literal["auto", "structured"] = "auto"

    def replay_body(self):
        options = {"regenerate_message_id", "temperature", "system_prompt", "route_profile"}
        # Keep fingerprints of openings created before these options were added.
        return {"one_shot": {**self.model_dump(exclude=options),
                             **self.model_dump(include=options, exclude_defaults=True)}}


class StreamUpdates:
    def __init__(self):
        self.events = []
        self.ready = asyncio.Event()

    def emit(self, kind, data):
        self.events.append((kind, data))
        self.ready.set()

    async def read(self, task):
        index = 0
        while True:
            while index < len(self.events):
                event = self.events[index]
                index += 1
                yield event
            if task.done():
                return
            self.ready.clear()
            await self.ready.wait()


def public_result(result):
    return {
        k: v
        for k, v in result.items()
        if k
        in {
            "generation_id",
            "session_id",
            "status",
            "reply",
            "full",
            "state",
            "telemetry",
            "validation",
            "generation_config",
            "user_id",
            "assistant_id",
            "charged_credits",
            "error",
            "reasoning_summary",
            "reasoning_summary_status",
        }
    }


class CloudGenerations:
    def __init__(self, store, queue, sync, locks, transport=None):
        self.store, self.queue, self.sync, self.locks, self.transport = (
            store,
            queue,
            sync,
            locks,
            transport,
        )
        self.tasks = {}
        self.progress = {}
        self.updates = {}

    async def prepare(self, owner, req, *, capture_history_revision=False, opening=None, require_existing=False):
        if not self.store.config.inference_enabled:
            raise CloudError("inference_awaiting_acceptance", 503)
        if req.model_id not in ROUTES:
            raise CloudError("cloud_route_not_available")
        if (
            req.allow_nsfw
            or not req.messages
            or len(req.messages) > 200
            or req.messages[-1].role != "user"
            or any(m.role not in {"user", "assistant"} for m in req.messages)
        ):
            raise CloudError("invalid_cloud_conversation")
        from python.storage import conversation
        messages = [m.model_dump() for m in req.messages]
        if opening is not None:
            messages.insert(0, {"role": "assistant", "content": opening.intro})
            virtual_revision = fingerprint({"opening": opening.model_dump(), "messages": messages[:-1]})
            req = req.model_copy(update={"history_revision": virtual_revision})
        elif req.context_mode == "stored":
            if not req.history_revision and not (capture_history_revision and req.history_revision is None):
                raise CloudError("history_revision_required", 409)
            try:
                messages, revision = await conversation.resolve_messages_with_revision(
                    req.session_id, messages, req.regenerate_message_id, req.history_revision,
                    capture_revision=capture_history_revision, require_existing=require_existing,
                )
            except generations.Conflict as exc:
                raise CloudError("history_revision_conflict", 409) from exc
            except ValueError as exc:
                raise CloudError("stored_context_budget_exceeded", 413) from exc
            # Fingerprint the captured revision exactly as the subsequent generation request will carry it.
            if req.history_revision is None:
                req = req.model_copy(update={"history_revision": revision})
        settings = opening if opening is not None else await _load_settings(req.session_id)
        compiled = compile_prompt(
            character_id=settings.character_id,
            persona_id=settings.persona_id,
            world_id=settings.world_id,
            extra_system_prompt=req.system_prompt or settings.system_prompt,
            library_binding=settings.library_binding.model_dump()
            if settings.library_binding
            else None,
        )
        declared_sfw(compiled.model_dump())
        state = (RuntimeState(session_id=req.session_id, character_id=settings.character_id)
                 if opening is not None else await generations.load_state(req.session_id, settings.model_dump()))
        if req.regenerate_message_id:
            import aiosqlite
            from python.storage.context import get_db_path
            from python.storage import db as storage
            async with aiosqlite.connect(get_db_path(storage.DB_PATH)) as db:
                tail = await (await db.execute("SELECT id,role FROM chat_history WHERE session_id=? ORDER BY id DESC LIMIT 1", (req.session_id,))).fetchone()
                prior = await (await db.execute("SELECT content FROM chat_history WHERE session_id=? AND role='user' AND id<? ORDER BY id DESC LIMIT 1", (req.session_id, req.regenerate_message_id))).fetchone()
            if not tail or tail[0] != req.regenerate_message_id or tail[1] != "assistant" or not prior or messages[-1]["content"] != prior[0]:
                raise CloudError("regeneration_conflict", 409)
            try:
                state = await generations.state_before(req.session_id, req.regenerate_message_id, settings.model_dump())
            except generations.Conflict as exc:
                raise CloudError('historical_state_unavailable', 409) from exc
        memory_ctx = scope = None
        if opening is None:
            try:
                pinned_scope = await memories.session_scope(settings.model_dump())
            except generations.Conflict as exc:
                raise CloudError("memory_scope_revision_conflict", 409) from exc
            if await memories.session_enabled(req.session_id):
                scope = pinned_scope
                memory_ctx = await memories.prepare(
                    scope, "\n".join(m["content"] for m in messages[-2:]),
                    exclude_after=(req.session_id, req.regenerate_message_id) if req.regenerate_message_id else None,
                )
        snapshot = compiled.sections.get("portable_snapshot")
        if snapshot:
            from python.core.portable_prompt import compile_portable

            compiled = compile_portable(snapshot, messages)
        # Retrieval duration is telemetry, not a change to the quoted content.
        screened_memory = {**memory_ctx, "trace": {k: v for k, v in memory_ctx["trace"].items()
                                                  if k != "retrieval_ms"}} if memory_ctx else None
        screening = {
            "compiled": compiled.model_dump(),
            "state": state.model_dump(),
            "memory": screened_memory,
            "messages": messages,
        }
        config = self.store.config
        constraints = CHARACTER_CONSTRAINTS if config.operator_backend == "openrouter" else ""
        screening["character_constraints"] = constraints
        require_current_consent(self.store, owner)
        model = ROUTES[req.model_id].model
        tariff = TARIFF
        billable = ROUTES[req.model_id].payer == "operator"
        if billable:
            if req.model_id in CHOICES and config.operator_backend != "openrouter":
                raise CloudError("cloud_route_not_available", 503)
            if config.operator_backend == "opencode-go":
                model = select_model(req.route_profile,
                    context_bytes=len(json.dumps(screening, ensure_ascii=False).encode()),
                    training_consent=req.contributor_training_consent,
                    region_approved=config.go_muse_region_approved)
                tariff = GO_TARIFFS[model]
            elif config.operator_backend == "openrouter":
                if req.route_profile == "contributor":
                    raise CloudError("cloud_route_profile_not_available")
                model = CHOICES[req.model_id]["model"] if req.model_id in CHOICES else or_provider.DEEPSEEK
                tariff = OPENROUTER_ROUTE_TARIFFS[req.model_id] if req.model_id in CHOICES else OPENROUTER_TARIFFS[model]
            elif req.route_profile != "auto":
                raise CloudError("cloud_route_profile_not_available")
            provider = operator_provider(config, model=model,
                session=owner + ":" + req.session_id, transport=self.transport,
                training_consent=req.contributor_training_consent, route_id=req.model_id)
        else:
            if req.route_profile != "auto":
                raise CloudError("cloud_route_profile_not_available")
            key = self.store.secret(owner, "deepseek")
            if not key:
                raise CloudError("provider_key_not_configured", 503)
            provider = DeepSeekProvider(api_key=key, transport=self.transport)
        schema = (
            GenerationOutputWithMemory if memory_ctx is not None else GenerationOutput
        ).model_json_schema()
        bound_messages = [
            {
                "role": "system",
                "content": compiled.system_prompt
                + json.dumps(schema, ensure_ascii=False)
                + state.model_dump_json()
                + json.dumps(screened_memory, ensure_ascii=False)
                + constraints
                + "x" * 1800,
            },
            *messages,
        ]
        if compiled.ordered_messages:
            bound_messages.extend(compiled.ordered_messages)
        model_bound = call_bound(bound_messages, output=getattr(provider, "max_output", MAX_OUTPUT), tariff=tariff)
        cost = 3 * model_bound if billable else 0
        if billable:
            # Bound generation by spendable credits without locking the wallet.
            wallet_budget = self.store.balance(owner) * 100_000 // TARIFF.markup
            input_bound = call_bound(bound_messages, output=0, tariff=tariff)
            affordable_output = (wallet_budget - input_bound) // tariff.output
            if affordable_output < 128:
                raise CloudError("insufficient_credits", 402)
            provider.max_output = min(getattr(provider, "max_output", MAX_OUTPUT), affordable_output)
            cost = min(3 * call_bound(bound_messages, output=provider.max_output, tariff=tariff), wallet_budget)
        body = req.model_dump(exclude={"stream", "generation_id", "quote_id", "max_credits", "provider_training_consent"})
        return {
            "hash": fingerprint({"request": body, "snapshot": screening,
                "provider": config.operator_backend, "model": model,
                "route_choice": CHOICES.get(req.model_id),
                "tariff": tariff.version, "safety_screening": False,
                "cost_limit": cost, "max_output": provider.max_output if billable else MAX_OUTPUT}),
            "body": body,
            "cost": cost,
            "credits": TARIFF.credits(cost) if billable else 0,
            "compiled": compiled,
            "messages": messages,
            "state": state,
            "memory": memory_ctx,
            "scope": scope,
            "screening": screening,
            "provider": provider,
            "model": model,
            "tariff": tariff,
            "temperature": req.temperature if req.temperature is not None else settings.temperature,
            "settings_snapshot": {**settings.model_dump(),'system_prompt':req.system_prompt or settings.system_prompt,
                'temperature':req.temperature if req.temperature is not None else settings.temperature},
            "character_constraints": constraints,
            "character_name": _session_identity(settings)["character_name"] or "",
        }

    async def quote(self, owner, req, *, resolve_history=False):
        prepared = await self.prepare(owner, req, capture_history_revision=resolve_history)
        q = self.store.quote(
            owner, prepared["hash"], prepared["credits"], prepared["cost"], req.model_id,
            provider_tariff=prepared["tariff"].version,
        )
        return {
            "quote_id": q,
            **({"history_revision": prepared["body"]["history_revision"]}
               if resolve_history and req.context_mode == "stored" else {}),
            "max_credits": prepared["credits"],
            "max_cost_usd": str(Decimal(prepared["cost"]) / 1_000_000_000),
            "expires_in": 120,
            "route": public_route(self.store.config, prepared["model"], route_id=req.model_id)
                if ROUTES[req.model_id].payer == "operator" else {**ROUTES[req.model_id].public(), "safety": {"enabled": False}},
            "tariff": prepared["tariff"].version,
            "credit_tariff": TARIFF.version,
            "credit_reservation": False,
            "safety_screening": False,
            "max_output_tokens": getattr(prepared["provider"], "max_output", MAX_OUTPUT),
            "includes": ["cache_miss", "up_to_three_attempts_within_limit"]
                + (["reasoning_tokens"] if getattr(prepared["provider"], "reasoning_effort", None) else []),
        }

    async def one_shot(self, owner, body):
        import re
        from .public_pages import official_character

        if not body.text.strip():
            raise CloudError("invalid_cloud_conversation")
        if CHOICES.get(body.model_id, {}).get("training"):
            raise CloudError("provider_training_consent_required", 403)
        opening = None
        if body.character_id is not None:
            if (body.history_revision is not None or body.regenerate_message_id is not None or
                    body.temperature is not None or body.system_prompt is not None or body.route_profile != "auto" or not re.fullmatch(
                    r"chat_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", body.session_id)):
                raise CloudError("invalid_conversation_opening")
            card = official_character(body.character_id, include_opening=True)
            if card is None:
                raise CloudError("character_not_found", 404)
            data = card["opening"]
            intro = data["intro"].strip()
            if not intro or len(intro) > 10000:
                raise CloudError("invalid_conversation_opening")
            opening = SessionSettings(session_id=body.session_id, character_id=body.character_id, intro=intro,
                                      temperature=data.get("recommended_generation", {}).get("temperature", .8))
        elif body.history_revision is None:
            raise CloudError("history_revision_required", 409)
        elif body.model_id != "cloud-standard":
            raise CloudError("cloud_quote_required", 400)
        req = CloudChat(model_id=body.model_id, generation_id=body.generation_id, session_id=body.session_id,
                        messages=[ChatMessage(role="user", content=body.text)], context_mode="stored",
                        history_revision=body.history_revision, max_credits=body.max_credits,
                        regenerate_message_id=body.regenerate_message_id, temperature=body.temperature,
                        system_prompt=body.system_prompt, route_profile=body.route_profile)
        return await self.start(owner, req, one_shot=body, opening=opening)

    async def start(self, owner, req, *, one_shot=None, opening=None):
        from python.storage.context import storage_context, CURRENT_STORAGE

        if CHOICES.get(req.model_id, {}).get("training") and not req.provider_training_consent:
            raise CloudError("provider_training_consent_required", 403)

        async with self.locks.setdefault(owner, asyncio.Lock()):
            with self.store.read() as db:
                existing = db.execute(
                    "SELECT * FROM operations WHERE owner=? AND id=?", (owner, req.generation_id)
                ).fetchone()
            if existing:
                # Core fingerprint stays stable even after the successful turn advances state.
                body = req.model_dump(
                    exclude={"stream", "generation_id", "quote_id", "max_credits", "provider_training_consent"}
                )
                import aiosqlite

                async with aiosqlite.connect(get_db_path(storage.DB_PATH)) as con:
                    rows = await con.execute_fetchall(
                        "SELECT fingerprint,result_json,status FROM generations WHERE generation_id=? AND session_id=? AND valid=1",
                        (req.generation_id, req.session_id),
                    )
                expected = one_shot.replay_body() if one_shot is not None else body
                if not rows or rows[0][0] != generations.fingerprint(expected):
                    raise CloudError("generation_conflict", 409)
                row = rows[0]
                if row[2] == "pending":
                    task = self.tasks.get((owner, req.generation_id))
                    if task:
                        return task
                    raise CloudError("generation_pending", 409)
                future = asyncio.get_running_loop().create_future()
                recovered = public_result(json.loads(row[1] or "{}"))
                recovered["charged_credits"] = existing["charged_credits"]
                future.set_result(recovered)
                return future
            path = get_db_path(storage.DB_PATH)
            if await anyio.to_thread.run_sync(storage_usage, path.parent) + 128_000 > self.store.entitlements(owner).storage_bytes:
                raise CloudError("cloud_storage_full", 413)
            erasure_revision = await generations.erasure_revision() if opening is None else None
            prepared = await self.prepare(owner, req, opening=opening,
                                          require_existing=one_shot is not None and opening is None)
            if one_shot is not None:
                if one_shot.max_credits < prepared["credits"]:
                    raise CloudError("quote_not_accepted", 409)
                bound = {"credits": prepared["credits"], "cost": prepared["cost"], "route": req.model_id}
                stored_body = one_shot.replay_body()
            else:
                bound = None
                stored_body = prepared["body"]
            admission = self.queue.reserve(self.store.entitlements(owner).queue_weight)
            try:
                self.store.reserve(
                    owner, req.generation_id, prepared["hash"], req.quote_id, req.max_credits,
                    provider_tariff=prepared["tariff"].version, label=prepared["character_name"][:60], prepared_quote=bound,
                    awaiting_dispatch=opening is not None,
                )
                try:
                    if opening is not None:
                        await anyio.to_thread.run_sync(generations.reserve_opening, path, req.generation_id,
                                                       req.session_id, stored_body)
                        self.store.allow_dispatch(owner, req.generation_id)
                    else:
                        if one_shot is not None:
                            # Keep the replay fingerprint stable and fence the actual history revision.
                            stored_body = {**stored_body, "history_revision": prepared["body"]["history_revision"],
                                           "context_mode": "stored"}
                        await generations.reserve(req.generation_id, req.session_id, stored_body,
                                                  expected_erasure_revision=erasure_revision,
                                                  replay_body=one_shot.replay_body() if one_shot is not None else None)
                    if CHOICES.get(req.model_id, {}).get("training"):
                        from .auth import provider_consent_version
                        prepared["provider_consent"] = {
                            "route_id": req.model_id, "quote_id": req.quote_id,
                            "version": provider_consent_version(self.store.config),
                            "training": True, "accepted_at": int(time.time()),
                        }
                        # Persist the explicit agreement before any provider communication.
                        async with generations.transaction() as db:
                            updated = await db.execute(
                                "UPDATE generations SET result_json=? WHERE generation_id=? AND status='pending' AND valid=1",
                                (json.dumps({"provider_consent": prepared["provider_consent"]}), req.generation_id),
                            )
                            if updated.rowcount != 1:
                                raise generations.Conflict("generation cancelled before consent was recorded")
                except BaseException as exc:
                    self.store.settle(owner, req.generation_id, 0, success=False)
                    if isinstance(exc, generations.Conflict):
                        raise CloudError("generation_context_changed", 409) from exc
                    raise
            except BaseException:
                self.queue.release(admission)
                raise
            context = CURRENT_STORAGE.get()

            key = (owner, req.generation_id)
            updates = StreamUpdates()
            self.updates[key] = updates
            if one_shot is not None and opening is None:
                updates.emit("quote", {"max_credits": prepared["credits"], "credit_reservation": True,
                    "route": public_route(self.store.config, prepared["model"], route_id=req.model_id)})

            async def job():
                with storage_context(context):
                    return await self.run(owner, req, prepared, admission=admission, updates=updates, opening=opening)

            def finished(task):
                self.queue.release(admission)
                updates.ready.set()
                self.tasks.pop(key, None)
                self.updates.pop(key, None)

            task = asyncio.create_task(job())
            self.tasks[key] = task
            task.add_done_callback(finished)
            return task

    async def run(self, owner, req, prepared, *, admission, updates, opening=None):
        meter = CostMeter(prepared["cost"])
        started = previous = time.perf_counter()
        stages = {}
        phase = None
        def advance(stage):
            nonlocal previous, phase
            now = time.perf_counter()
            if phase:
                stages[phase] = round((now - previous) * 1000, 2)
            phase, previous = stage, now
            self.progress[(owner, req.generation_id)] = {"stage": stage, "elapsed_ms": round((now-started)*1000, 2)}
            updates.emit("progress", self.progress[(owner, req.generation_id)])
            while len(self.progress) > 128:
                self.progress.pop(next(iter(self.progress)))
        advance("queue")
        result = {"status": "failed", "reply": "", "full": "", "error": "generation_failed"}
        try:
            await admission
            async with self.locks[owner]:
                advance("generation")
                provider = MeteredProvider(
                    prepared["provider"], meter, ROUTES[req.model_id].payer == "operator",
                    tariff=prepared["tariff"],
                )
                events = generate_events(
                    provider,
                    model=prepared["model"],
                    messages=prepared["messages"],
                    compiled=prepared["compiled"],
                    state=prepared["state"],
                    requested={"temperature": prepared["temperature"], "max_tokens": MAX_OUTPUT},
                    generation_id=req.generation_id,
                    memory=prepared["memory"],
                    validation_error_budget=1024,
                    character_constraints=prepared["character_constraints"],
                )
                async with aclosing(events):
                    async for event in events:
                        match event["type"]:
                            case "token":
                                updates.emit("delta", {"text": event["token"]})
                            case "reset":
                                updates.emit("delta", {"text": "", "reset": True})
                            case "result":
                                result = event["result"]
                meter.close_pending()
                if meter.provider_error:
                    raise CloudError(meter.provider_error, 503)
                if meter.uncertain:
                    # Stop additional calls after an unverifiable provider bill.
                    raise CloudError("provider_usage_unavailable", 503)
                if result["status"] != "completed":
                    raise CloudError("generation_validation_failed", 422)
                advance("save")
                result["cloud_accounting"] = {"cost": meter.total, "review_required": meter.uncertain}
                if "provider_consent" in prepared:
                    result["provider_consent"] = prepared["provider_consent"]
                # No raw attempts/prompts retained in hosted operations or debug responses.
                result = {
                    k: v
                    for k, v in result.items()
                    if k not in {"attempts", "raw_prompt", "compiled"}
                }
                growth = (
                    len(json.dumps(result, ensure_ascii=False).encode()) * 4
                    + len(req.messages[-1].content.encode())
                    + 32_768
                )
                if (
                    await anyio.to_thread.run_sync(storage_usage, get_db_path(storage.DB_PATH).parent) + growth
                    + (len(opening.intro.encode()) * 3 if opening is not None else 0)
                    > self.store.entitlements(owner).storage_bytes
                ):
                    raise CloudError("cloud_storage_full", 413)
                if req.regenerate_message_id:
                    result["replace_message_id"] = req.regenerate_message_id
                result.setdefault("telemetry", {})["cloud_stages_ms"] = stages
                result = await run_attached_transaction(generations.finish(
                    req.generation_id,
                    result,
                    req.messages[-1].model_dump(),
                    req.model_id,
                    memory_scope=prepared["scope"],
                    memory_turn=prepared["state"].turn + 1,
                    evidence_text=req.messages[-1].content,
                    cloud_revision=(self.store.path, owner),
                    settings_snapshot=prepared['settings_snapshot'],
                    opening=opening.model_dump() if opening is not None else None,
                ))
                stages["save"] = round((time.perf_counter()-previous)*1000, 2)
                result.setdefault("telemetry", {})["cloud_stages_ms"] = stages
        except (Exception, asyncio.CancelledError) as exc:
            meter.close_pending()
            result = {
                "generation_id": req.generation_id,
                "session_id": req.session_id,
                "status": "cancelled" if isinstance(exc, asyncio.CancelledError) else "failed",
                "reply": "",
                "full": "",
                "error": exc.code if isinstance(exc, CloudError) else "generation_failed",
                "charged_credits": 0,
                "cloud_accounting": {"cost": meter.total, "review_required": meter.uncertain,
                    "review_reason": meter.review_reason, "provider_error": meter.provider_error},
            }
            # Preserve a terminal failure for durable replay. A prior
            # explicit cancellation wins inside finish; no conversation is saved.
            if "provider_consent" in prepared:
                result["provider_consent"] = prepared["provider_consent"]
            result = await generations.finish(req.generation_id, result, None, req.model_id)
        success = result.get("status") == "completed"
        settlement = self.store.settle(owner, req.generation_id, meter.total, success=success,
            review_required=meter.uncertain, review_reason=meter.review_reason)
        result["charged_credits"] = settlement["charged_credits"]
        return public_result(result)

    async def shutdown(self):
        tasks = list(self.tasks.values())
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
