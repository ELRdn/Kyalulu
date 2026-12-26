"""Atomic generation reservations, durable state and backward-compatible history."""
from python.storage.context import get_db_path
import hashlib
import json
import time
from copy import deepcopy
from contextlib import asynccontextmanager
import aiosqlite
import anyio

from . import db as storage
from python.core.schemas import RuntimeState


class Conflict(Exception):
    pass


def fingerprint(body: dict) -> str:
    return hashlib.sha256(json.dumps(body, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


@asynccontextmanager
async def transaction():
    """Serialize finish/cancel and protect SQLite commit/rollback/close from SSE cancellation."""
    with anyio.CancelScope(shield=True):
        async with aiosqlite.connect(get_db_path(storage.DB_PATH)) as db:
            await db.execute("BEGIN IMMEDIATE")
            try:
                yield db
                await db.commit()
            except BaseException:
                await db.rollback()
                raise


async def _erasure_revision(db):
    rows = await (await db.execute("SELECT session_id FROM session_deletions ORDER BY session_id")).fetchall()
    return fingerprint({"deleted_sessions": [row[0] for row in rows]})


async def erasure_revision():
    await storage.init_db()
    async with aiosqlite.connect(get_db_path(storage.DB_PATH)) as db:
        return await _erasure_revision(db)


async def reserve(generation_id: str, session_id: str, body: dict, *, expected_erasure_revision=None, replay_body=None):
    await storage.init_db()
    digest = fingerprint(body if replay_body is None else replay_body)
    async with transaction() as db:
        # Cloud prepares memory before reserving; fence deletion across that gap.
        if expected_erasure_revision is not None and expected_erasure_revision != await _erasure_revision(db):
            raise Conflict("conversation data was deleted during preparation; reload and request a new quote")
        db.row_factory = aiosqlite.Row
        if await (await db.execute("SELECT 1 FROM session_deletions WHERE session_id=?", (session_id,))).fetchone():
            raise Conflict("session was deleted; start a new session")
        row = await (await db.execute("SELECT * FROM generations WHERE generation_id=?", (generation_id,))).fetchone()
        if row:
            if row["session_id"] != session_id or row["fingerprint"] != digest or not row["valid"]:
                raise Conflict("generation_id belongs to a different or edited request")
            if row["status"] == "pending":
                raise Conflict("generation is already running")
            return json.loads(row["result_json"] or "{}")
        if body.get("context_mode") == "stored":
            from .conversation import _revision
            if body.get("history_revision") != await _revision(db, session_id):
                raise Conflict("history changed; reload conversation context before generation")
        try:
            await db.execute("INSERT INTO generations(generation_id,session_id,fingerprint,status) VALUES(?,?,?,'pending')",
                             (generation_id, session_id, digest))
        except aiosqlite.IntegrityError as exc:
            raise Conflict("another generation is running in this session") from exc
    return None


# An opening remains virtual until the successful first turn is committed.
# Check all per-session sources that could give an existing session an identity.
OPENING_EXISTS = """SELECT
    EXISTS(SELECT 1 FROM session_settings WHERE session_id=:sid)
 OR EXISTS(SELECT 1 FROM chat_history WHERE session_id=:sid)
 OR EXISTS(SELECT 1 FROM runtime_states WHERE session_id=:sid)
 OR EXISTS(SELECT 1 FROM session_memory WHERE session_id=:sid)
 OR EXISTS(SELECT 1 FROM session_scopes WHERE session_id=:sid)
 OR EXISTS(SELECT 1 FROM conversation_summaries WHERE session_id=:sid)
 OR EXISTS(SELECT 1 FROM session_deletions WHERE session_id=:sid)"""


def reserve_opening(path, generation_id, sid, body):
    import sqlite3
    from contextlib import closing

    try:
        with closing(sqlite3.connect(path)) as db, db:
            db.execute("BEGIN IMMEDIATE")
            if db.execute(OPENING_EXISTS, {"sid": sid}).fetchone()[0]:
                raise Conflict("conversation opening already exists")
            db.execute("INSERT INTO generations(generation_id,session_id,fingerprint,status) VALUES(?,?,?,'pending')",
                       (generation_id, sid, fingerprint(body)))
    except sqlite3.IntegrityError as exc:
        raise Conflict("another generation is running in this session") from exc


async def load_state(session_id: str, settings: dict) -> RuntimeState:
    async with aiosqlite.connect(get_db_path(storage.DB_PATH)) as db:
        row = await (await db.execute("SELECT state_json FROM runtime_states WHERE session_id=?", (session_id,))).fetchone()
        if row:
            state = RuntimeState.model_validate_json(row[0])
        else:
            state = RuntimeState(session_id=session_id)
        if state.world_id != settings.get("world_id"):
            state.rpg = {}
        for key in ("character_id", "persona_id", "world_id"):
            setattr(state, key, settings.get(key))
        # Reading/preparing a turn must not change durable state. Only finish may
        # advance it, atomically with history and memories.
        return state


async def finish(generation_id: str, result: dict, user: dict | None, model_id: str,
                 *, memory_scope: str | None = None, memory_turn: int | None = None,
                 evidence_text: str = "", cloud_revision: tuple | None = None,
                 settings_snapshot: dict | None = None, opening: dict | None = None):
    async with transaction() as db:
        save_started = time.perf_counter()
        if cloud_revision:
            await db.execute("ATTACH DATABASE ? AS control", (str(cloud_revision[0]),))
        row = await (await db.execute("SELECT session_id,status,result_json FROM generations WHERE generation_id=?", (generation_id,))).fetchone()
        if not row:
            raise Conflict("generation not reserved")
        if row[1] != "pending":
            # Cancellation or a prior finish already won. Never overwrite it or
            # return an uncommitted provider reply as a successful SSE result.
            terminal = json.loads(row[2] or "{}")
            if row[1] == "cancelled" and "cloud_accounting" in result:
                # Stop blocks conversation commits, not the provider's already incurred bill.
                terminal["cloud_accounting"] = result["cloud_accounting"]
                await db.execute("UPDATE generations SET result_json=? WHERE generation_id=?",
                                 (json.dumps(terminal), generation_id))
            return terminal
        sid = row[0]
        from . import conversation, memories
        user_id = assistant_id = None
        save_reply = result["status"] == "completed" or (result["status"] == "invalid" and result.get("reply") and result.get("mode") == "immersion")
        if save_reply and opening is not None:
            existing = await db.execute_fetchall(OPENING_EXISTS, {"sid": sid})
            if existing[0][0]:
                raise Conflict("conversation opening already exists")
            await memories.session_scope(opening, db=db)
            await db.execute(
                "INSERT INTO session_settings(session_id,system_prompt,temperature,character_id,persona_id,world_id,intro,library_binding)"
                " VALUES(?,?,?,?,?,?,?,?)",
                (sid, opening["system_prompt"], opening["temperature"], opening["character_id"],
                 opening["persona_id"], opening["world_id"], opening["intro"], json.dumps(opening["library_binding"])),
            )
            await db.execute("INSERT INTO chat_history(session_id,role,content,model_id) VALUES(?,'assistant',?,'intro')",
                             (sid, opening["intro"]))
        if save_reply:
            replacement = result.get("replace_message_id")
            if replacement:
                await memories.invalidate(db, sid, replacement)
                await conversation.invalidate(db, sid, replacement)
                await db.execute("UPDATE generations SET valid=0 WHERE session_id=? AND assistant_id>=?", (sid, replacement))
                await db.execute("UPDATE generations SET result_json=? WHERE session_id=? AND valid=0",
                                 (json.dumps({"status": "invalidated", "reply": "", "error": "reply regenerated"}), sid))
                await db.execute("UPDATE chat_history SET content=?,model_id=? WHERE id=? AND session_id=?", (result["reply"], model_id, replacement, sid))
                assistant_id = replacement
                user_row = await (await db.execute("SELECT id FROM chat_history WHERE session_id=? AND role='user' AND id<? ORDER BY id DESC LIMIT 1",
                                                   (sid, replacement))).fetchone()
                user_id = user_row[0] if user_row else None
                if result["status"] != "completed":
                    await db.execute("UPDATE runtime_states SET state_json=? WHERE session_id=?", (json.dumps(result["state_before"]), sid))
            elif user:
                cur = await db.execute("INSERT INTO chat_history(session_id,role,content,model_id) VALUES(?,?,?,?)",
                                       (sid, "user", user["content"], model_id))
                user_id = cur.lastrowid
            if not replacement:
                cur = await db.execute("INSERT INTO chat_history(session_id,role,content,model_id) VALUES(?,?,?,?)",
                                       (sid, "assistant", result["reply"], model_id))
                assistant_id = cur.lastrowid
        if result["status"] == "completed":
            await db.execute("INSERT INTO runtime_states VALUES(?,?) ON CONFLICT(session_id) DO UPDATE SET state_json=excluded.state_json",
                             (sid, json.dumps(result["state"], ensure_ascii=False)))
        result.update(generation_id=generation_id, session_id=sid, user_id=user_id, assistant_id=assistant_id)
        before_memories = await memories.conversation_snapshot(db, sid) if result['status']=='completed' else None
        if memory_scope is not None:
            # Only user evidence can support biography/preferences; provider replies are never user facts.
            user_evidence = user.get("content", "") if user else evidence_text
            await memories.commit(memory_scope, result, session_id=sid, turn=memory_turn,
                                  evidence_text=user_evidence, db=db,
                                  source_message_ids=[i for i in (user_id, assistant_id) if i is not None],
                                  source_revision=await conversation._revision(db, sid))
        if save_reply:
            await conversation.refresh(db, sid)
        if result['status']=='completed' and 'state_before' in result:
            if settings_snapshot is None:
                cursor = await db.execute("SELECT system_prompt,temperature,character_id,persona_id,world_id,intro,library_binding "
                    "FROM session_settings WHERE session_id IN (?, '__global__') ORDER BY CASE WHEN session_id=? THEN 0 ELSE 1 END LIMIT 1",(sid,sid))
                cursor.row_factory=aiosqlite.Row
                settings_row=await cursor.fetchone()
                saved_settings={'system_prompt':'','temperature':.8,**(dict(settings_row) if settings_row else {})}
            else:saved_settings=deepcopy(settings_snapshot)
            saved_settings['session_id']=sid
            if isinstance(saved_settings.get('library_binding'),str):saved_settings['library_binding']=json.loads(saved_settings['library_binding'])
            result['sync_snapshots'] = {
                'before': {'state': result['state_before'], 'memories': before_memories,'settings':saved_settings},
                'after': {'state': result['state'], 'memories': await memories.conversation_snapshot(db, sid),'settings':saved_settings},
            }
        result.setdefault("telemetry", {})["save_processing_ms"] = round((time.perf_counter() - save_started) * 1000, 2)
        await db.execute("UPDATE generations SET status=?,result_json=?,user_id=?,assistant_id=? WHERE generation_id=?",
                         (result["status"], json.dumps(result, ensure_ascii=False), user_id, assistant_id, generation_id))
        if cloud_revision and result["status"] == "completed":
            await db.execute("INSERT INTO control.sync_heads VALUES(?,'workspace',1,0,'{}') ON CONFLICT(owner,id) DO UPDATE SET revision=revision+1,deleted=0", (cloud_revision[1],))
    return result


async def invalidate(db, session_id: str, message_id: int = 0):
    active = await (await db.execute("SELECT 1 FROM generations WHERE session_id=? AND status='pending'", (session_id,))).fetchone()
    if active:
        raise Conflict("stop generation before editing history")
    from . import conversation, memories
    await memories.invalidate(db, session_id, message_id)
    await conversation.invalidate(db, session_id, message_id)
    await db.execute("UPDATE generations SET valid=0 WHERE session_id=? AND (assistant_id>=? OR user_id>=?)",
                     (session_id, message_id, message_id))
    row = await (await db.execute("SELECT result_json FROM generations WHERE session_id=? AND valid=1 AND status='completed' AND assistant_id<? ORDER BY assistant_id DESC LIMIT 1",
                                 (session_id, message_id))).fetchone()
    state = json.loads(row[0])["state"] if row else RuntimeState(session_id=session_id).model_dump()
    await db.execute("INSERT INTO runtime_states VALUES(?,?) ON CONFLICT(session_id) DO UPDATE SET state_json=excluded.state_json",
                     (session_id, json.dumps(state, ensure_ascii=False)))
    await db.execute("UPDATE generations SET result_json=? WHERE session_id=? AND valid=0",
                     (json.dumps({"status": "invalidated", "reply": "", "error": "history edited or deleted"}), session_id))


async def latest(session_id: str):
    async with aiosqlite.connect(get_db_path(storage.DB_PATH)) as db:
        row = await (await db.execute("SELECT result_json,valid FROM generations WHERE session_id=? AND status!='pending' ORDER BY rowid DESC LIMIT 1", (session_id,))).fetchone()
        if not row:
            return None
        return {**json.loads(row[0] or "{}"), "snapshot_valid": bool(row[1])}


async def state_before(session_id: str, message_id: int, settings: dict):
    async with aiosqlite.connect(get_db_path(storage.DB_PATH)) as db:
        row = await (await db.execute("SELECT result_json FROM generations WHERE session_id=? AND assistant_id=? AND valid=1 ORDER BY rowid DESC LIMIT 1", (session_id, message_id))).fetchone()
        if not row and await (await db.execute(
            "SELECT 1 FROM imported_history i JOIN chat_history h ON h.id=i.message_id "
            "WHERE h.session_id=? AND h.id=? AND json_extract(i.origin_json,'$.format')='unified'",
            (session_id, message_id))).fetchone():
            raise Conflict("Historical state is unavailable for regenerating this synced reply")
    state = RuntimeState.model_validate(json.loads(row[0])["state_before"]) if row else RuntimeState(session_id=session_id)
    if state.world_id != settings.get("world_id"):
        state.rpg = {}
    for key in ("character_id", "persona_id", "world_id"):
        setattr(state, key, settings.get(key))
    return state


async def recover_interrupted():
    """Called once at application startup, never on each request."""
    async with aiosqlite.connect(get_db_path(storage.DB_PATH)) as db:
        await db.execute("UPDATE generations SET status='cancelled',result_json=json_patch(COALESCE(result_json,'{}'),?) WHERE status='pending'",
                         (json.dumps({"status": "cancelled", "error": "runtime restarted", "reply": ""}),))
        await db.commit()


async def cancel_pending(generation_id: str, *, attempts: list | None = None):
    """Response cleanup only: never create a reservation or overwrite a terminal result."""
    async with transaction() as db:
        await db.execute("UPDATE generations SET status='cancelled',result_json=json_patch(COALESCE(result_json,'{}'),?) WHERE generation_id=? AND status='pending'",
                         (json.dumps({"generation_id": generation_id, "status": "cancelled", "reply": "",
                                      "error": "generation interrupted", "attempts": attempts or []}), generation_id))


async def _status(db, generation_id: str, session_id: str):
    row = await (await db.execute(
        "SELECT session_id,status,user_id,assistant_id FROM generations WHERE generation_id=?", (generation_id,))).fetchone()
    if row and row[0] != session_id:
        raise Conflict("generation_id belongs to a different session")
    return {"generation_id": generation_id, "session_id": session_id,
            "status": row[1] if row else "not_found", "user_id": row[2] if row else None,
            "assistant_id": row[3] if row else None}


async def status(generation_id: str, session_id: str):
    """Public recovery snapshot; never expose prompts, memory traces or provider details."""
    await storage.init_db()
    async with aiosqlite.connect(get_db_path(storage.DB_PATH)) as db:
        return await _status(db, generation_id, session_id)


async def cancel(generation_id: str, session_id: str):
    """Explicit Stop fences late POSTs too. A missing ID gets a durable tombstone.

    BEGIN IMMEDIATE arbitrates with reserve/finish: whichever commits first wins.
    Existing terminal outcomes (including completed replies) are preserved.
    """
    await storage.init_db()
    async with transaction() as db:
        current = await _status(db, generation_id, session_id)
        result = json.dumps({"generation_id": generation_id, "session_id": session_id,
                             "status": "cancelled", "reply": "", "error": "cancelled by user"})
        if current["status"] == "not_found":
            await db.execute(
                "INSERT INTO generations(generation_id,session_id,fingerprint,status,result_json,valid) "
                "VALUES(?,?,'','cancelled',?,0)", (generation_id, session_id, result))
        elif current["status"] == "pending":
            await db.execute("UPDATE generations SET status='cancelled',result_json=json_patch(COALESCE(result_json,'{}'),?) WHERE generation_id=?",
                             (result, generation_id))
        return await _status(db, generation_id, session_id)
