"""Exercise the unified guest path with local, general-audience fixtures only."""
import asyncio
import os
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urlsplit

from playwright.async_api import async_playwright, expect
from browser_fixture_server import local_vite

OUTPUT = Path(__file__).resolve().parents[1] / ".artifacts/browse-interactions"
STATUS = {
    "cloud_mode": True, "authenticated": False, "remote_mode": False,
    "login_available": True, "login_countries": ["JP", "US"],
    "operator_route": {"provider": "deepseek", "safety": {"enabled": False}},
    "provider_consent_version": "2026-10-03-provider-routing-v2-deepseek-direct-generation",
}
CARDS = [
    {"id": "tea", "display_name": "シオン", "hook": "紅茶を選ぼう", "description": "雨上がりの庭",
     "tags": ["執事", "黒猫"], "intro": "いらっしゃいませ。", "opening_replies": ["こんにちは", "おすすめは？"],
     "portrait_url": "/icons/shion-butler-1.png"},
    {"id": "librarian_sfw", "display_name": "灯", "tags": ["本"], "description": "閉館前の図書館"},
    {"id": "missing", "display_name": "VeryLongName" * 7, "tags": ["黒猫"], "hook": "長い説明" * 15,
     "portrait_url": "/icons/missing-fixture.png"},
    *({"id": f"card-{i}", "display_name": f"読書家 {i}", "description": "散歩", "tags": ["日常"]}
      for i in range(6)),
]


async def check(browser, origin, width, height, reduced):
    touch = width < 900
    context = await browser.new_context(locale="ja-JP", is_mobile=touch, has_touch=touch,
                                        viewport={"width": width, "height": height}, service_workers="block",
                                        reduced_motion="reduce" if reduced else "no-preference")
    unexpected, errors = [], []
    cards = list(CARDS)

    async def intercept(route):
        request = route.request
        url = urlsplit(request.url)
        if url.netloc != urlsplit(origin).netloc or request.method != "GET":
            unexpected.append((request.method, url.path))
            return await route.abort()
        if url.path == "/icons/missing-fixture.png":
            return await route.fulfill(status=404)
        if not url.path.startswith("/api/"):
            return await route.continue_()
        data = {"/api/mobile/status": STATUS, "/api/cloud/status": STATUS,
                "/api/characters": {"characters": cards},
                "/api/worlds": {"worlds": [{"id": "town", "display_name": "空の街", "description": "雲の上の街"}]}}
        if url.path not in data:
            unexpected.append((request.method, url.path))
            return await route.abort()
        await route.fulfill(json=data[url.path])

    await context.route("**/*", intercept)
    page = await context.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(10000)

    async def hit(selector):
        target = page.locator(selector).first
        if touch:
            await target.tap()
        else:
            await target.click()

    async def fits():
        overflow = await page.evaluate("""() => [...document.querySelectorAll(
          'html,main,.k-page,.k-section,.k-plot,.k-plot-details,.k-plot-details__content,.k-plot-composer'
        )].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => [e.className, e.scrollWidth, e.clientWidth])""")
        if overflow:
            await page.screenshot(path=OUTPUT / f"overflow-{width}.png")
            outside = await page.evaluate("""() => [...document.querySelectorAll('main *')]
              .filter(e => e.getBoundingClientRect().right > innerWidth + 1)
              .map(e=>[e.className,e.getBoundingClientRect().right]).slice(0,12)""")
            raise AssertionError((width, overflow, outside))

    try:
        await page.goto(origin)
        hero = page.locator('.k-home-hero__cta[aria-hidden="false"]')
        await expect(hero).to_have_count(1)
        first = await hero.get_attribute("href")
        for _ in range(3):
            await hit(".k-home-pager button:last-child")
        await page.wait_for_function("""() => {
          const row = document.querySelector('.k-home-hero');
          return Math.abs(row.scrollLeft - 3 * row.clientWidth) < 1;
        }""")
        await hit(".k-home-pager button:last-child")
        await expect(hero).to_have_attribute("href", first)
        if touch:
            await hit(".k-home-pager button:last-child")
        else:
            await hero.press("ArrowRight")
        await expect(hero).not_to_have_attribute("href", first)
        await page.wait_for_function("""() => {
          const row=document.querySelector('.k-home-hero');
          return Math.abs(row.scrollLeft-row.clientWidth) < 1;
        }""")
        selected = await hero.get_attribute("href")
        assert selected not in await page.locator(".k-char-card").evaluate_all("els=>els.map(a=>a.getAttribute('href'))")
        await fits()
        await hit('.k-home-hero__cta[aria-hidden="false"]')
        await hit(".k-plot-bar__back")
        await expect(hero).to_have_attribute("href", selected)
        await hit(".k-home-saved")
        await hit(".k-home-empty a")
        field = page.locator("#character-search")
        grid = page.locator(".k-char-card")
        await expect(grid).to_have_count(len(CARDS))
        await expect(page.locator('a[href="/characters/missing"] .k-character-monogram')).to_have_count(1)
        await fits()
        await hit('.k-chip:has-text("黒猫")')
        await expect(grid).to_have_count(2)
        await field.fill("＃本")
        await expect(grid).to_have_count(1)
        await expect(grid).to_have_attribute("href", "/characters/librarian_sfw")
        await field.fill("しおん")
        await expect(grid).to_have_count(1)
        await expect(grid).to_have_attribute("href", "/characters/tea")
        await field.fill("紅茶")
        await grid.press("Enter")
        message = page.locator(".k-plot-composer input")
        await expect(message).to_be_in_viewport(ratio=1)
        if width > height:
            await expect(page.locator(".k-scene-preview")).to_be_in_viewport(ratio=1)
            await expect(page.locator(".k-plot-profile-link")).to_be_in_viewport(ratio=1)
        await message.focus()
        y = (await message.bounding_box())["y"]
        await message.fill("紅茶をください")
        await expect(page.locator(".k-starter")).to_have_count(0)
        assert abs((await message.bounding_box())["y"] - y) < 1
        await message.fill("")
        await message.blur()
        await hit(".k-plot-profile-link")
        close = page.locator(".k-dialog-close")
        await close.wait_for()
        await close.evaluate("el=>Promise.all(el.closest('dialog').getAnimations({subtree:true}).map(a=>a.finished))")
        top = (await close.bounding_box())["y"]
        await page.locator("#detail-about").press("ArrowRight")
        await expect(page.locator("#detail-profile")).to_be_focused()
        await page.locator("#detail-profile").press("End")
        await expect(page.locator("#detail-worlds")).to_be_focused()
        assert abs((await close.bounding_box())["y"] - top) < 1
        await page.locator("#detail-worlds").press("Home")
        await hit(".k-plot-details__save")
        await expect(page.locator(".k-plot-details__save")).to_have_attribute("aria-pressed", "true")
        await fits()
        await page.locator(".k-plot-details__content").evaluate("e=>e.scrollTop=e.scrollHeight")
        await expect(page.locator(".k-dialog-close")).to_be_in_viewport(ratio=1)
        await hit(".k-dialog-close")
        await expect(page.locator("dialog[open]")).to_have_count(0)
        await hit(".k-plot-replies__close")
        await hit(".k-plot-replies__open")
        await hit(".k-starter")
        await expect(page.locator(".k-cloud-login__head")).to_contain_text("こんにちは")
        await hit(".k-cloud-login__email summary")
        await page.locator(".k-cloud-login__sheet .k-connect-screen__body").evaluate("e=>e.scrollTop=e.scrollHeight")
        await expect(page.locator(".k-dialog-close")).to_be_in_viewport(ratio=1)
        await hit(".k-dialog-close")
        await expect(page.locator("dialog[open]")).to_have_count(0)
        assert await page.evaluate("sessionStorage.getItem('kyalulu-pending-start')") is None
        await hit(".k-plot-bar__back")
        await expect(field).to_have_value("紅茶")
        await expect(grid).to_have_count(1)
        await expect(grid).to_be_focused()
        await hit(".k-search-clear")
        await expect(field).to_be_focused()
        await expect(grid).to_have_count(len(CARDS))
        await field.fill("存在しない語")
        await hit(".k-empty .k-btn")
        await expect(grid).to_have_count(len(CARDS))
        await hit('nav a:visible[href="/"]')
        await hit(".k-home-saved")
        await expect(grid).to_have_count(1)
        await expect(grid).to_have_attribute("href", "/characters/tea")
        await hit(".k-char-card")
        await hit(".k-plot-profile-link")
        await hit("#detail-worlds")
        await hit(".k-plot-details .k-world-list a")
        world = page.locator("#worlds .k-world-row[aria-pressed=true]")
        await expect(world).to_be_focused()
        await expect(world).to_be_in_viewport()
        cards[:] = CARDS[:1]
        await page.goto(origin)
        await expect(hero).to_have_count(1)
        await expect(page.locator(".k-home-pager")).to_have_count(0)
        await expect(page.locator(".k-home-more")).to_be_visible()
        assert not errors and not unexpected, (errors, unexpected)
        print(f"OK {width}x{height} touch={touch} reduced={reduced}", flush=True)
    finally:
        await context.close()


async def main():
    with patch.dict(os.environ, {"VITE_UNIFIED_APP": "1"}):
        async with local_vite(OUTPUT) as origin, async_playwright() as runtime:
            browser = await runtime.chromium.launch()
            try:
                for shape in [(390, 844, False), (1440, 900, False), (320, 568, True), (844, 390, True)]:
                    await check(browser, origin, *shape)
            finally:
                await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
