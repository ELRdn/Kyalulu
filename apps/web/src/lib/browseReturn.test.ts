import { afterEach, expect, it, vi } from 'vitest';
import { canGoBackInApp, replaceCharacterPage, revealCharacterArt } from './browseReturn';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function browser(fromList: boolean) {
  const stored = new Map<string, string>();
  const history = {
    state: fromList ? { fromKyaluluList: true } : {},
    length: 2,
    replaceState(next: object) { this.state = next; },
  };
  // No Navigation API and no referrer, as on a public entry in WebKit.
  vi.stubGlobal('window', { history });
  vi.stubGlobal('document', { referrer: '' });
  vi.stubGlobal('history', history);
  vi.stubGlobal('location', { replace: vi.fn(() => { history.state = {}; }) });
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => stored.get(key),
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  });
  return stored;
}

it('keeps Back across a profile replacement without recording its URL or replaying the art', () => {
  const stored = browser(true);
  const animate = vi.fn();
  const target = '/characters/tea?view=profile#about';
  replaceCharacterPage(target);
  expect(location.replace).toHaveBeenCalledWith(target);
  expect([...stored.values()].map(v => JSON.parse(v))).toEqual([{ at: expect.any(Number) }]);
  revealCharacterArt({ animate } as unknown as HTMLDivElement);
  expect(canGoBackInApp()).toBe(true);
  expect(animate).not.toHaveBeenCalled();
  expect(stored.size).toBe(0);
});

it('never treats a direct visit or stale marker as permission to leave the app', () => {
  const stored = browser(false);
  replaceCharacterPage('/characters/tea?view=profile');
  expect(stored.size).toBe(0);
  expect(canGoBackInApp()).toBe(false);
  history.replaceState({ fromKyaluluList: true }, '');
  replaceCharacterPage('/characters/tea?start=opaque');
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 11000);
  revealCharacterArt({} as HTMLDivElement);
  expect(stored.size).toBe(0);
  expect(canGoBackInApp()).toBe(false);
});
