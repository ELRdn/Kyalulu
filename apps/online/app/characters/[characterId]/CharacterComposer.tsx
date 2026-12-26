'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Icon from '../../../../web/src/components/ui/Icon';
import { replaceCharacterPage } from '../../../../web/src/lib/browseReturn';
import { characterSessionOptions, prepareCharacterHandoff, readCharacterDraft, readPendingStart, saveCharacterDraft, type CharacterOpening } from '../../../../web/src/lib/characterHandoff';
import { stageChatFirstSend } from '../../../../web/src/lib/chatFirstSend';
import { cloudConnectionScope } from '../../../../web/src/lib/cloudMode';
import { selectedExecutionTarget } from '../../../../web/src/lib/executionPreference';
import type { SessionSettings } from '../../../../web/src/lib/api';
import { prepareSessionSettings, saveSessionOpening, newSessionId, readDefaultPersona, type SessionRequest } from '../../../../web/src/lib/sessionSetup';
import { preloadChatRoute } from '../../_runtime/chatRouteModules';
import { beginOpening, OPENING_CREDIT_LIMIT } from '../../_runtime/cloudOpening';
import { useEncounterEnglish } from './EncounterCover';

type StartAttempt = { owner: string; session: string; prepared: boolean; atomicOpening: boolean;
  settings?: SessionSettings; historyRevision?: string; nextOpening?: boolean };
const OPENING_DELIVERY = 'X-Kyalulu-Next-Opening';

async function currentAccess() {
  if (selectedExecutionTarget('cloud') !== 'cloud') return null;
  const response = await fetch('/api/mobile/status', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if (!response.ok) return null;
  const status = await response.json();
  if (selectedExecutionTarget('cloud') !== 'cloud' || status.cloud_mode !== true) return null;
  const owner = status.authenticated === false ? 'guest'
    : status.authenticated === true && typeof status.owner_scope === 'string' && status.owner_scope
    ? String(status.owner_scope) : null;
  return owner ? { owner, nextBrowse: response.headers.get('X-Kyalulu-Next-Browse') === '1',
    nextChats: response.headers.get('X-Kyalulu-Next-Chats') === '1',
    openingDelivery: response.headers.get(OPENING_DELIVERY) === '1',
    atomicOpening: status.atomic_chat_opening === true, oneShot: status.one_shot_chat === true } : null;
}

function standardModel(owner: string) {
  try {
    const scope = encodeURIComponent(cloudConnectionScope(location.origin, owner));
    const explicit = localStorage.getItem('kyalulu-explicit-model:' + scope);
    return !explicit || explicit === 'cloud-standard';
  } catch { return false; }
}

export default function CharacterComposer({ character, opening, replies = [], runtimeScripts }: {
  character: string; opening?: CharacterOpening; replies?: string[]; runtimeScripts: string[];
}) {
  const router = useRouter();
  const [access, setAccess] = useState<Awaited<ReturnType<typeof currentAccess>>>(null);
  const [accessUnavailable, setAccessUnavailable] = useState(false);
  const owner = access?.owner ?? null;
  const [draft, setDraft] = useState('');
  const [showReplies, setShowReplies] = useState(true);
  const input = useRef<HTMLInputElement>(null);
  const en = useEncounterEnglish();
  const [phase, setPhase] = useState<'preparing' | 'opening' | null>(null);
  const busy = phase !== null;
  const [error, setError] = useState<'draft' | 'start' | null>(null);
  const revision = useRef(0);
  const submitting = useRef(false);
  const attempt = useRef<StartAttempt | null>(null);
  const fullProfile = '/characters/' + encodeURIComponent(character) + '?view=profile';

  useEffect(() => {
    async function refresh() {
      const epoch = ++revision.current;
      submitting.current = false;
      setPhase(null);
      setAccess(null);
      setAccessUnavailable(false);
      setDraft('');
      try {
        if (selectedExecutionTarget('cloud') !== 'cloud') {
          replaceCharacterPage(fullProfile);
          return;
        }
        const next = await currentAccess();
        if (epoch !== revision.current) return;
        if (!next) { setAccessUnavailable(true); return; }
        if (next.owner !== 'guest' && readPendingStart()?.character === character) {
          replaceCharacterPage(fullProfile);
          return;
        }
        setDraft(readCharacterDraft(character, next.owner));
        setAccess(next);
      } catch {
        if (epoch === revision.current) setAccessUnavailable(true);
      }
    }
    const onVisibility = () => { if (!document.hidden) void refresh(); };
    void refresh();
    window.addEventListener('pageshow', refresh);
    window.addEventListener('storage', refresh);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      ++revision.current;
      window.removeEventListener('pageshow', refresh);
      window.removeEventListener('storage', refresh);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [character, fullProfile]);

  const canPrepare = !!access?.nextBrowse && access.nextChats && owner !== 'guest' && opening?.id === character;
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!canPrepare || !runtimeScripts.length || document.hidden || connection?.saveData
        || selectedExecutionTarget('cloud') !== 'cloud') return;
    const controller = new AbortController();
    for (const script of runtimeScripts) {
      // Warm immutable bytes while the composer is available, including during
      // the opening write. The destination still loads the code after the write.
      void fetch(script, { cache: 'force-cache', mode: 'same-origin', redirect: 'error',
        priority: 'low', signal: controller.signal }).then(res => res.ok ? res.arrayBuffer() : undefined).catch(() => {});
    }
    return () => controller.abort();
  }, [canPrepare, runtimeScripts]);

  const oneShotAvailable = canPrepare && access.oneShot && access.openingDelivery && !!opening?.intro?.trim() &&
    !readDefaultPersona(owner!) && standardModel(owner!);

  function editDraft(value: string) {
    if (!owner || busy) return;
    setDraft(value);
    try { saveCharacterDraft(character, owner, value); } catch { setError('draft'); }
  }

  async function start(firstLine = draft) {
    if (!access || !owner || submitting.current) return;
    submitting.current = true;
    const epoch = revision.current;
    setPhase('preparing');
    setError(null);
    const current = () => revision.current === epoch && selectedExecutionTarget('cloud') === 'cloud';
    const text = firstLine.trim();
    const openingOptions = opening?.id === character ? characterSessionOptions(opening) : null;
    // The atomic write authenticates the exact owner. The proxy reports current
    // route delivery on its response, so supported starts can skip a separate GET.
    const verifyOnOpening = owner !== 'guest' && access.atomicOpening && access.openingDelivery &&
      access.nextBrowse && access.nextChats && !!openingOptions?.intro.trim() && !!text;
    let accessLost = false;
    try {
      // Unlike the split path, a direct start creates a local recovery record before
      // navigation. Check the current account first so an expired login stays here.
      const direct = oneShotAvailable && !!text;
      const confirmed = verifyOnOpening && !direct ? access : await currentAccess();
      if (revision.current !== epoch) return;
      if (confirmed?.owner !== owner || !current() ||
          (direct && !(confirmed.oneShot && confirmed.openingDelivery && confirmed.nextBrowse && confirmed.nextChats))) {
        setAccess(null);
        setAccessUnavailable(true);
        setDraft('');
        setPhase(null);
        submitting.current = false;
        return;
      }
      if (direct) {
        const session = newSessionId();
        beginOpening({ owner, sessionId: session, characterId: character }, text);
        try { saveCharacterDraft(character, owner, ''); } catch { /* The sent draft is already durable. */ }
        setPhase('opening');
        preloadChatRoute();
        router.push('/chats/' + encodeURIComponent(session));
        return;
      }
      if (owner !== 'guest' && confirmed.nextBrowse && confirmed.nextChats && openingOptions && text) {
        // A timeout can follow a committed write. Keep the same session ID when retrying.
        const pending: StartAttempt = attempt.current?.owner === owner ? attempt.current :
          { owner, session: newSessionId(), prepared: false, atomicOpening: confirmed.atomicOpening };
        attempt.current = pending;
        const request: SessionRequest = async (path, init) => {
          if (!current()) throw Error('Conversation start changed');
          const headers = new Headers(init?.headers);
          headers.set('X-Kyalulu-Owner', owner);
          const response = await fetch(path, { ...init, headers, credentials: 'same-origin',
            cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10000) });
          if (!current()) throw Error('Conversation start changed');
          if (path === '/api/chat/settings/opening') {
            pending.nextOpening = response.headers.get(OPENING_DELIVERY) === '1';
            accessLost = response.status === 401 || (response.status === 403 &&
              (await response.clone().json().catch(() => null))?.code === 'sync_account_changed');
          }
          return response;
        };
        if (!pending.prepared) {
          pending.atomicOpening &&= confirmed.atomicOpening;
          if (!pending.settings) {
            const settings = await prepareSessionSettings(request, owner, pending.session, openingOptions);
            if (!settings) throw Error('Conversation opening is missing');
            pending.settings = settings;
          }
          pending.historyRevision = await saveSessionOpening(request, pending.settings, pending.atomicOpening);
          pending.prepared = true;
        }
        if (!current()) return;
        if (!stageChatFirstSend(cloudConnectionScope(location.origin, owner), pending.session, text, pending.historyRevision)) {
          throw Error('Draft could not be handed off');
        }
        try {
          if (readCharacterDraft(character, owner).trim() === text) saveCharacterDraft(character, owner, '');
        } catch { /* The conversation draft is already durable. */ }
        const chat = '/chats/' + encodeURIComponent(pending.session);
        setPhase('opening');
        if (verifyOnOpening && !pending.nextOpening) {
          // A rollout change can follow a committed write. Reopen the same
          // session by document navigation and leave its durable draft for review.
          location.assign(chat);
        } else {
          preloadChatRoute();
          router.push(chat);
        }
        return;
      }
      const handoff = prepareCharacterHandoff(character, owner, text);
      setPhase('opening');
      // The full browse group delivers the handoff URL through this same Next route.
      // The character-only switch delivers that URL to the predecessor for sign-in.
      // From a list, Back should return to its results. A direct visitor can
      // still back out of sign-in to the public character and its draft.
      if (owner === 'guest' && history.state?.fromKyaluluList) replaceCharacterPage(handoff);
      else if (owner !== 'guest' && confirmed.nextBrowse) router.push(handoff);
      else location.assign(handoff);
    } catch {
      if (revision.current !== epoch) return;
      if (accessLost) {
        setAccess(null);
        setAccessUnavailable(true);
        setDraft('');
      } else setError('start');
      submitting.current = false;
      setPhase(null);
    }
  }

  if (accessUnavailable) return <section className="k-plot-cta online-encounter__retry" lang={en ? 'en' : 'ja'}>
    <p role="alert">{en ? 'Check your connection and sign-in before starting.' : '接続先とログイン状態を確認してから、もう一度お試しください。'}</p>
    <button type="button" onClick={() => location.reload()}>{en ? 'Reload' : '再読み込み'}</button>
  </section>;
  return <section className="k-plot-cta" lang={en ? 'en' : 'ja'}>
    {replies.length > 0 && showReplies && !draft && <div className="k-plot-replies" role="group" aria-labelledby="opening-label">
      <div className="k-plot-replies__head">
        <span id="opening-label">{en ? 'Pick a first line' : '最初の一言を選ぶ'}</span>
        <button type="button" className="k-plot-replies__close" aria-label={en ? 'Hide suggestions' : '候補を閉じる'}
          onClick={() => setShowReplies(false)}><Icon name="close" size={18} /></button>
      </div>
      <div className="k-plot-replies__choices">
        {replies.map((reply, index) => <button key={index} type="button" className="k-starter" disabled={!owner || busy}
          onClick={() => {
            // A signed-in pick fills the composer. Only an explicit submit can spend credits.
            if (owner === 'guest') void start(reply);
            else { editDraft(reply); input.current?.focus(); }
          }}><span>{reply}</span><Icon name="arrowUp" size={16} /></button>)}
      </div>
    </div>}
    <form className="k-plot-composer" aria-busy={busy} onSubmit={event => { event.preventDefault(); void start(); }}>
      {replies.length > 0 && !showReplies && !draft && <button type="button" className="k-plot-replies__open"
        onClick={() => setShowReplies(true)} aria-label={en ? 'Show suggestions' : '候補を表示'}><Icon name="chat" size={21} /></button>}
      <input ref={input} aria-label={en ? 'First message' : '最初のメッセージ'} value={draft} disabled={!owner || busy}
        placeholder={en ? 'Message' : 'メッセージ'} onChange={event => editDraft(event.target.value)} />
      <button type="submit" className="k-plot-cta__main" disabled={!owner || busy} aria-label={en ? 'Start conversation' : '会話をはじめる'}>
        <Icon name="arrowUp" size={20} strokeWidth={2.2} />
      </button>
    </form>
    {oneShotAvailable && <p>{en ? `Up to ${OPENING_CREDIT_LIMIT} credits for a saved reply.`
      : `返信が保存された場合、最大${OPENING_CREDIT_LIMIT}クレジットを消費します。`}</p>}
    <div role="status">{phase === 'preparing' ? (en ? 'Preparing conversation…' : '会話を準備中…')
      : phase === 'opening' ? (en ? 'Opening conversation…' : '会話を開いています…') : null}</div>
    {error === 'draft' && <p role="alert">{en ? 'Your browser could not save this draft.' : 'ブラウザに下書きを保存できませんでした。'}</p>}
    {error === 'start' && <p role="alert">{en ? 'Could not start the conversation. Try again.' : '会話を開始できませんでした。もう一度お試しください。'}</p>}
  </section>;
}
