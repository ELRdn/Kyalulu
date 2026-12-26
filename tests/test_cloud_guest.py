"""Anonymous read-only browsing, with no provider calls or anonymous accounts."""
from dataclasses import replace
from uuid import uuid4

import httpx
import pytest

from python.cloud.app import create_app
from python.cloud.auth import SESSION_COOKIE, provider_consent_version
from python.cloud.community import Community
from python.core.portable_schema import PortableDocument
from python.storage import db as storage, library
from python.storage.context import CloudStorageContext, storage_context
from test_cloud_cost_accounting import config

pytestmark = pytest.mark.asyncio


def hosted(tmp_path, *, community=False):
    cfg = replace(config(tmp_path), private_test=not community,
                  community_enabled=community, legal_approved=community)

    def no_network(request):
        pytest.fail("Guest access tests must not call any external API")

    return create_app(cfg, transport=httpx.MockTransport(no_network))


def client(app):
    return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="https://cloud.test")


async def test_static_release_cache_policy(isolated):
    web = isolated / "built"
    chunk = "_next/static/chunks/app/chats/page-12d624d4f851b009.js"
    stylesheet = "_next/static/css/1b5d0134cc93cdf1.css"
    stable = "_next/static/chunks/runtime.js"
    vite = "assets/main-BCaWoXho.js"
    vite_css = "assets/main-Cw0aS2uH.css"
    portrait = "icons/mocha-1.png"
    derivative = "icons/mocha-1-384.webp"
    other_webp = "icons/other-384.webp"
    for path in (chunk, stylesheet, stable, vite, vite_css, portrait, derivative, other_webp, "assets/runtime.js",
                 "icons/icon-192.png", "index.html", "404.html", "sw.js"):
        target = web / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text("Example static response", encoding="utf-8")
    app = create_app(replace(config(isolated), web_dist=web))
    policy = "private, max-age=31536000, immutable"
    async with client(app) as c:
        for path, policy in ((chunk, policy), (stylesheet, policy),
                             (vite, "public, max-age=31536000, immutable"),
                             (vite_css, "public, max-age=31536000, immutable"),
                             (portrait, "public, no-cache"), (derivative, "public, no-cache")):
            response = await c.get("/" + path)
            assert response.status_code == 200 and response.headers["cache-control"] == policy
            validated = await c.get("/" + path, headers={"If-None-Match": response.headers["etag"]})
            assert validated.status_code == 304 and validated.headers["cache-control"] == policy
        for path in (stable, other_webp, "sw.js", "index.html", "assets/runtime.js", "icons/icon-192.png",
                     "assets/missing-BCaWoXho.js", "_next/static/chunks/missing-12d624d4f851b009.js"):
            response = await c.get("/" + path)
            assert "no-store" in response.headers["cache-control"]
        assert (await c.get("/api/mobile/status")).headers["cache-control"] == "no-store"


async def test_official_character_link_reads_one_public_card(isolated, monkeypatch):
    from python.cloud import public_pages

    directory = isolated / "official"
    directory.mkdir()
    monkeypatch.setattr(public_pages, "CHAR_DIR", directory)
    public = directory / "mocha.yaml"
    public.write_text(
        "id: mocha\nofficial: true\nnsfw: false\ndisplay_name: Mocha\nnotes: INTERNAL\n"
        "intro: Hello\nalternate_greetings: [Welcome]\nrecommended_generation: {temperature: 0.65, top_p: 0.8}\n",
        encoding="utf-8",
    )
    (directory / "hidden.yaml").write_text("id: hidden\nofficial: true\nnsfw: true\n", encoding="utf-8")
    (directory / "private.yaml").write_text("id: private\nofficial: false\nnsfw: false\n", encoding="utf-8")
    app = hosted(isolated)
    async with client(app) as c:
        c.cookies.set(SESSION_COOKIE, "expired-fixture")
        response = await c.get("/api/cloud/public/characters/mocha")
        assert response.status_code == 200
        assert response.json() == {"id": "mocha", "display_name": "Mocha", "description": None,
                                   "portrait_url": None, "hook": None}
        assert response.headers["cache-control"] == "public, no-cache"
        tag = response.headers["etag"]
        validated = await c.get("/api/cloud/public/characters/mocha", headers={"If-None-Match": tag})
        assert validated.status_code == 304
        assert validated.content == b""
        assert validated.headers["etag"] == tag
        assert validated.headers["cache-control"] == "public, no-cache"
        opening = await c.get("/api/cloud/public/characters/mocha?opening=true")
        assert opening.json() == {**response.json(), "opening": {
            "id": "mocha", "intro": "Hello", "alternate_greetings": ["Welcome"],
            "recommended_generation": {"temperature": 0.65},
        }}
        assert opening.headers["cache-control"] == "public, no-cache"
        assert opening.headers["etag"] != tag
        changed_variant = await c.get("/api/cloud/public/characters/mocha?opening=true", headers={"If-None-Match": tag})
        assert changed_variant.status_code == 200
        public.write_text(public.read_text(encoding="utf-8") +
                          "opening_replies: ['  Hello  there ', 42, '', 'Tea?', 'Hi', 'Extra']\n", encoding="utf-8")
        with_replies = await c.get("/api/cloud/public/characters/mocha?opening=true")
        assert with_replies.headers["etag"] != opening.headers["etag"]
        assert with_replies.json() == {**opening.json(), "opening_replies": ["Hello there", "Tea?", "Hi"]}
        assert (await c.get("/api/cloud/public/characters/mocha")).json() == response.json()
        for name in ("hidden", "private", "missing", "lib_unused"):
            assert (await c.get("/api/cloud/public/characters/" + name + "?opening=true")).status_code == 404
        public.write_text("id: mocha\nofficial: true\nnsfw: true\n", encoding="utf-8")
        unavailable = await c.get("/api/cloud/public/characters/mocha", headers={"If-None-Match": tag})
        assert unavailable.status_code == 404
        assert unavailable.headers.get("etag") is None
    assert not (app.state.store.config.root / "tenants").exists()


async def test_guest_catalog_is_sfw_and_never_opens_private_storage(isolated, monkeypatch):
    from python.core import prompt_compiler
    app = hosted(isolated)
    chars, worlds = isolated / "chars", isolated / "worlds"
    chars.mkdir(); worlds.mkdir()
    (chars / "public.yaml").write_text("id: public\ndisplay_name: Public\nnsfw: false\nintro: Public introduction\n", encoding="utf-8")
    (chars / "adult.yaml").write_text("id: adult\ndisplay_name: Adult\nnsfw: true\n", encoding="utf-8")
    (worlds / "public.yaml").write_text("id: public-world\ndisplay_name: Public world\n", encoding="utf-8")
    monkeypatch.setattr(prompt_compiler, "CHAR_DIR", chars)
    monkeypatch.setattr(prompt_compiler, "WORLD_DIR", worlds)

    async def no_private_db():
        pytest.fail("Anonymous catalog must not initialize a runtime DB")

    monkeypatch.setattr(storage, "init_db", no_private_db)
    async with client(app) as c:
        for cookie in (None, "expired-browser"):
            if cookie:
                c.cookies.set(SESSION_COOKIE, cookie)
            status = await c.get("/api/mobile/status")
            assert status.status_code == 200 and status.json()["authenticated"] is False
            assert status.json()["owner_scope"] is None
            capabilities = await c.get("/api/capabilities")
            assert capabilities.status_code == 200
            response = await c.get("/api/characters")
            assert response.status_code == 200
            assert [v["id"] for v in response.json()["characters"]] == ["public"]
            assert response.json()["characters"][0]["intro"] == "Public introduction"
            assert response.headers["cache-control"] == "no-store"
            assert "set-cookie" not in response.headers
            assert (await c.get("/api/characters?include_nsfw=true")).status_code == 403
            assert (await c.get("/api/worlds")).json()["worlds"][0]["id"] == "public-world"
    assert not (app.state.store.config.root / "tenants").exists()
    with app.state.store.transaction() as db:
        assert db.execute("SELECT COUNT(*) FROM accounts").fetchone()[0] == 0
        assert db.execute("SELECT COUNT(*) FROM sessions").fetchone()[0] == 0
        assert db.execute("SELECT COUNT(*) FROM operations").fetchone()[0] == 0


@pytest.mark.parametrize("method,path", [
    ("POST", "/api/chat"), ("POST", "/api/cloud/quotes"),
    ("POST", "/api/chat/stream"), ("GET", "/api/chat/sessions"),
    ("GET", "/api/chat/generations/private"), ("POST", "/api/chat/generations/private/cancel"),
    ("GET", "/api/chat/history?session_id=private"), ("GET", "/api/chat/context/private"),
    ("PUT", "/api/chat/settings"), ("GET", "/api/library"),
    ("GET", "/api/library/private"), ("GET", "/api/library/assets/private"),
    ("GET", "/api/models"), ("GET", "/api/personas"),
    ("POST", "/api/prompt/compile"), ("POST", "/api/library"),
    ("POST", "/api/community/works"), ("DELETE", "/api/community/works/public"),
    ("PUT", "/api/community/works/public/reaction"),
    ("POST", "/api/community/works/public/comments"),
    ("PUT", "/api/community/authors/public/follow"),
    ("POST", "/api/community/reports"), ("GET", "/api/cloud/profile"),
    ("GET", "/api/cloud/account"), ("GET", "/api/cloud/sync"),
    ("HEAD", "/api/characters"), ("GET", "/api/community/works/public/reaction"),
])
async def test_guest_cannot_read_private_data_or_mutate(isolated, method, path):
    app = hosted(isolated, community=True)
    async with client(app) as c:
        response = await c.request(method, path, headers={"Origin": "https://cloud.test"})
        assert response.status_code == 401
        if method != "HEAD":
            assert response.json()["code"] == "authentication_required"
    assert not (app.state.store.config.root / "tenants").exists()


async def test_guest_public_snapshots_comments_and_authors_remain_read_only(isolated):
    app = hosted(isolated, community=True)
    community = Community(app.state.store.config.root / "community.db")
    work = community.publish("creator", "Public author", "private-item", 1,
                             PortableDocument(name="Public work", data={"description": "public text", "first_mes": "public scene", "tags": ["story"]}))
    community.register("reader", "Reader")
    community.comment("reader", work["id"], "public comment")
    async with client(app) as c:
        for path in ("/api/community/works", "/api/community/works?q=Public&tag=story",
                     f"/api/community/works/{work['id']}",
                     f"/api/community/works/{work['id']}/comments",
                     f"/api/community/authors/{work['author_id']}"):
            response = await c.get(path)
            assert response.status_code == 200, response.text
            assert "set-cookie" not in response.headers
            assert "private-item" not in response.text
        detail = (await c.get(f"/api/community/works/{work['id']}")).json()
        assert detail["owned"] is False and detail["reactions"] == [] and detail["following"] is False
        assert detail["document"]["data"]["first_mes"] == "public scene"
        assert (await c.get(f"/api/community/works/{work['id']}/comments")).json()["comments"][0]["text"] == "public comment"
        assert (await c.get("/api/community/works/missing")).status_code == 404
    assert not (app.state.store.config.root / "tenants").exists()
    with community.db() as db:
        assert db.execute("SELECT COUNT(*) FROM authors WHERE owner=''").fetchone()[0] == 0
    with app.state.store.transaction() as db:
        assert db.execute("SELECT COUNT(*) FROM accounts").fetchone()[0] == 0


async def test_guest_read_does_not_enable_unaccepted_community(isolated):
    app = hosted(isolated)
    async with client(app) as c:
        response = await c.get("/api/community/works")
        assert response.status_code == 503
        assert response.json()["code"] == "community_awaiting_acceptance"


@pytest.mark.parametrize('signed_in', [False, True])
async def test_unified_mode_closes_legacy_publication_bypass_and_preserves_rows(isolated, signed_in):
    cfg = replace(config(isolated), private_test=False, legal_approved=True,
                  community_enabled=True, unified_enabled=True)
    app = create_app(cfg, transport=httpx.MockTransport(lambda _: pytest.fail('No external API calls')))
    community = Community(cfg.root / 'community.db')
    work = community.publish('creator', 'Creator', 'legacy', 1, PortableDocument(name='Existing legacy snapshot'))
    async with client(app) as c:
        if signed_in:
            owner = str(uuid4())
            app.state.store.account(owner, consent=provider_consent_version(cfg))
            app.state.auth.save('browser', owner, {'access_token': 'fixture', 'refresh_token': 'fixture', 'expires_in': 3600})
            c.cookies.set(SESSION_COOKIE, 'browser')
        assert (await c.get('/api/capabilities')).json()['features']['community'] is False
        for path in ('/api/community/works', '/api/community/works?q=Existing',
                     '/api/community/works/' + work['id'], '/api/community/works/' + work['id'] + '/comments',
                     '/api/community/authors/' + work['author_id']):
            response = await c.get(path)
            assert response.status_code == 503 and response.json()['code'] == 'community_awaiting_acceptance'
            assert 'Existing legacy snapshot' not in response.text
        if signed_in:
            response = await c.post('/api/community/works', headers={'Origin': cfg.origin}, json={'item_id': 'legacy', 'revision': 1})
            assert response.status_code == 503 and response.json()['code'] == 'community_awaiting_acceptance'
    assert community.detail('creator', work['id'])['name'] == 'Existing legacy snapshot'


async def test_authenticated_catalog_retains_private_library_and_visibility(isolated):
    app = hosted(isolated, community=True)
    owner = str(uuid4())
    app.state.store.account(owner, consent=provider_consent_version(app.state.store.config))
    app.state.auth.save("browser", owner, {"access_token": "fixture", "refresh_token": "fixture", "expires_in": 3600})
    context = CloudStorageContext.for_owner(app.state.store.config.root / "tenants", owner)
    with storage_context(context):
        await storage.init_db()
        item = library.save_item(PortableDocument(name="Private character", data={"description": "private secret"}))
    community = Community(app.state.store.config.root / "community.db")
    work = community.publish("creator", "Creator", "item", 1, PortableDocument(name="Blocked work"))
    community.relation(owner, work["author_id"], True, block=True)
    async with client(app) as c:
        c.cookies.set(SESSION_COOKIE, "browser")
        catalog = await c.get("/api/characters")
        assert catalog.status_code == 200 and item.id in {v["id"] for v in catalog.json()["characters"]}
        assert (await c.get("/api/chat/sessions")).status_code == 200
        assert (await c.get("/api/community/works")).json()["works"] == []
        assert (await c.get(f"/api/community/works/{work['id']}")).status_code == 404
        c.cookies.clear()
        guest = await c.get("/api/characters")
        assert item.id not in {v["id"] for v in guest.json()["characters"]}
        assert "private secret" not in guest.text
        assert len((await c.get("/api/community/works")).json()["works"]) == 1
