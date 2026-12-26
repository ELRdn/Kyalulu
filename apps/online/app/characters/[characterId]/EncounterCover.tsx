'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import Icon from '../../../../web/src/components/ui/Icon';
import Sidebar, { NAV } from '../../../../web/src/layout/Sidebar';
import type { NavigationLink } from '../../../../web/src/components/ui/NavItem';
import ShareCharacter from '../../../../web/src/components/ui/ShareCharacter';
import { canGoBackInApp, replaceCharacterPage, revealCharacterArt } from '../../../../web/src/lib/browseReturn';

const English = createContext(false);
const PublicLink: NavigationLink = ({ to, ...props }) => <a href={to} {...props} />;
export function useEncounterEnglish() { return useContext(English); }

export function Encounter({ initialLanguage, children }: { initialLanguage: 'ja' | 'en'; children: ReactNode }) {
  const [en, setEnglish] = useState(initialLanguage === 'en');
  useEffect(() => {
    function refresh() {
      try {
        const prefs = JSON.parse(localStorage.getItem('kyalulu-app-preferences-v1') || '{}');
        setEnglish(prefs.language === 'ja' || prefs.language === 'en'
          ? prefs.language === 'en' : !navigator.language.startsWith('ja'));
      } catch { /* Retain the server language when preferences cannot be read. */ }
    }
    refresh();
    function search(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      location.assign('/discover#find');
    }
    window.addEventListener('keydown', search);
    window.addEventListener('storage', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      window.removeEventListener('keydown', search);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, []);
  return <English.Provider value={en}>
    <div className="k-shell k-shell--immersive online-encounter" lang={en ? 'en' : 'ja'}>
      <Sidebar link={PublicLink} language={en ? 'en' : 'ja'} selectedIndex={NAV.findIndex(item => item.to === '/discover')} />
      <div className="k-shell__column">
        <header className="k-shell__header">
          <a className="k-shell__search" href="/discover#find" aria-keyshortcuts="Control+K Meta+K">
            <Icon name="search" size={20} />
            <span className="k-shell__search-text">{en ? 'Search by mood, scene or #tag' : '気分・場面・#タグで探す'}</span>
          </a>
        </header>
        <main id="main" className="k-shell__main">{children}</main>
      </div>
    </div>
  </English.Provider>;
}

export function ProfileLink({ id }: { id: string }) {
  const en = useEncounterEnglish();
  return <a className="k-plot-profile-link" href={`/characters/${encodeURIComponent(id)}?view=profile#about`}
    onClick={event => {
      if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
      // The full profile is the same character. Back should still return to the chosen list.
      event.preventDefault();
      replaceCharacterPage(event.currentTarget.href);
    }}>
    {en ? 'Profile and bookmarks' : 'プロフィール・保存'}<Icon name="chevron" size={15} />
  </a>;
}

export default function EncounterCover({ name, children }: { name: string; children: ReactNode }) {
  const en = useEncounterEnglish();
  const [failed, setFailed] = useState(false);
  return <>
    <div className="k-plot-hero" ref={revealCharacterArt} onErrorCapture={() => setFailed(true)}>
      {failed || !children ? <span className="online-encounter__initial" aria-hidden="true">
        {Array.from(name.trim())[0]}
      </span> : children}
    </div>
    <header className="k-plot-bar">
      <a href="/discover" className="k-plot-bar__btn k-plot-bar__back" aria-label={en ? 'Back' : '戻る'}
        onClick={event => {
          if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
          if (canGoBackInApp()) {
            event.preventDefault();
            history.back();
          }
        }}><Icon name="back" size={22} /></a>
      <span className="k-plot-bar__space" />
      <ShareCharacter en={en} name={name} />
    </header>
  </>;
}
