import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchCharacters, type CharacterInfo } from '../lib/api';
import Icon from '../components/ui/Icon';
import CharacterArt from '../components/ui/CharacterArt';
import CharacterCard from '../components/ui/CharacterCard';
import Button from '../components/ui/Button';
import { useAdultContent } from '../lib/adult';
import { useDocumentTitle } from '../lib/title';
import { friendlyMessage } from '../lib/errors';
import { useRuntimeAccess } from '../components/RuntimeGate';
import { isCloudGuest } from '../lib/cloudGuest';
import { labels, useLanguage, usePreferences } from '../lib/appContext';
import { recommend } from '../lib/recommendations';
import { useSavedCharacters } from '../lib/saved';
import { readBrowseReturn, useBrowseReturn } from '../lib/browseReturn';
import './pages.css';
import './home.css';

function Spotlight({ picks, initial, onChange }: {
  picks: CharacterInfo[]; initial: number; onChange: (id: string) => void;
}) {
  const en = useLanguage() === 'en';
  const strip = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(initial);
  const startIndex = useRef(initial);
  const requested = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = strip.current;
    if (el) el.scrollTo({ left: startIndex.current * el.clientWidth, behavior: 'instant' });
  }, []);
  const count = picks.length;
  const move = (direction: -1 | 1) => {
    const el = strip.current;
    if (!el) return;
    // A second key press or tap can arrive before the first slide crosses its midpoint.
    const from = requested.current ?? current;
    const next = (from + direction + count) % count;
    requested.current = next;
    el.scrollTo({ left: next * el.clientWidth, behavior: Math.abs(from - next) > 1 ? 'instant' : 'auto' });
  };

  return <section className="k-home-today" aria-label={en ? "Today's picks" : '今日のおすすめ'}
    aria-roledescription={en ? 'carousel' : 'カルーセル'}
    onKeyDown={event => {
      if (event.altKey || event.ctrlKey || event.metaKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    }}>
    <div className="k-home-hero" ref={strip}
      onPointerDown={() => { requested.current = null; }}
      onWheel={() => { requested.current = null; }}
      onScroll={event => {
        const el = event.currentTarget;
        if (!el.clientWidth) return;
        const index = Math.max(0, Math.min(count - 1, Math.round(el.scrollLeft / el.clientWidth)));
        if (requested.current !== null && index !== requested.current) return;
        requested.current = null;
        if (index === current) return;
        setCurrent(index);
        onChange(picks[index].id);
        if (el.contains(document.activeElement)) {
          el.querySelectorAll('a')[index]?.focus({ preventScroll: true });
        }
      }}>
      {picks.map((c, i) => (
        <Link key={c.id} to={`/characters/${encodeURIComponent(c.id)}`} className="k-home-hero__cta"
          tabIndex={i === current ? 0 : -1} aria-hidden={i !== current}>
          <div className="k-home-hero__art">
            <CharacterArt id={c.id} name={c.display_name} src={c.portrait_url} eager={i === initial}
              sizes="(max-width: 767px) calc(100vw - 32px), (max-width: 1199px) 55vw, 730px" />
          </div>
          <div className="k-home-hero__info">
            <h2 className="k-home-hero__name">{c.display_name}</h2>
            <p className="k-home-hero__hook">{c.hook || c.description}</p>
            <span className="k-home-hero__action"><Icon name="chat" size={19} />{en ? 'Start chatting' : '話してみる'}</span>
          </div>
        </Link>
      ))}
    </div>
    {count > 1 && <div className="k-home-pager">
      <button type="button" onClick={() => move(-1)} aria-label={en ? 'Previous character' : '前のキャラ'}>
        <Icon name="back" size={19} />
      </button>
      <span aria-live="polite" aria-atomic="true">
        <span className="k-visually-hidden">{picks[current].display_name} </span>
        {current + 1}<span className="k-home-pager__total"> / {count}</span>
      </span>
      <button type="button" onClick={() => move(1)} aria-label={en ? 'Next character' : '次のキャラ'}>
        <Icon name="chevron" size={19} />
      </button>
    </div>}
  </section>;
}

export default function Home() {
  const guest = isCloudGuest(useRuntimeAccess());
  const language = useLanguage(), t = labels[language], en = language === 'en';
  const [characters, setCharacters] = useState<CharacterInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ cause: unknown } | null>(null);
  const [retry, setRetry] = useState(0);
  const [showSaved, setShowSaved] = useState(() => readBrowseReturn()?.saved ?? false);
  const [selected, setSelected] = useState(() => readBrowseReturn()?.selected);
  const remember = useBrowseReturn(!loading && !error, { saved: showSaved, selected });
  const prefs = usePreferences(), [adult] = useAdultContent();
  useDocumentTitle(null);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchCharacters(adult).then(items => { if (active) setCharacters(items); })
      .catch(cause => { if (active) setError({ cause }); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [adult, guest, retry]);

  const favorites = useSavedCharacters();
  const ranked = recommend(characters, { ...prefs, favorites }, adult);
  const featured = ranked.slice(0, 10);
  const today = featured.length ? featured[Math.floor(Date.now() / 864e5) % featured.length] : undefined;
  const others = featured.filter(c => c !== today);
  const picks = today ? [today, ...others.slice(0, 3)] : [];
  const index = Math.max(0, picks.findIndex(c => c.id === selected));
  const saved = ranked.filter(c => favorites.includes(c.id));
  // Exchange only the selected slot with today's pick so the other cards stay put.
  const visible = showSaved ? saved : others.map(c => today && c === picks[index] ? today : c);

  return <div className="k-page k-page--home" onClickCapture={remember}>
    <h1 className="k-visually-hidden">{t.home}</h1>
    {error ? <p role="alert">{friendlyMessage(error.cause, language)} <Button variant="secondary"
      onClick={() => setRetry(v => v + 1)}>{en ? 'Retry' : '再読み込み'}</Button></p>
      : loading ? <div className="k-home-today k-skeleton-card" aria-busy="true" />
      : !!picks.length && <Spotlight key={JSON.stringify(picks.map(c => c.id))} picks={picks} initial={index} onChange={setSelected} />}
    <section className="k-section k-home-feed" aria-labelledby="home-recommendations">
      <div className="k-section__head">
        <h2 id="home-recommendations" className="k-section__title">
          {showSaved ? (en ? 'Saved characters' : '保存したキャラ')
            : !loading && !others.length ? (en ? 'Explore' : 'さがす') : t.recommended}
        </h2>
        <button className="k-home-saved" type="button" aria-pressed={showSaved} onClick={() => setShowSaved(v => !v)}>
          <Icon name={showSaved ? 'back' : 'bookmark'} size={18} />
          {showSaved ? (en ? 'For you' : 'おすすめ') : en ? 'Saved' : '保存済み'}
        </button>
      </div>
      {loading ? <div className="k-grid k-grid--characters" aria-busy="true">
        {[0, 1, 2, 3].map(i => <div className="k-skeleton-card" key={i} />)}
      </div> : !error && <>
        {showSaved && saved.length === 0 && <div className="k-home-empty">
          <p role="status">{en ? 'Bookmark a character from their profile to find them here.' : 'キャラのプロフィールでしおりを押すと、ここに保存できます。'}</p>
          <Link to="/discover">{en ? 'Find a character' : 'キャラをさがす'} <Icon name="arrow" size={18} /></Link>
        </div>}
        {(!showSaved || saved.length > 0) && <div className="k-grid k-grid--characters">
          {visible.map(c => <CharacterCard key={c.id} id={c.id} displayName={c.display_name}
            hook={c.hook || c.description} saved={favorites.includes(c.id)} portraitUrl={c.portrait_url} />)}
          {!showSaved && <Link to="/discover" className="k-home-more">
            <img src={`${import.meta.env.BASE_URL}mascot/v2/pose-float.webp`} alt="" width={144} height={144} />
            <span>{en ? 'Explore all' : 'みんなを見る'}<Icon name="arrow" size={18} /></span>
          </Link>}
        </div>}
      </>}
    </section>
  </div>;
}
