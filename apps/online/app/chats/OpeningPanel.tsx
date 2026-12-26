'use client';

import { useEffect, useState } from 'react';
import {
  changeOpeningDraft, hasOpening, hideOpening, openingSnapshot, retryOpening, suspendOpening, stopOpening, verifyOpening,
} from '../_runtime/cloudOpening';

export function useOpeningOwner(sessionId: string) {
  const [checked, setChecked] = useState<string | null>(null);
  useEffect(() => {
    if (!hasOpening(sessionId)) return;
    let mounted = true;
    const recheck = () => { void verifyOpening(sessionId).finally(() => { if (mounted) setChecked(sessionId); }); };
    const authLost = () => hideOpening(sessionId);
    const visible = () => {
      if (document.hidden) suspendOpening(sessionId);
      else recheck();
    };
    recheck();
    window.addEventListener('focus', recheck);
    window.addEventListener('pageshow', recheck);
    window.addEventListener('storage', recheck);
    window.addEventListener('kyalulu-auth-required', authLost);
    document.addEventListener('visibilitychange', visible);
    return () => {
      mounted = false;
      window.removeEventListener('focus', recheck);
      window.removeEventListener('pageshow', recheck);
      window.removeEventListener('storage', recheck);
      window.removeEventListener('kyalulu-auth-required', authLost);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [sessionId]);
  return checked === sessionId;
}

export function OpeningPanel({ sessionId, english }: { sessionId: string; english: boolean }) {
  const [saveFailed, setSaveFailed] = useState(false);
  const opening = openingSnapshot();
  if (!opening?.verified || opening.sessionId !== sessionId) {
    return <div className="online-character" role="status">{english ? 'Opening chat…' : 'チャットを開いています…'}</div>;
  }
  return <section className="online-character" lang={english ? 'en' : 'ja'}>
    <div className="k-chat-messages">
      {(opening.admitted || opening.phase === 'failed') && <p data-opening-user>{opening.text}</p>}
      {!!opening.reply && <p data-opening-reply data-opening-complete={opening.phase === 'complete' || undefined}>{opening.reply}</p>}
    </div>
    {opening.phase === 'failed' ? <>
      <p role="alert">{opening.problem === 'credits'
        ? (english ? 'You need more credits for this reply. Your message is saved for retry.' : 'クレジットが足りません。補充すると、このメッセージを再試行できます。')
        : opening.problem === 'busy'
          ? (english ? 'Cloud is busy right now. Wait a moment, then retry.' : '混み合っています。少し待ってから再試行してください。')
          : (english ? 'The reply stopped. Your message is saved for retry.' : '返信が中断しました。メッセージは再試行できます。')}</p>
      {opening.problem === 'credits' && <a href="/profile/credits">{english ? 'See credits' : 'クレジットを見る'}</a>}
      <button type="button" onClick={() => void retryOpening(opening)}>{english ? 'Check and retry' : '確認して再試行'}</button>
    </> : opening.phase === 'complete' ? null : <>
      <p role="status">{english ? 'Waiting for the reply…' : '返信を待っています…'}</p>
      {opening.admitted && <button type="button" onClick={() => void stopOpening(opening)}>{english ? 'Stop' : '停止'}</button>}
    </>}
    <div className="k-composer">
      <textarea
        aria-label={english ? 'Next message' : '次のメッセージ'}
        value={opening.draft}
        onChange={event => {
          try {
            changeOpeningDraft(opening, event.currentTarget.value);
            setSaveFailed(false);
          } catch { setSaveFailed(true); }
        }}
      />
      <button type="button" disabled>{english ? 'Send' : '送信'}</button>
      {saveFailed && <p role="alert">{english ? 'The draft could not be saved.' : '下書きを保存できませんでした。'}</p>}
    </div>
  </section>;
}
