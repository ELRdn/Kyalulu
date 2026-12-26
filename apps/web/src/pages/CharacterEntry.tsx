import { useMediaQuery } from '../lib/useMediaQuery';
import { RuntimeImage } from '../components/RuntimeMedia';
import CharacterArt from '../components/ui/CharacterArt';
import ShareCharacter from '../components/ui/ShareCharacter';
import { canGoBackInApp, revealCharacterArt } from '../lib/browseReturn';
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate, useParams, Link } from "react-router-dom";
import { type CharacterInfo, type SessionInfo, type WorldInfo } from "../lib/api";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import Icon from "../components/ui/Icon";
import Avatar from "../components/ui/Avatar";
import WorldCard from "../components/ui/WorldCard";
import Dialog from "../components/ui/Dialog";
import ScenePreview from "../components/ScenePreview";
import { moodsOf } from "../lib/moodTaxonomy";
import { startNewSession } from "../lib/session";
import { cleanPreview, displayProfileText } from "../lib/text";
import { useAdultContent } from "../lib/adult";
import { useSavedCharacters, toggleSaved } from "../lib/saved";
import { friendlyMessage } from "../lib/errors";
import { useDocumentTitle } from "../lib/title";
import "./pages.css";
import "./characterEntry.css";
import { useRuntimeAccess } from '../components/RuntimeGate';
import { fetchBrowseCatalog, isCloudGuest, PENDING_START } from '../lib/cloudGuest';
import CloudLogin from '../components/CloudLogin';
import { executionTarget, useLanguage } from '../lib/appContext';
import { cloudOwner } from '../lib/cloudMode';
import { characterSessionOptions, readCharacterDraft, readPendingStart as readPending, saveCharacterDraft, takeCharacterHandoff, type CharacterOpening } from '../lib/characterHandoff';

type Character = CharacterInfo & {
  nsfw?: boolean;
  species?: string;
  age?: string;
  personality?: string;
  speaking_style?: string;
  portrait_urls?: string[];
  supporting_characters?: { display_name: string; portrait_url: string }[];
};

// Survives the OAuth round trip so the same chat starts after login (docs/MOBILE_UX_SPEC.md §2).
const PENDING = PENDING_START;

/** 最初の一文をキャッチコピー、残りを紹介文として分ける */
function splitDescription(text: string): [string, string] {
  const t = text.trim();
  const m = t.match(/^(.+?[。！？!?])\s*([\s\S]*)$/);
  return m ? [m[1], m[2].trim()] : [t, ""];
}

export default function CharacterEntry({ opening, loadingPreview }: { opening?: CharacterOpening; loadingPreview?: ReactNode } = {}) {
  const language = useLanguage(), en = language === 'en';
  const access = useRuntimeAccess();
  const guest = isCloudGuest(access);
  const draftScope = access.cloud_mode && executionTarget() === 'cloud' ? (guest ? 'guest' : cloudOwner()) : undefined;
  const { characterId } = useParams<{ characterId: string }>();
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const transfer = new URLSearchParams(search).get('start');
  const [profileTransfer, showProfileFor] = useState<string | null>(null);
  const handoffOpening = transfer && transfer !== profileTransfer && draftScope && !guest && opening?.id === characterId
    ? opening : undefined;
  const [characters, setCharacters] = useState<Character[]>([]);
  const [worlds, setWorlds] = useState<WorldInfo[]>([]);
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ cause: unknown } | null>(null);
  const [loadError, setLoadError] = useState<{ cause: unknown } | null>(null);
  const [reload, setReload] = useState(0);
  const [starting, setStarting] = useState(false);
  const [greetingIndex, setGreetingIndex] = useState(0);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsTab, setDetailsTab] = useState<'about' | 'profile' | 'worlds'>('about');
  const [loginOpen, setLoginOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const composer = useRef<HTMLInputElement>(null);
  const [repliesOpen, setRepliesOpen] = useState(true);
  const phone = useMediaQuery('(max-width: 767px)');
  const [adult] = useAdultContent();
  const saved = useSavedCharacters();

  useEffect(() => {
    if (handoffOpening) return;
    let active = true;
    setLoading(true);
    setLoadError(null);
    fetchBrowseCatalog(guest, true)
      .then(([c, w, s]) => {
        if (!active) return;
        setCharacters(c);
        setWorlds(w);
        setSessions(s);
      })
      .catch((cause) => { if (active) setLoadError({ cause }); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload, guest, handoffOpening]);

  useEffect(() => {
    setGreetingIndex(0);
    setDetailsOpen(hash === '#about');
    setDetailsTab('about');
    setRepliesOpen(true);
  }, [characterId, hash]);

  useEffect(() => {
    let saved = '';
    if (characterId && draftScope) {
      try { saved = readCharacterDraft(characterId, draftScope); } catch { /* Draft storage is optional. */ }
    }
    setDraft(saved);
  }, [characterId, draftScope]);

  function editDraft(value: string) {
    setDraft(value);
    if (characterId && draftScope) {
      try { saveCharacterDraft(characterId, draftScope, value); } catch { /* Continue composing in memory. */ }
    }
  }

  const character = characters.find((c) => c.id === characterId);
  const startInFlight = useRef(false);

  const start = async (text = '', draftOwner?: string, selected: CharacterOpening | undefined = character) => {
    if (!selected || startInFlight.current) return false;
    if (guest) {
      try { sessionStorage.setItem(PENDING, JSON.stringify({ character: selected.id, text,
        ...(draftOwner === 'guest' && { publicDraft: true }) })); } catch { /* Login still works; the pick is lost. */ }
      setLoginOpen(true);
      return true;
    }
    startInFlight.current = true;
    setStarting(true);
    setError(null);
    try {
      const ownerAtStart = access.cloud_mode ? cloudOwner() : '';
      const sessionId = await startNewSession(characterSessionOptions(selected, selected === opening ? 0 : greetingIndex));
      if (ownerAtStart && ownerAtStart !== cloudOwner()) {
        startInFlight.current = false;
        setStarting(false);
        return false;
      }
      if (draftOwner) {
        try {
          if (readCharacterDraft(selected.id, draftOwner).trim() === text) saveCharacterDraft(selected.id, draftOwner, '');
        } catch { /* The session is already created. Keep the existing draft if storage is unavailable. */ }
      }
      navigate(`/chats/${encodeURIComponent(sessionId)}`, {
        state: text ? { send: text, ...(ownerAtStart && { sendOwner: ownerAtStart, nextChat: access.onlineRoutes?.has('chats') }) } : undefined,
      });
      return true;
    } catch (e) {
      startInFlight.current = false;
      setError({ cause: e });
      setStarting(false);
      return false;
    }
  };
  // Back from login: start the chat the guest asked for, once.
  useEffect(() => {
    const selected = handoffOpening ?? character;
    if (!selected || !access.cloud_mode || executionTarget() !== 'cloud' || startInFlight.current) return;
    if (transfer) {
      let text: string | null = null;
      const owner = guest ? 'guest' : cloudOwner();
      try {
        text = takeCharacterHandoff(transfer, selected.id, owner);
      } catch { /* A storage failure must never start a session. */ }
      if (text !== null) {
        setDraft(text);
        void start(text, owner, selected).then(started => {
          if (!started && handoffOpening) showProfileFor(transfer);
        });
      } else if (handoffOpening) showProfileFor(transfer);
      return;
    }
    const pending = readPending();
    if (guest || !character || pending?.character !== character.id) return;
    sessionStorage.removeItem(PENDING);
    setDraft(pending.text);
    void start(pending.text, pending.publicDraft ? 'guest' : undefined);
  }, [guest, character?.id, access.cloud_mode, transfer, handoffOpening, draftScope]); // eslint-disable-line react-hooks/exhaustive-deps
  useDocumentTitle(loading ? null : loadError ? (en ? 'Could not load character' : 'キャラクターを読み込めませんでした') : character?.display_name ?? (en ? 'Character not found' : 'キャラクターが見つかりません'));

  const recommendations = useMemo(() => {
    if (!character) return [];
    const mine = new Set(moodsOf(character.tags).map((m) => m.tag));
    return characters
      .filter((c) => c.id !== character.id && (adult || !c.nsfw))
      .map((c) => ({ c, score: moodsOf(c.tags).filter((m) => mine.has(m.tag)).length + (c.official ? 0.5 : 0) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((x) => x.c);
  }, [characters, character, adult]);

  if (loading || handoffOpening) {
    if (loadingPreview) return loadingPreview;
    return (
      <div className="k-plot" aria-busy="true">
        <div className="k-plot-hero k-skeleton-card" />
        <div className="k-plot-body">
          <div className="k-skeleton-line k-skeleton-line--lg" style={{ width: "60%" }} />
          <div className="k-skeleton-line" style={{ width: "85%" }} />
          <div className="k-skeleton-line" style={{ width: "40%" }} />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="k-page">
        <EmptyState
          mascot="cry"
          title={en ? 'Could not load character' : 'キャラクターを読み込めませんでした'}
          description={friendlyMessage(loadError.cause, language)}
          action={<Button variant="secondary" onClick={() => setReload((value) => value + 1)}>{en ? 'Retry' : '再読み込み'}</Button>}
        />
      </div>
    );
  }

  if (!character) {
    return (
      <div className="k-page k-notfound k-notfound--entry">
        <EmptyState
          mascot="cry"
          title={en ? 'Character not found' : 'この子とは、いまは話せないみたい…'}
          action={
            <Button onClick={() => navigate("/discover")}>
              {en ? 'Back to Explore' : '似たキャラを見る'}
            </Button>
          }
        />
      </div>
    );
  }

  if (character.nsfw && !adult) {
    return (
      <div className="k-page">
        <EmptyState
          mascot="shy"
          title={en ? 'Adult character' : '成人向けのキャラクターです'}
          description={en ? 'Sign in and complete the required adult verification before enabling adult content in Settings.' : 'ログインと必要な成人確認を済ませ、設定で成人向けコンテンツを有効にしてください。'}
          action={
            <div className="k-empty__actions">
              <Button variant="primary" onClick={() => navigate("/profile/settings#adult")}>
                <Icon name="lock" size={15} /> {en ? 'Open Settings' : '設定をひらく'}
              </Button>
              <Button variant="ghost" onClick={() => navigate("/discover")}>
                {en ? 'Back to Explore' : 'さがすに戻る'}
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  const name = character.display_name;
  const shortName = name.replace(/[（(].*$/, '').replace(/(執事|先輩|ちゃん|さん|くん)$/, '') || name;
  const portrait = character.portrait_url;
  const greetings = [character.intro ?? "", ...(character.alternate_greetings ?? [])].filter((g) => g.trim());
  const greeting = greetings[greetingIndex] ?? "";
  const moods = moodsOf(character.tags, language);
  const mySessions = sessions.filter((s) => s.count > 0 && s.character_id === character.id);
  const isSaved = saved.includes(character.id);
  const replies = character.opening_replies ?? [];
  const cast = character.supporting_characters ?? [];
  const facts = [
    [en ? 'Species' : '種族', character.species],
    [en ? 'Age' : '年齢', character.age],
  ].filter((f): f is [string, string] => !!f[1]?.trim());
  const personality = displayProfileText(character.personality, name, language);
  const speaking = displayProfileText(character.speaking_style, name, language);
  const creator = character.official ? (en ? 'Kyalulu Official' : 'Kyalulu公式') : en ? 'My library' : 'マイライブラリ';

  const resume = () => mySessions[0] && navigate(`/chats/${encodeURIComponent(mySessions[0].session_id)}`);
  const save = () => toggleSaved(character.id);
  const back = () => (canGoBackInApp() ? navigate(-1) : navigate("/discover"));

  return (
    <div className="k-plot">
      <div className="k-plot-hero" ref={revealCharacterArt} key={character.id}>
        <CharacterArt id={character.id} name={name} src={portrait} alt={name} eager
          sizes="(min-width: 1200px) 448px, (min-width: 960px) 36vw, (max-width: 640px) 100vw, 640px" />
      </div>

      <header className="k-plot-bar">
        <button type="button" className="k-plot-bar__btn k-plot-bar__back" onClick={back} aria-label={en ? 'Back' : '戻る'}><Icon name="back" size={22} /></button>
        <span className="k-plot-bar__space" />
        <button type="button" className={`k-plot-bar__btn ${isSaved ? "is-on" : ""}`} onClick={save} aria-pressed={isSaved} aria-label={isSaved ? (en ? 'Unsave' : '保存を解除') : guest ? (en ? 'Save in this browser' : 'このブラウザに保存する') : (en ? 'Save' : '保存する')}>
          <Icon name="bookmark" size={20} />
        </button>
        <ShareCharacter name={name} en={en} />
      </header>

      <div className="k-plot-body">
        <section className="k-plot-head">
          <h1 className="k-plot-title">{name}</h1>
          <p className="k-plot-tagline">{character.hook || splitDescription(character.description ?? "")[0]}</p>
          <div className="k-plot-hashtags">
            {moods.slice(0, phone ? 3 : 4).map((m) => <Link key={m.tag} to={`/discover?mood=${encodeURIComponent(m.tag)}`}>#{m.label}</Link>)}
            <button type="button" className="k-plot-profile-link" onClick={() => setDetailsOpen(true)}>{en ? 'View profile' : 'プロフィールを見る'} <Icon name="chevron" size={14} /></button>
          </div>
        </section>

        {mySessions[0] && (
          <button type="button" className="k-plot-notice" onClick={resume}>
            <Icon name="chat" size={16} />
            <span>{en ? <>You have a conversation with <strong>{name}</strong>. <em>Resume</em></> : <><strong>{name}</strong>との会話のつづきがあります。<em>つづきから</em></>}</span>
            <Icon name="chevron" size={15} />
          </button>
        )}

        {greetings.length > 1 && (
          <div className="k-plot-tabs" role="tablist" aria-label={en ? 'Choose an opening scene' : 'はじまりのシーンを選ぶ'}>
            {greetings.map((g, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === greetingIndex} className={i === greetingIndex ? "is-active" : ""} onClick={() => setGreetingIndex(i)} title={cleanPreview(g, 80)}>
                {en ? `Scene ${i + 1}` : `シーン${i + 1}`}
              </button>
            ))}
          </div>
        )}
        {greeting && <ScenePreview key={greetingIndex} name={name} seed={character.id} portrait={portrait} content={greeting} />}

        {error && (
          <p role="alert" className="k-inline-error">
            {en ? 'Could not start the conversation. ' : '会話をはじめられませんでした。'}{friendlyMessage(error.cause, language)}
          </p>
        )}

        <div className="k-plot-cta">
          {replies.length > 0 && repliesOpen && !draft && (
            <div id="k-plot-replies" className="k-plot-replies" role="group" aria-labelledby="k-plot-replies-title">
              <div className="k-plot-replies__head">
                <span id="k-plot-replies-title">{en ? 'Pick a first line' : '最初の一言を選ぶ'}</span>
                <button type="button" className="k-plot-replies__close" onClick={() => setRepliesOpen(false)} aria-label={en ? 'Hide suggestions' : '候補を閉じる'}><Icon name="close" size={18} /></button>
              </div>
              <div className="k-plot-replies__choices">
                {replies.map((reply) => <button key={reply} type="button" className="k-starter" onClick={() => {
                  if (guest || !access.cloud_mode) return start(reply);
                  // In a signed-in Cloud session, only an explicit submit may spend credits.
                  editDraft(reply);
                  composer.current?.focus();
                }} disabled={starting}>
                  <span>{reply}</span><Icon name="arrowUp" size={16} />
                </button>)}
              </div>
            </div>
          )}
          <form className="k-plot-composer" onSubmit={(e) => { e.preventDefault(); void start(draft.trim(), draftScope); }}>
            {replies.length > 0 && !repliesOpen && !draft && <button type="button" className="k-plot-replies__open"
              onClick={() => setRepliesOpen(true)} aria-label={en ? 'Show suggestions' : '候補を表示'}><Icon name="chat" size={21} /></button>}
            <input ref={composer} value={draft} onChange={(e) => editDraft(e.target.value)} placeholder={phone ? (en ? 'Message' : 'メッセージ') : en ? `Say something to ${shortName}` : `${shortName}に話しかける`} aria-label={en ? 'First message' : '最初のメッセージ'} disabled={starting} />
            <button type="submit" className="k-plot-cta__main" disabled={starting} aria-label={starting ? (en ? 'Preparing…' : '準備中…') : (en ? 'Start conversation' : '会話をはじめる')}><Icon name="arrowUp" size={20} strokeWidth={2.2} /></button>
          </form>
        </div>
      </div>

      <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} label={en ? `About ${name}` : `${name}の詳細`}
        dismissLabel={en ? 'Close' : '閉じる'} sheet width={560}>
        <div className="k-plot-details">
          <div className="k-plot-details__tabs" role="tablist" aria-label={en ? 'Character details' : 'キャラ詳細'}>
            {(['about', 'profile', 'worlds'] as const).map((tab) => (
              <button key={tab} type="button" role="tab" id={`detail-${tab}`} aria-selected={detailsTab === tab}
                tabIndex={detailsTab === tab ? 0 : -1} aria-controls="detail-content"
                className={detailsTab === tab ? 'is-active' : ''} onClick={() => setDetailsTab(tab)}
                onKeyDown={event => {
                  const tabs = Array.from(event.currentTarget.parentElement!.querySelectorAll('button'));
                  const index = tabs.indexOf(event.currentTarget);
                  const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 }[event.key];
                  if (next === undefined) return;
                  event.preventDefault();
                  const target = tabs[(next + tabs.length) % tabs.length];
                  target.focus();
                  target.click();
                }}>
                {tab === 'about' ? (en ? 'About' : '紹介') : tab === 'profile' ? (en ? 'Profile' : 'プロフィール') : (en ? 'Worlds' : 'ワールド')}
              </button>
            ))}
          </div>
          <div key={detailsTab} className="k-plot-details__content" id="detail-content" role="tabpanel"
            aria-labelledby={`detail-${detailsTab}`} tabIndex={0}>
          {detailsTab === 'about' && <>
            {character.description && <p className="k-plot-text">{character.description}</p>}
            {moods.length > 0 && <div className="k-chip-row">{moods.map((m) => <Link key={m.tag} className="k-chip" to={`/discover?mood=${encodeURIComponent(m.tag)}`}>#{m.label}</Link>)}</div>}
            <div className="k-plot-creator">
              <Avatar name={creator} size="md" mascot={character.official} src={character.official ? undefined : null} seed={creator} />
              <div className="k-plot-creator__who">
                <span className="k-plot-creator__name">{creator}</span>
                <span className="k-plot-creator__sub">{character.official ? (en ? 'Official character' : '公式キャラ') : en ? 'A character you imported' : 'あなたが取り込んだキャラクター'}</span>
              </div>
              {character.library_revision && <Link to={`/create?edit=${character.id}`} className="k-plot-creator__edit"><Icon name="edit" size={14} /> {en ? 'Edit' : '編集'}</Link>}
              {!character.library_revision && <button className="k-plot-details__save" type="button" aria-pressed={isSaved} onClick={save}
                aria-label={isSaved ? (en ? 'Unsave' : '保存を解除') : guest ? (en ? 'Save in this browser' : 'このブラウザに保存する') : (en ? 'Save' : '保存する')}>
                <Icon name="bookmark" size={17} />{isSaved ? (en ? 'Saved' : '保存済み') : (en ? 'Save' : '保存')}
              </button>}
            </div>
            {recommendations.length > 0 && <section className="k-plot-section">
              <h2 className="k-plot-section__title">{en ? `If you like ${shortName}` : `${shortName}が気に入ったなら`}</h2>
              <div className="k-plot-recs">
                {recommendations.map((c) => (
                  <Link key={c.id} to={`/characters/${encodeURIComponent(c.id)}`} className="k-plot-rec" onClick={() => setDetailsOpen(false)}>
                    <span className="k-plot-rec__art"><CharacterArt id={c.id} name={c.display_name} src={c.portrait_url} sizes="132px" /></span>
                    <span className="k-plot-rec__name">{c.display_name}</span>
                  </Link>
                ))}
              </div>
            </section>}
          </>}
          {detailsTab === 'profile' && <>
            {facts.length > 0 && <dl className="k-plot-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
            {cast.length > 0 && <section className="k-plot-section k-plot-cast">
              <h3 className="k-plot-section__title">{en ? 'Supporting characters' : '登場人物'}</h3>
              <div className="k-plot-recs">
                {cast.map((member) => <figure className="k-plot-rec" key={member.portrait_url}>
                  <div className="k-plot-rec__art"><RuntimeImage src={member.portrait_url} alt="" loading="lazy" sizes="152px" /></div>
                  <figcaption className="k-plot-rec__name">{member.display_name}</figcaption>
                </figure>)}
              </div>
            </section>}
            {personality && <><h3 className="k-plot-section__title">{en ? 'Personality' : '性格'}</h3><p className="k-plot-text">{personality}</p></>}
            {speaking && <><h3 className="k-plot-section__title">{en ? 'Speaking style' : '話し方'}</h3><p className="k-plot-text">{speaking}</p></>}
            {!facts.length && !cast.length && !personality && !speaking && <p className="k-plot-text">{en ? 'No profile yet.' : 'プロフィールはまだありません。'}</p>}
          </>}
          {detailsTab === 'worlds' && (worlds.length ? <div className="k-world-list">{worlds.map((w) => (
            <Link key={w.id} to={`/discover?world=${encodeURIComponent(w.id)}#worlds`} onClick={() => setDetailsOpen(false)}>
              <WorldCard id={w.id} displayName={w.display_name} description={w.description} />
            </Link>
          ))}</div>
            : <p className="k-plot-text">{en ? 'No worlds yet.' : 'ワールドはまだありません。'}</p>)}
          </div>
        </div>
      </Dialog>

      {loginOpen && <CloudLogin returnTo={`/characters/${encodeURIComponent(character.id)}`} characterName={shortName} firstLine={readPending()?.text || undefined} onClose={() => { sessionStorage.removeItem(PENDING); setLoginOpen(false); }} />}
    </div>
  );
}
