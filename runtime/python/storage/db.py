"""SQLite 初期化・マイグレーション (軽量版)"""

from contextlib import closing
import os
from pathlib import Path
import sqlite3

import aiosqlite
import anyio

from python.storage.context import CURRENT_STORAGE, get_db_path

DB_PATH = Path(os.environ.get("KYALULU_DATA_DIR", str(Path(__file__).resolve().parents[2]))) / "data.db"

# 初期DDL
DDL = """
CREATE TABLE IF NOT EXISTS models (
    id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    provider_type TEXT NOT NULL,
    provider_model_id TEXT NOT NULL,
    quantization TEXT,
    context_length INTEGER,
    extra_json TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS chat_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    model_id TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS providers (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    base_url TEXT,
    last_health TEXT,
    last_ok INTEGER,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS session_settings (
    session_id TEXT PRIMARY KEY,
    system_prompt TEXT NOT NULL DEFAULT '',
    temperature REAL NOT NULL DEFAULT 0.8,
    extra_json TEXT,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS prompt_presets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    content TEXT NOT NULL,
    temperature REAL NOT NULL DEFAULT 0.8,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ratings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    experiment_id TEXT NOT NULL,
    turn INTEGER NOT NULL,
    score INTEGER NOT NULL CHECK(score >= 1 AND score <= 5),
    comment TEXT NOT NULL DEFAULT '',
    rater TEXT NOT NULL DEFAULT 'local',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(experiment_id, turn)
);

CREATE TABLE IF NOT EXISTS runtime_states (
    session_id TEXT PRIMARY KEY,
    state_json TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS generations (
    generation_id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    fingerprint TEXT NOT NULL,
    status TEXT NOT NULL,
    result_json TEXT,
    user_id INTEGER,
    assistant_id INTEGER,
    valid INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS one_active_generation
ON generations(session_id) WHERE status = 'pending';

CREATE TABLE IF NOT EXISTS library_versions (
    id TEXT NOT NULL, revision INTEGER NOT NULL, document_json TEXT NOT NULL,
    original_id TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY(id, revision)
);
CREATE TABLE IF NOT EXISTS library_originals (
    id TEXT PRIMARY KEY, filename TEXT NOT NULL, content BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS library_previews (
    id TEXT PRIMARY KEY, original_id TEXT NOT NULL, documents_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS library_commits (
    request_id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, result_json TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS library_assets (
    id TEXT PRIMARY KEY, media_type TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS imported_history (
    message_id INTEGER PRIMARY KEY, origin_json TEXT NOT NULL
);
-- Memory Lab (Phase 1)
CREATE TABLE IF NOT EXISTS creator_versions (
    asset_id TEXT NOT NULL,
    revision INTEGER NOT NULL,
    kind TEXT NOT NULL CHECK(kind IN ('persona','world')),
    document_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY(asset_id, revision)
);
-- Personas/worlds removed from the list; revisions pinned by conversations stay readable.
CREATE TABLE IF NOT EXISTS creator_deleted (
    asset_id TEXT PRIMARY KEY,
    deleted_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS memories (
    id TEXT PRIMARY KEY,
    scope TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('semantic','episodic','relationship')),
    content TEXT NOT NULL,
    importance REAL,
    origin TEXT NOT NULL DEFAULT 'model',
    supported INTEGER,
    source_session_id TEXT,
    source_turn INTEGER,
    source_generation_id TEXT,
    version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'active',
    access_count INTEGER NOT NULL DEFAULT 0,
    last_accessed TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS memories_scope ON memories(scope, status);
CREATE TABLE IF NOT EXISTS memory_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    memory_id TEXT,
    scope TEXT NOT NULL,
    op TEXT NOT NULL,
    generation_id TEXT,
    detail_json TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS memory_events_memory ON memory_events(memory_id);
CREATE TABLE IF NOT EXISTS session_memory (
    session_id TEXT PRIMARY KEY,
    enabled INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS session_scopes (
    session_id TEXT PRIMARY KEY, scope TEXT NOT NULL, mode TEXT NOT NULL,
    identity_json TEXT NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS conversation_summaries (
    id TEXT PRIMARY KEY, session_id TEXT NOT NULL, kind TEXT NOT NULL,
    text TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1,
    source_message_ids TEXT NOT NULL, method TEXT NOT NULL,
    ordinal INTEGER NOT NULL, UNIQUE(session_id,kind,ordinal)
);
CREATE TABLE IF NOT EXISTS session_deletions (
    session_id TEXT PRIMARY KEY, deleted_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS unified_local_links (
    session_id TEXT PRIMARY KEY, entity_id TEXT NOT NULL UNIQUE, mapping TEXT NOT NULL
);
"""


CLOUD_SCHEMA_DDL = "BEGIN IMMEDIATE;\n" + DDL

# M3/M6/M7 マイグレーション
MIGRATIONS = [
    "ALTER TABLE session_settings ADD COLUMN character_id TEXT",
    "ALTER TABLE session_settings ADD COLUMN persona_id TEXT",
    "ALTER TABLE session_settings ADD COLUMN world_id TEXT",
    "ALTER TABLE prompt_presets ADD COLUMN nsfw INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE prompt_presets ADD COLUMN nsfw_level TEXT",
    "ALTER TABLE session_settings ADD COLUMN intro TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE session_settings ADD COLUMN library_binding TEXT",
    "ALTER TABLE memories ADD COLUMN source_kind TEXT NOT NULL DEFAULT 'user_statement'",
    "ALTER TABLE memories ADD COLUMN source_quote TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE memories ADD COLUMN source_revision TEXT",
    "ALTER TABLE memories ADD COLUMN source_message_ids TEXT NOT NULL DEFAULT '[]'",
    "ALTER TABLE memories ADD COLUMN confirmation TEXT NOT NULL DEFAULT 'unverified'",
]


def database_identity(path: Path) -> tuple[int, int] | None:
    try:
        stat = path.stat()
    except FileNotFoundError:
        return None
    return stat.st_dev, stat.st_ino


def _initialize_hosted(path: Path) -> None:
    # Run the schema and historical migrations as one worker job and transaction.
    with closing(sqlite3.connect(path)) as db, db:
        db.executescript(CLOUD_SCHEMA_DDL)
        for sql in MIGRATIONS:
            try:
                db.execute(sql)
            except sqlite3.OperationalError as exc:
                if "duplicate column name" not in str(exc).lower():
                    raise


async def init_db() -> None:
    """DB初期化（存在しなければ作成）+ 軽量マイグレーション"""
    path = get_db_path(DB_PATH)
    context = CURRENT_STORAGE.get()
    # Hosted requests carry the identity that passed the owner-locked initialization.
    # A replaced database or an unavailable inode keeps the usual migration path.
    initialized = context.initialized_db if context else None
    if initialized and initialized[1] and initialized == database_identity(path):
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    if context:
        await anyio.to_thread.run_sync(_initialize_hosted, path)
        return
    async with aiosqlite.connect(path) as db:
        await db.executescript(DDL)
        # マイグレーション（列が無ければ追加、あれば無視）
        for sql in MIGRATIONS:
            try:
                await db.execute(sql)
            except aiosqlite.OperationalError as exc:
                if "duplicate column name" not in str(exc).lower():
                    raise
        await db.commit()


async def get_db():
    """依存注入用: async generator"""
    async with aiosqlite.connect(get_db_path(DB_PATH)) as db:
        db.row_factory = aiosqlite.Row
        yield db
