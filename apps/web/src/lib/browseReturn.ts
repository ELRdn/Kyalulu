import { useEffect, useRef, type MouseEvent } from 'react';

type BrowseState = { query?: string; saved?: boolean; selected?: string };
type Bookmark = BrowseState & { top: number; left: number; card: string; keyboard: boolean };
const ART_ORIGIN = 'kyalulu-scene-origin';

/** Keep the list position on the originating history entry, including full-page Next transitions. */
export function readBrowseReturn(): Bookmark | undefined {
  return typeof window === 'undefined' ? undefined : window.history.state?.kyaluluBrowse;
}

export function canGoBackInApp() {
  // Public pages use no-referrer. Navigation entries are limited to the current origin.
  const navigation = (window as Window & { navigation?: { canGoBack: boolean } }).navigation;
  return navigation?.canGoBack ?? (history.state?.idx > 0 || history.state?.fromKyaluluList === true ||
    (!!document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1));
}

/** Keep the Back destination across a document replacement. WebKit may have
 * neither navigation.canGoBack nor a referrer, and replace drops history.state. */
export function replaceCharacterPage(url: string) {
  if (history.state?.fromKyaluluList) {
    try {
      // Only carry the origin flag. Don't replay the card animation or store the URL.
      sessionStorage.setItem(ART_ORIGIN, JSON.stringify({ at: Date.now() }));
    } catch { /* Back still has an in-app fallback. */ }
  }
  location.replace(url);
}

export function useBrowseReturn(ready: boolean, state: BrowseState) {
  const restored = useRef(false);
  useEffect(() => {
    const bookmark = readBrowseReturn();
    if (!ready || !bookmark || restored.current) return;
    restored.current = true;
    const main = document.getElementById('main');
    if (!main) return;
    const tags = main.querySelector<HTMLElement>('.k-chip-row--scroll');
    if (tags) tags.scrollLeft = bookmark.left;
    main.scrollTop = bookmark.top;
    if (bookmark.keyboard) {
      const links = main.querySelectorAll<HTMLAnchorElement>('a:not([aria-hidden="true"])');
      Array.from(links).find(link => link.getAttribute('href') === bookmark.card)?.focus({ preventScroll: true });
    }
  }, [ready]);

  return (event: MouseEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
    const main = event.currentTarget.closest('main');
    if (!link || !main) return;
    const bookmark: Bookmark = {
      ...state, top: main.scrollTop, left: main.querySelector('.k-chip-row--scroll')?.scrollLeft ?? 0,
      card: link.getAttribute('href') ?? '', keyboard: event.detail === 0,
    };
    try {
      history.replaceState({ ...history.state, kyaluluBrowse: bookmark }, '');
      const art = link.querySelector('.k-media-card__art, .k-home-hero__art');
      if (art) {
        // Full document transitions only need geometry. Never copy the portrait or character data.
        const { x, y, width, height } = art.getBoundingClientRect();
        sessionStorage.setItem(ART_ORIGIN, JSON.stringify({ x, y, width, height, at: Date.now() }));
      }
    } catch { /* Browsing works even when history storage is unavailable. */ }
  };
}

/** Expand a crop of the destination art from the chosen card without stretching its aspect ratio. */
export function revealCharacterArt(hero: HTMLDivElement | null) {
  if (!hero) return;
  try {
    const value = sessionStorage.getItem(ART_ORIGIN);
    if (!value) return;
    sessionStorage.removeItem(ART_ORIGIN);
    const { x, y, width, height, at } = JSON.parse(value);
    if (!Number.isFinite(at) || Date.now() - at > 10000) return;
    history.replaceState({ ...history.state, fromKyaluluList: true }, '');
    if (!width || !height || Date.now() - at > 1200 || !hero.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const end = hero.getBoundingClientRect();
    if (!end.width || !end.height) return;
    const timing = { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' };
    // A wide feature image or a distant grid card would slide behind the
    // dialogue, briefly covering it. Reveal the portrait in its own column.
    const column = end.width < window.innerWidth * .65;
    if (column && (x + width > end.right + 20 || width > end.width)) {
      hero.animate([
        { transform: 'translateY(10px)', clipPath: 'inset(0 0 24% 0 round 20px)', opacity: .72 },
        { transform: 'none', clipPath: 'inset(0 round 20px)', opacity: 1 },
      ], timing);
      return;
    }
    // When a card rises from beneath the first line, let the face clear the
    // bubble before revealing the text. Keep the back button interactive.
    if (!column && y + height > end.bottom + 40) {
      hero.parentElement?.querySelector('.k-plot-body')?.animate?.([
        { opacity: 0 }, { opacity: 0, offset: .28 }, { opacity: 1 },
      ], { duration: 280, easing: 'linear' });
    }
    const scale = Math.max(width / end.width, height / end.height);
    const dx = x + width / 2 - end.x - end.width / 2;
    const dy = y + height / 2 - end.y - end.height / 2;
    const insetY = Math.max(0, (end.height - height / scale) / 2);
    const insetX = Math.max(0, (end.width - width / scale) / 2);
    hero.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, clipPath: `inset(${insetY}px ${insetX}px round 16px)` },
      { transform: 'none', clipPath: 'inset(0px 0px round 0px)' },
    ], timing);
  } catch { /* The destination is already visible without animation. */ }
}
