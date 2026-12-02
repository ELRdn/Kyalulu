"""End-to-end hosted one-shot admission, preview and terminal accounting."""
import asyncio
import json
import re
import sqlite3
from contextlib import closing
from uuid import uuid4

import httpx
import pytest

from python.cloud.app import create_app
from python.cloud.auth import SESSION_COOKIE
from python.providers.openrouter import DEEPSEEK
from python.storage.context import CloudStorageContext
from test_cloud_cost_accounting import VALID_OUTPUT, config, enroll, generation_response


def intent(**changes):
    return {"session_id": f"chat_{uuid4()}", "generation_id": str(uuid4()),
            "character_id": "mocha_sfw", "text": "Fixture turn", "max_credits": 500, **changes}


def client(app, owner):
    origin = app.state.store.config.origin
    return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url=origin,
                             cookies={SESSION_COOKIE: "browser"},
                             headers={"Origin": origin, "X-Kyalulu-Owner": owner})


def events(response):
    assert response.status_code == 200, response.json()
    return [(event, json.loads(body)) for event, body in
            re.findall(r"event: (\w+)\r?\ndata: ([^\r\n]+)", response.text)]


def operations(app, owner):
    with app.state.store.read() as db:
        assert db.execute("SELECT count(*) FROM fund_holds WHERE owner=?", (owner,)).fetchone()[0] == 0
        return [dict(row) for row in db.execute("SELECT * FROM operations WHERE owner=?", (owner,))]


async def drain_backups(app, owner):
    # A completed response may have queued a backup. This private read waits for
    # normal request completion, and lifespan drains scheduled backups in production.
    await asyncio.sleep(0)
    async with app.state.jobs.locks[owner]:
        pass


@pytest.mark.asyncio
async def test_one_shot_owner_revision_and_durable_replay(tmp_path):
    calls = 0

    def respond(_):
        nonlocal calls
        calls += 1
        return generation_response(VALID_OUTPUT, {"prompt_tokens": 10, "completion_tokens": 5, "cost": .00001})

    app = create_app(config(tmp_path), transport=httpx.MockTransport(respond))
    owner = enroll(app)
    body = intent()
    sid = body["session_id"]
    path = CloudStorageContext.for_owner(app.state.store.config.root / "tenants", owner).directory / "data.db"
    async with client(app, owner) as api:
        mismatch = await api.post("/api/chat/start/stream", json=body, headers={"X-Kyalulu-Owner": str(uuid4())})
        assert mismatch.status_code == 403 and not path.exists()
        rejected = await api.post("/api/chat/start/stream", json={**body, "max_credits": 0})
        assert rejected.status_code == 409 and rejected.json()["code"] == "quote_not_accepted"
        assert operations(app, owner) == [] and calls == 0
        primary, duplicate = await asyncio.gather(
            api.post("/api/chat/start/stream", json=body), api.post("/api/chat/start/stream", json=body),
        )
        first, concurrent_replay = events(primary), events(duplicate)
        assert first[-1][0] == concurrent_replay[-1][0] == "done"
        assert first[-1][1]["assistant_id"] == concurrent_replay[-1][1]["assistant_id"]
        # The request which wins owner serialization is the live SSE subscriber.
        if not any(kind == "delta" for kind, _ in first):
            first = concurrent_replay
        assert first[0] == ("meta", {"owner": owner, "session_id": sid,
                                    "generation_id": body["generation_id"], "model_id": "cloud-standard"})
        assert "".join(value["text"] for kind, value in first if kind == "delta") == "hello"
        assert first[-1][0] == "done" and first[-1][1]["charged_credits"] == 1
        replay = events(await api.post("/api/chat/start/stream", json=body))
        assert replay[-1][1]["assistant_id"] == first[-1][1]["assistant_id"]
        assert (await api.post("/api/chat/start/stream", json={**body, "text": "Different fixture"})).status_code == 409
        history = (await api.get("/api/chat/history", params={"session_id": sid})).json()["history"]
        assert [row["role"] for row in history] == ["assistant", "user", "assistant"]
        assert calls == 1 and [row["charged_credits"] for row in operations(app, owner)] == [1]

        missing = intent(character_id=None)
        missing["history_revision"] = (await api.get(f"/api/chat/context/{missing['session_id']}")).json()["history_revision"]
        assert (await api.post("/api/chat/start/stream", json=missing)).json()["code"] == "history_revision_conflict"
        assert calls == 1

        revision = (await api.get(f"/api/chat/context/{sid}")).json()["history_revision"]
        snapshot = (await api.get("/api/chat/history", params={"session_id": sid, "with_revision": True})).json()
        assert snapshot["history"] == history and snapshot["history_revision"] == revision
        append = intent(session_id=sid, character_id=None, history_revision="0" * 64)
        assert (await api.post("/api/chat/start/stream", json=append)).json()["code"] == "history_revision_conflict"
        append["history_revision"] = revision
        second = events(await api.post("/api/chat/start/stream", json=append))
        quote = next(data for kind, data in second if kind == "quote")
        assert quote["credit_reservation"] and 0 < quote["max_credits"] <= append["max_credits"]
        assert second[-1][0] == "done" and calls == 2
        assert events(await api.post("/api/chat/start/stream", json=append))[-1][1]["assistant_id"] == second[-1][1]["assistant_id"]
        assert calls == 2 and [row["charged_credits"] for row in operations(app, owner)] == [1, 1]
    await drain_backups(app, owner)


@pytest.mark.asyncio
async def test_one_shot_regeneration_fences_history_and_replays_one_replacement(tmp_path):
    calls = 0

    def respond(_):
        nonlocal calls
        calls += 1
        output = {**json.loads(VALID_OUTPUT), "reply": f"Fixture reply {calls}."}
        return generation_response(json.dumps(output), {"prompt_tokens": 10, "completion_tokens": 5, "cost": .00001})

    app = create_app(config(tmp_path), transport=httpx.MockTransport(respond))
    owner = enroll(app)
    opening = intent()
    sid = opening["session_id"]
    async with client(app, owner) as api:
        first = events(await api.post("/api/chat/start/stream", json=opening))[-1][1]
        params = {"session_id": sid, "with_revision": True}
        before = (await api.get("/api/chat/history", params=params)).json()
        replacement = intent(session_id=sid, character_id=None, history_revision=before["history_revision"],
                             regenerate_message_id=first["assistant_id"], system_prompt="Use a concise reply.")
        url = "/api/chat/start/stream"
        mismatch = await api.post(url, json={**replacement, "text": "Different user message"})
        assert mismatch.status_code == 409 and calls == 1
        final_event, result = events(await api.post(url, json=replacement))[-1]
        assert final_event == "done"
        after = (await api.get("/api/chat/history", params=params)).json()
        assert after["history_revision"] != before["history_revision"]
        assert [message["role"] for message in after["history"]] == ["assistant", "user", "assistant"]
        assert [message["id"] for message in after["history"][-2:]] == [first["user_id"], result["assistant_id"]]
        assert result["assistant_id"] == first["assistant_id"] and result["charged_credits"] == 1
        assert after["history"][-1]["content"] == result["full"] == "Fixture reply 2."
        replay = events(await api.post(url, json=replacement))[-1][1]
        assert replay["assistant_id"] == result["assistant_id"]
        assert (await api.post(url, json={**replacement, "system_prompt": "Different instruction"})).status_code == 409
        assert calls == 2 and [row["charged_credits"] for row in operations(app, owner)] == [1, 1]
    await drain_backups(app, owner)


@pytest.mark.asyncio
async def test_advertised_standard_ceiling_covers_an_existing_chat_above_opening_limit(tmp_path):
    app = create_app(config(tmp_path), transport=httpx.MockTransport(lambda _: generation_response(
        VALID_OUTPUT, {"prompt_tokens": 10, "completion_tokens": 5, "cost": .00001})))
    owner = enroll(app)
    opening = intent()
    sid = opening["session_id"]
    app.state.store.admin_grant(owner, 1000, "follow-up-bound-fixture")
    async with client(app, owner) as api:
        assert events(await api.post("/api/chat/start/stream", json=opening))[-1][0] == "done"
        params = {"session_id": sid, "with_revision": True}
        revision = (await api.get("/api/chat/history", params=params)).json()["history_revision"]
        followup = intent(session_id=sid, character_id=None, history_revision=revision, text="a note " * 1500)
        url = "/api/chat/start/stream"
        rejected = await api.post(url, json=followup)
        assert rejected.status_code == 409 and rejected.json()["code"] == "quote_not_accepted"
        models = (await api.get("/api/models")).json()["models"]
        ceiling = next(model["one_shot_max_credits"] for model in models if model["id"] == "cloud-standard")
        accepted = events(await api.post(url, json={**followup, "max_credits": ceiling}))
        held = next(data for event, data in accepted if event == "quote")
        assert 500 < held["max_credits"] <= ceiling
        assert accepted[-1][0] == "done" and accepted[-1][1]["charged_credits"] == 1
    await drain_backups(app, owner)


@pytest.mark.asyncio
@pytest.mark.parametrize("failure", ["cancel", "disconnect"])
async def test_preview_failure_preserves_atomic_opening_and_accounts_once(tmp_path, failure):
    preview = asyncio.Event()
    release = asyncio.Event()
    calls = 0

    class Stream(httpx.AsyncByteStream):
        async def __aiter__(self):
            yield ("data: " + json.dumps({"model": DEEPSEEK, "provider": "InferenceNet",
                   "choices": [{"delta": {"content": '{"reply":"preview'}}]}) + "\n\n").encode()
            preview.set()
            await release.wait()
            raise httpx.ReadError("fixture")

    def respond(_):
        nonlocal calls
        calls += 1
        return httpx.Response(200, stream=Stream())

    app = create_app(config(tmp_path), transport=httpx.MockTransport(respond))
    owner = enroll(app)
    body = intent()
    sid = body["session_id"]
    gen = body["generation_id"]
    async with client(app, owner) as api:
        pending = asyncio.create_task(api.post("/api/chat/start/stream", json=body))
        await asyncio.wait_for(preview.wait(), 10)
        # The actual reply delta is already published while the provider is still blocked.
        assert ("delta", {"text": "preview"}) in app.state.jobs.updates[owner, gen].events
        path = CloudStorageContext.for_owner(app.state.store.config.root / "tenants", owner).directory / "data.db"
        with closing(sqlite3.connect(path)) as db:
            assert db.execute("SELECT count(*) FROM session_settings WHERE session_id=?", (sid,)).fetchone()[0] == 0
        # These reads can observe committed state during a reply. A new snapshot
        # has to wait for a clean generation state, so return its 409 promptly.
        for route in ("/api/chat/sessions", "/api/chat/history", "/api/cloud/profile"):
            result = await asyncio.wait_for(api.get(route), 2)
            assert result.status_code == 200
        result = await asyncio.wait_for(api.get("/api/cloud/sync/snapshot"), 2)
        assert result.status_code == 409 and result.json()["code"] == "stop_generation_before_sync"
        result = await asyncio.wait_for(api.post("/api/cloud/sync/transfers", json={"direction": "download"}), 2)
        assert result.status_code == 409 and result.json()["code"] == "stop_generation_before_sync"
        if failure == "cancel":
            result = await api.post(f"/api/chat/generations/{gen}/cancel", params={"session_id": sid})
            assert result.json()["status"] == "cancelled"
        else:
            release.set()
        output = events(await asyncio.wait_for(pending, 10))
        assert output[-1][0] == "error"
        assert events(await api.post("/api/chat/start/stream", json=body))[-1][0] == "error"
        status = await api.get(f"/api/chat/generations/{gen}", params={"session_id": sid})
        assert status.json()["status"] == ("cancelled" if failure == "cancel" else "failed")
        assert (await api.get("/api/chat/history", params={"session_id": sid})).json() == {"history": []}
        [op] = operations(app, owner)
        assert op["state"] == "failed" and op["charged_credits"] == 0 and op["actual_cost"] > 0 and calls == 1


@pytest.mark.asyncio
async def test_preview_remains_provisional_until_usage_and_stream_terminator(tmp_path):
    awaiting_usage, release_usage = asyncio.Event(), asyncio.Event()
    awaiting_done, release_done = asyncio.Event(), asyncio.Event()
    calls = 0

    class Stream(httpx.AsyncByteStream):
        async def __aiter__(self):
            content = {"model": DEEPSEEK, "provider": "InferenceNet", "choices": [
                {"delta": {"content": VALID_OUTPUT}, "finish_reason": "stop"}]}
            yield f"data: {json.dumps(content)}\n\n".encode()
            awaiting_usage.set()
            await release_usage.wait()
            usage = {"choices": [], "usage": {"prompt_tokens": 10, "completion_tokens": 5, "cost": .00001}}
            yield f"data: {json.dumps(usage)}\n\n".encode()
            awaiting_done.set()
            await release_done.wait()
            yield b"data: [DONE]\n\n"

    def respond(_):
        nonlocal calls
        calls += 1
        return httpx.Response(200, stream=Stream())

    app = create_app(config(tmp_path), transport=httpx.MockTransport(respond))
    owner = enroll(app)
    body = intent()
    sid, gen = body["session_id"], body["generation_id"]
    url = "/api/chat/start/stream"
    async with client(app, owner) as api:
        pending = asyncio.create_task(api.post(url, json=body))
        try:
            for boundary, release in ((awaiting_usage, release_usage), (awaiting_done, release_done)):
                await asyncio.wait_for(boundary.wait(), 10)
                assert not pending.done()
                updates = app.state.jobs.updates[owner, gen].events
                assert ("delta", {"text": "hello"}) in updates
                assert not any(kind == "progress" and data["stage"] == "save" for kind, data in updates)
                assert (await api.get("/api/chat/history", params={"session_id": sid})).json() == {"history": []}
                with app.state.store.read() as db:
                    assert db.execute("SELECT count(*) FROM fund_holds WHERE owner=?", (owner,)).fetchone()[0] == 1
                release.set()
            output = events(await asyncio.wait_for(pending, 10))
        finally:
            release_usage.set()
            release_done.set()
            if not pending.done():
                await pending
        assert output[-1][0] == "done" and output[-1][1]["charged_credits"] == 1
        replay = events(await api.post(url, json=body))
        assert replay[-1][0] == "done"
        for field in ("session_id", "generation_id", "user_id", "assistant_id", "reply", "state", "charged_credits"):
            assert replay[-1][1][field] == output[-1][1][field]
        history = (await api.get("/api/chat/history", params={"session_id": sid})).json()["history"]
        assert [row["role"] for row in history] == ["assistant", "user", "assistant"]
        [op] = operations(app, owner)
        assert op["charged_credits"] == 1 and op["state"] == "completed" and calls == 1
    await drain_backups(app, owner)


@pytest.mark.asyncio
async def test_storage_quota_fails_before_hold_or_provider(tmp_path, monkeypatch):
    def respond(_):
        pytest.fail("Storage-full send reached the provider")

    app = create_app(config(tmp_path), transport=httpx.MockTransport(respond))
    owner = enroll(app)
    monkeypatch.setattr("python.cloud.generation.storage_usage", lambda _: 10**15)
    async with client(app, owner) as api:
        result = await api.post("/api/chat/start/stream", json=intent())
    assert result.status_code == 413 and result.json()["code"] == "cloud_storage_full"
    assert operations(app, owner) == []


@pytest.mark.asyncio
async def test_released_reservation_with_no_tenant_receipt_requires_a_fresh_key(tmp_path):
    calls = 0

    def respond(_):
        nonlocal calls
        calls += 1
        return generation_response(VALID_OUTPUT, {"prompt_tokens": 10, "completion_tokens": 5, "cost": .00001})

    settings = config(tmp_path)
    app = create_app(settings, transport=httpx.MockTransport(respond))
    owner = enroll(app)
    body = intent()
    gen, sid = body["generation_id"], body["session_id"]
    path = f"/api/chat/generations/{gen}"
    store = app.state.store
    # Reproduce the persisted state of a process exit just after control COMMIT,
    # before it can create the tenant receipt or contact the provider.
    store.reserve(owner, gen, "interrupted-fingerprint", None, 500,
                  prepared_quote={"route": "cloud-standard", "credits": 10, "cost": 5}, awaiting_dispatch=True)
    async with client(app, owner) as api:
        unresolved = (await api.get(path, params={"session_id": sid})).json()
        assert unresolved["status"] == "not_found" and "reservation_released" not in unresolved
    restarted = create_app(settings, transport=httpx.MockTransport(respond))
    restarted.state.store.recover()
    assert calls == 0
    [released] = operations(restarted, owner)
    assert released["state"] == "failed" and released["charged_credits"] == released["actual_cost"] == released["review_required"] == 0
    async with client(restarted, owner) as api:
        other = await api.get(path, params={"session_id": sid}, headers={"X-Kyalulu-Owner": str(uuid4())})
        assert other.status_code == 403
        recovered = (await api.get(path, params={"session_id": sid})).json()
        assert recovered == {**unresolved, "reservation_released": True}
        assert (await api.post("/api/chat/start/stream", json=body)).status_code == 409
        assert calls == 0
        fresh = {**body, "generation_id": str(uuid4())}
        result = events(await api.post("/api/chat/start/stream", json=fresh))
        assert result[-1][0] == "done"
        replay = events(await api.post("/api/chat/start/stream", json=fresh))
        assert replay[-1][1]["assistant_id"] == result[-1][1]["assistant_id"]
        history = (await api.get("/api/chat/history", params={"session_id": sid})).json()["history"]
        assert [row["role"] for row in history] == ["assistant", "user", "assistant"]
        assert calls == 1 and {row["id"]: row["charged_credits"] for row in operations(restarted, owner)} == {
            gen: 0, fresh["generation_id"]: 1,
        }
    await drain_backups(restarted, owner)
