import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import Sidebar, { NAV } from "./Sidebar";
import Icon from "../components/ui/Icon";
import Dialog from "../components/ui/Dialog";
import { useDisplayName, useProfileExtras } from "../lib/profile";
import { useAccountProfile } from '../lib/accountProfile';
import "./shell.css";
import { useRuntimeAccess } from '../components/RuntimeGate';
import { isCloudGuest } from '../lib/cloudGuest';
import CreditOptions, { AdBanner } from '../components/CreditOptions';
import { labels, useLanguage } from '../lib/appContext';
import UnifiedSync from '../components/UnifiedSync';
import CloudLogin from '../components/CloudLogin';

const CommandPalette = lazy(() => import('../components/CommandPalette'));

const TAB_MOVE = 'kyalulu-tab-move';

/** Which sidebar tab a page belongs to; pages outside the five tabs fall back to Home. */
function sidebarSection(path: string) {
  const under = (...roots: string[]) => roots.some((root) => path === root || path.startsWith(`${root}/`));
  if (under('/create/settings', '/profile', '/studio', '/status', '/research', '/migration', '/publications', '/legal')) return '/profile';
  if (under('/discover', '/characters', '/authors', '/works', '/published')) return '/discover';
  if (under('/chats')) return '/chats';
  if (under('/create')) return '/create';
  return '/';
}

export default function AppShell() {
  const language=useLanguage(),t=labels[language],en=language==='en';
  const guest = isCloudGuest(useRuntimeAccess());
  const navigate = useNavigate();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const displayName = useDisplayName();
  const { avatar } = useProfileExtras();
  const accountSync = useAccountProfile();
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const section = sidebarSection(location.pathname);
  const selectedIndex = NAV.findIndex(item => item.to === section);
  const discover = location.pathname === "/discover";
  const onTab = (event: MouseEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
    const link = (event.target as Element).closest('a');
    const to = link?.getAttribute('href')?.replace(/^#/, '');
    const next = NAV.findIndex(item => item.to === to);
    if (next < 0) return;
    if (to === location.pathname && (!location.search || discover)) {
      event.preventDefault();
      const main = mainRef.current;
      main?.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      if (discover) main?.querySelector<HTMLInputElement>('#character-search')?.focus({ preventScroll: true });
      return;
    }
    if (document.documentElement.dataset.kyaluluFrontend !== 'next' || selectedIndex === next) return;
    try {
      sessionStorage.setItem(TAB_MOVE, JSON.stringify({ from: selectedIndex, next, at: Date.now() }));
    } catch { /* The selection remains visible without a transition. */ }
  };

  // Same-document navigation uses CSS. A full Next navigation mounts a new marker.
  const previousIndex = useRef<number | null>(null);
  useLayoutEffect(() => {
    const mounted = previousIndex.current !== null;
    previousIndex.current = selectedIndex;
    if (document.documentElement.dataset.kyaluluFrontend !== 'next') return;
    try {
      const saved = sessionStorage.getItem(TAB_MOVE);
      if (!saved) return;
      sessionStorage.removeItem(TAB_MOVE);
      const { from, next, at } = JSON.parse(saved);
      if (mounted || !NAV[from] || next !== selectedIndex || Date.now() - at > 1800 ||
          matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const phone = matchMedia('(max-width: 767px)').matches;
      const marker = mainRef.current?.closest('.k-shell')?.querySelector<HTMLElement>(
        phone ? '.k-shell__bottomnav .k-shell__marker' : '.k-shell__sidebar .k-shell__marker');
      marker?.animate?.([
        { transform: `translate${phone ? 'X' : 'Y'}(${from * 100}%)` },
        { transform: marker.style.transform },
      ], { duration: 280, easing: 'cubic-bezier(.22,1,.36,1)' });
    } catch { /* Storage may be restricted. */ }
  }, [selectedIndex]);
  const openSearch = useCallback(() => {
    if (!guest) setPaletteOpen(true);
    else if (discover) mainRef.current?.querySelector<HTMLInputElement>('#character-search')?.focus();
    else navigate('/discover#find');
  }, [discover, guest, navigate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (paletteOpen) setPaletteOpen(false);
        else if (!document.querySelector('dialog[open]')) openSearch();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openSearch, paletteOpen]);

  // 画面遷移のたびに本文のスクロール位置を先頭へ戻す（前ページの位置を引き継がない）
  useEffect(() => {
    mainRef.current?.scrollTo(0, 0);
    setPaletteOpen(false);
    setLoginOpen(false);
  }, [location.pathname]);

  const closePalette = useCallback(() => setPaletteOpen(false), []);
  const inChat = location.pathname.startsWith("/chats/");
  // 会話中は会話リストが左に来るので、メインナビはアイコンだけにして本文の幅を確保する
  const [talkSplit, setTalkSplit] = useState(false);
  useEffect(() => { const update = (e: Event) => setTalkSplit((e as CustomEvent<boolean>).detail); window.addEventListener('kyalulu-talk-split', update); return () => window.removeEventListener('kyalulu-talk-split', update); }, []);
  const split = talkSplit && location.pathname === '/chats';
  const rail = inChat || split;

  const home = location.pathname === "/";
  const account = guest ? (en ? 'Sign in / Sign up' : 'ログイン / 新規登録') : displayName;

  return (
    <div className={`k-shell ${inChat ? "k-shell--chat" : ""} ${split ? "k-shell--talk-split" : ""} ${home ? "k-shell--home" : ""} ${/^\/(characters|profile)\/./.test(location.pathname) || location.pathname === "/create/settings" || (location.pathname === "/create" && /[?&](edit|preview)=/.test(location.search)) ? "k-shell--immersive" : ""}`}>
      <Sidebar link={Link} language={language} selectedIndex={selectedIndex} compact={rail} onTab={onTab} />

      <div className="k-shell__column">
        {!discover && <header className="k-shell__header">
          <Link to="/" className="k-shell__logo k-shell__logo--mobile" aria-label={en ? 'Kyalulu Home' : 'Kyalulu ホーム'}>
            <img className="k-shell__logo-mark" src={`${import.meta.env.BASE_URL}mascot/v2/face-default.webp`} alt="" aria-hidden="true" width={30} height={30} />
            <span className="k-shell__wordmark">Kyalulu</span>
          </Link>
          <button type="button" className="k-shell__search" onClick={openSearch} aria-keyshortcuts="Control+K Meta+K">
            <Icon name="search" size={20} />
            <span className="k-shell__search-text">{en ? 'Search by mood, scene or #tag' : '気分・場面・#タグで探す'}</span>
            <kbd aria-hidden="true">{typeof navigator !== 'undefined' && /Mac/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>
          </button>
          {guest ? <button type="button" className="k-shell__account" onClick={() => setLoginOpen(true)}>
            <span className="k-shell__account-label">{account}</span>
          </button> : <Link to="/profile" className="k-shell__account" title={account}>
            <span className="k-shell__account-avatar" aria-hidden="true">{avatar ? <img src={avatar} alt="" /> : displayName.trim().charAt(0)}</span>
            <span className="k-shell__profile-name">{account}</span>
          </Link>}
        </header>}

        <main className="k-shell__main" id="main" ref={mainRef}>
          {['/','/discover'].includes(location.pathname)&&<AdBanner/>}
          {accountSync.error && location.pathname!=='/profile' && <div className="k-shell__sync-alert" role="alert">{accountSync.error} <Link to="/profile">{en ? 'Review in My page' : 'マイページで確認'}</Link></div>}
          <Outlet />
        </main>

      <nav className="k-shell__bottomnav" onClickCapture={onTab} aria-label={en ? 'Mobile navigation' : 'モバイルナビゲーション'}>
        <div className="k-shell__bottomnav-row">
          <span className="k-shell__marker" aria-hidden="true" style={{ transform: `translateX(${selectedIndex * 100}%)` }} />
          {NAV.map((item) => {
            const active = section === item.to;
            return (
              <Link key={item.to} to={item.to} aria-current={active ? "page" : undefined} className={`k-shell__bottomnav-item ${active ? "active" : ""}`}>
                <span className="k-shell__bottomnav-pill"><Icon name={item.icon} size={22} /></span>
                <span>{t[item.label]}</span>
              </Link>
            );
          })}
        </div>
      </nav>
      </div>

      {!guest && paletteOpen && <Suspense fallback={
        <Dialog open onClose={closePalette} label={en ? 'Search' : '検索'}><p role="status">{en ? 'Loading search…' : '検索を読み込んでいます…'}</p></Dialog>
      }>
        <CommandPalette open onClose={closePalette} />
      </Suspense>}
      {guest && loginOpen && <CloudLogin returnTo={location.pathname + location.search} onClose={() => setLoginOpen(false)} />}
      <CreditOptions/>
      <UnifiedSync/>
    </div>
  );
}
