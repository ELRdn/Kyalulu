import asyncio
from dataclasses import replace
from uuid import uuid4

import httpx
import pytest

from python.cloud.app import create_app
from python.cloud.auth import provider_consent_version
from python.cloud.config import CloudConfig
from python.cloud.store import CloudError, CloudStore
from test_cloud_cost_accounting import VALID_OUTPUT, config, enroll, generation_response
from test_cloud_one_shot import client, drain_backups, events, intent, operations


@pytest.fixture
def load_env(tmp_path, monkeypatch):
    monkeypatch.setenv("KYALULU_CLOUD_MODE", "1")
    monkeypatch.setenv("KYALULU_CLOUD_ORIGIN", "https://cloud.test")
    monkeypatch.setenv("KYALULU_CLOUD_DATA_DIR", str(tmp_path))
    monkeypatch.setenv("KYALULU_CLOUD_SECRET", "s" * 32)
    monkeypatch.delenv("KYALULU_CLOUD_GENERATION_CONCURRENCY", raising=False)
    monkeypatch.delenv("KYALULU_CLOUD_GENERATION_QUEUE_MAX", raising=False)
    return CloudConfig.from_env


def test_queue_defaults_and_boundary_overrides(load_env, monkeypatch):
    default = load_env()
    assert (default.generation_concurrency, default.generation_queue_max) == (2, 32)
    for active, waiting in ((1, 0), (8, 16), (64, 128)):
        monkeypatch.setenv("KYALULU_CLOUD_GENERATION_CONCURRENCY", str(active))
        monkeypatch.setenv("KYALULU_CLOUD_GENERATION_QUEUE_MAX", str(waiting))
        cfg = load_env()
        assert (cfg.generation_concurrency, cfg.generation_queue_max) == (active, waiting)


@pytest.mark.parametrize("field,raw", [
    ("CONCURRENCY", "0"), ("CONCURRENCY", "65"), ("CONCURRENCY", "4.5"),
    ("QUEUE_MAX", "-1"), ("QUEUE_MAX", "129"), ("QUEUE_MAX", ""),
])
def test_queue_rejects_invalid_settings(load_env, monkeypatch, field, raw):
    name = "KYALULU_CLOUD_GENERATION_" + field
    monkeypatch.setenv(name, raw)
    with pytest.raises(ValueError, match=name):
        load_env()


@pytest.mark.asyncio
async def test_parallel_accounts_cannot_overcommit_operator_funds(tmp_path):
    cfg = replace(config(tmp_path), private_test=False, signup_limit=4,
                  monthly_subsidy_jpy=0, generation_concurrency=8)
    store = CloudStore(cfg)
    store.add_funds(10_000_000, "parallel-fixture")
    owners = [str(uuid4()) for _ in range(4)]
    for owner in owners:
        store.account(owner, consent=provider_consent_version(cfg))

    def reserve(owner):
        try:
            store.reserve(owner, "send", "fingerprint", None, 0,
                          prepared_quote={"route": "cloud-standard", "credits": 0, "cost": 5_000_000})
        except CloudError as exc:
            assert (exc.code, exc.status) == ("operator_budget_exhausted", 503)
            return None
        return owner

    admitted = [owner for owner in await asyncio.gather(*(asyncio.to_thread(reserve, o) for o in owners)) if owner]
    assert len(admitted) == 2
    with store.read() as db:
        assert db.execute("SELECT SUM(amount) FROM fund_holds").fetchone()[0] == 10_000_000
        assert db.execute("SELECT COUNT(*) FROM operations").fetchone()[0] == 2
    for owner in admitted:
        store.settle(owner, "send", 0, success=False)
    with store.read() as db:
        assert db.execute("SELECT COUNT(*) FROM fund_holds").fetchone()[0] == 0


@pytest.mark.parametrize("waiting", [0, 1])
@pytest.mark.asyncio
async def test_stream_rejects_overflow_before_hold_and_accepts_same_key_after_drain(tmp_path, waiting):
    entered = asyncio.Event()
    release = asyncio.Event()
    calls = 0

    async def respond(_):
        nonlocal calls
        calls += 1
        entered.set()
        await release.wait()
        return generation_response(VALID_OUTPUT, {"prompt_tokens": 10, "completion_tokens": 5, "cost": .00001})

    cfg = replace(config(tmp_path), private_test=False, signup_limit=4, monthly_subsidy_jpy=3000,
                  generation_concurrency=1, generation_queue_max=waiting)
    app = create_app(cfg, transport=httpx.MockTransport(respond))
    owners = [enroll(app, cookie=f"browser-{i}") for i in range(waiting + 2)]

    async def post(i, body):
        async with client(app, owners[i]) as api:
            api.cookies.set("__Host-kyalulu_cloud", f"browser-{i}")
            return await api.post("/api/chat/start/stream", json=body)

    first = asyncio.create_task(post(0, intent()))
    queued = []
    body = intent()
    try:
        await asyncio.wait_for(entered.wait(), 10)
        if waiting:
            queued.append(asyncio.create_task(post(1, intent())))
            async with asyncio.timeout(10):
                while not app.state.jobs.queue.queues["normal"]:
                    await asyncio.sleep(.005)
        rejected = await post(len(owners) - 1, body)
        assert rejected.status_code == 429 and rejected.json()["code"] == "generation_queue_full"
        assert operations(app, owners[-1]) == [] and calls == 1
    finally:
        release.set()
        admitted = await asyncio.wait_for(asyncio.gather(first, *queued), 10)
    assert all(events(response)[-1][0] == "done" for response in admitted)
    assert events(await post(len(owners) - 1, body))[-1][0] == "done"
    assert events(await post(len(owners) - 1, body))[-1][0] == "done"
    assert calls == len(owners)
    for owner in owners:
        [operation] = operations(app, owner)
        assert operation["charged_credits"] == 1
        await drain_backups(app, owner)
