import { ChatRecovery } from '../../../web/src/lib/chatRecovery';
import { cloudConnectionScope } from '../../../web/src/lib/cloudMode';
import { selectedExecutionTarget } from '../../../web/src/lib/executionPreference';
import { SSEDecoder } from '../../../web/src/lib/sse';

export const OPENING_CREDIT_LIMIT = 500;
type Intent = { sessionId: string; owner: string; characterId: string };
type Opening = Intent & {
  generationId: string;
  text: string;
  draft: string;
  reply: string;
  phase: 'pending' | 'streaming' | 'failed' | 'complete' | 'hidden';
  verified: boolean;
  admitted: boolean;
  // Rejections before admission that a plain retry cannot resolve by itself.
  problem?: 'credits' | 'busy';
};

let current: Opening | null = null;
let request: AbortController | undefined;
let ownershipCheck: AbortController | undefined;
const listeners = new Set<() => void>();

export function subscribeOpening(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const openingSnapshot = () => current;
const pointer = (sessionId: string) => 'kyalulu-opening:' + sessionId;
const recovery = (intent: Intent) => new ChatRecovery(
  localStorage, cloudConnectionScope(location.origin, intent.owner), intent.sessionId,
);

function publish(opening: Opening) {
  current = opening;
  listeners.forEach(listener => listener());
}

function update(attempt: Opening, changes: Partial<Opening>) {
  if (current?.sessionId === attempt.sessionId && current.generationId === attempt.generationId) {
    publish({ ...current, ...changes });
  }
}

export function hasOpening(sessionId: string) {
  try { return sessionStorage.getItem(pointer(sessionId)) !== null; } catch { return false; }
}

function ownerHeaders(owner: string) {
  return { 'X-Kyalulu-Owner': owner };
}

async function checkOwner(owner: string, signal: AbortSignal) {
  if (selectedExecutionTarget('cloud') !== 'cloud') return false;
  const response = await fetch('/api/mobile/status', { cache: 'no-store', signal });
  const status = response.ok ? await response.json() : null;
  return selectedExecutionTarget('cloud') === 'cloud' &&
    status?.authenticated === true && status.cloud_mode === true && status.owner_scope === owner;
}

export async function verifyOpening(sessionId: string) {
  if (!hasOpening(sessionId)) return;
  let intent: Intent;
  try {
    const value = JSON.parse(sessionStorage.getItem(pointer(sessionId)) ?? 'null');
    if (value?.sessionId !== sessionId || typeof value.owner !== 'string' || typeof value.characterId !== 'string') return;
    intent = value;
  } catch { return; }

  ownershipCheck?.abort();
  const controller = ownershipCheck = new AbortController();
  if (current?.sessionId === sessionId) update(current, { verified: false });
  try {
    const matches = await checkOwner(intent.owner, AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]));
    if (controller.signal.aborted) return;
    if (!matches) {
      if (current?.sessionId === sessionId) {
        request?.abort();
        update(current, { phase: 'hidden', verified: false, reply: '' });
      }
      return;
    }
    const { draft, pending } = recovery(intent).read();
    if (current?.sessionId === sessionId && current.owner === intent.owner && current.phase !== 'hidden') {
      update(current, { verified: true, draft });
      return;
    }
    if (pending) {
      publish({ ...intent, generationId: pending.id, text: pending.draft, draft,
        phase: 'failed', verified: true, admitted: false, reply: '' });
    } else sessionStorage.removeItem(pointer(sessionId));
  } catch {
    // Without a current owner proof, the pending view shows no private data.
  }
}

export function changeOpeningDraft(attempt: Opening, draft: string) {
  if (!attempt.verified || !current?.verified || current.owner !== attempt.owner ||
      current.sessionId !== attempt.sessionId || current.generationId !== attempt.generationId) return;
  recovery(attempt).draft(draft);
  update(attempt, { draft });
}

export function suspendOpening(sessionId: string) {
  if (current?.sessionId !== sessionId) return;
  ownershipCheck?.abort();
  update(current, { verified: false });
}

export function hideOpening(sessionId: string) {
  if (current?.sessionId !== sessionId) return;
  ownershipCheck?.abort();
  request?.abort();
  update(current, { phase: 'hidden', verified: false, reply: '' });
}

async function sendOpening(attempt: Opening) {
  request?.abort();
  const controller = request = new AbortController();
  const active = () => !controller.signal.aborted && current?.sessionId === attempt.sessionId &&
    current.generationId === attempt.generationId && selectedExecutionTarget('cloud') === 'cloud';
  try {
    const response = await fetch('/api/chat/start/stream', {
      method: 'POST', cache: 'no-store', credentials: 'same-origin', redirect: 'error', signal: controller.signal,
      headers: { ...ownerHeaders(attempt.owner), 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify({ character_id: attempt.characterId, session_id: attempt.sessionId,
        generation_id: attempt.generationId, text: attempt.text, max_credits: OPENING_CREDIT_LIMIT }),
    });
    if (!active()) return;
    if (response.status === 401 || response.status === 403 &&
        (await response.clone().json().catch(() => null))?.code === 'sync_account_changed') {
      hideOpening(attempt.sessionId);
      return;
    }
    if (!response.ok) {
      // The regular runtime (and its credit sheet) is not mounted yet, so keep the reason.
      const code = (await response.json().catch(() => null))?.code;
      const problem = response.status === 402 || code === 'quote_expired' ? 'credits'
        : response.status === 429 ? 'busy' : undefined;
      if (active()) update(attempt, { phase: 'failed', reply: '', problem });
      return;
    }
    if (!response.body) throw Error('Opening request failed');
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    const parser = new SSEDecoder();
    let seen = false;
    try {
      while (active()) {
        const { done, value } = await reader.read();
        for (const frame of parser.feed(decoder.decode(value, { stream: !done }), done)) {
          if (!active()) return;
          const data = JSON.parse(frame.data);
          if (frame.event === 'meta') {
            if (seen || data.owner !== attempt.owner || data.session_id !== attempt.sessionId ||
                data.generation_id !== attempt.generationId) {
              hideOpening(attempt.sessionId);
              return;
            }
            seen = true;
            update(attempt, { phase: 'streaming', admitted: true });
          } else if (!seen) {
            throw Error('Missing opening identity');
          } else if (frame.event === 'delta') {
            if (data.reset === true) update(attempt, { reply: '' });
            else if (typeof data.text === 'string') update(attempt, { reply: (current?.reply ?? '') + data.text });
          } else if (frame.event === 'done') {
            if (data.generation_id !== attempt.generationId || data.session_id !== attempt.sessionId ||
                data.status !== 'completed' || typeof data.full !== 'string' || !(data.assistant_id > 0)) {
              throw Error('Invalid opening result');
            }
            update(attempt, { phase: 'complete', reply: data.full });
            return;
          } else if (frame.event === 'error') {
            throw Error('Opening generation failed');
          }
        }
        if (done) throw Error('Opening connection ended before completion');
      }
    } finally { await reader.cancel().catch(() => {}); }
  } catch {
    if (active()) update(attempt, { phase: 'failed', reply: '' });
  }
}

export function beginOpening(intent: Intent, text: string) {
  const generationId = crypto.randomUUID();
  const stored = recovery(intent);
  if (stored.read().pending) throw Error('Opening is already pending');
  stored.draft(text);
  sessionStorage.setItem(pointer(intent.sessionId), JSON.stringify(intent));
  stored.begin(generationId, false, text);
  const attempt: Opening = { ...intent, generationId, text, draft: '', reply: '', phase: 'pending', verified: false, admitted: false };
  publish(attempt);
  void sendOpening(attempt);
}

function statusPath(attempt: Opening, suffix = '') {
  return '/api/chat/generations/' + encodeURIComponent(attempt.generationId) + suffix +
    '?session_id=' + encodeURIComponent(attempt.sessionId);
}

export async function retryOpening(attempt: Opening) {
  if (current !== attempt || !attempt.verified || attempt.phase !== 'failed') return;
  update(attempt, { phase: 'pending', problem: undefined });
  try {
    const response = await fetch(statusPath(attempt), {
      cache: 'no-store', headers: ownerHeaders(attempt.owner), signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw Error('Opening status unavailable');
    const status = await response.json();
    if (current?.generationId !== attempt.generationId || !current.verified || current.phase !== 'pending') return;
    if (status.session_id !== attempt.sessionId || status.generation_id !== attempt.generationId) throw Error('Invalid opening status');
    if (status.status === 'completed' && status.assistant_id > 0) {
      update(attempt, { phase: 'complete' });
      return;
    }
    let next: Opening = { ...current, phase: 'pending', admitted: false, reply: '' };
    if (status.assistant_id === null && (['failed', 'cancelled'].includes(status.status) ||
        status.status === 'not_found' && status.reservation_released === true)) {
      const generationId = crypto.randomUUID();
      recovery(attempt).retry(attempt.generationId, generationId);
      next = { ...next, generationId };
    } else if (status.status !== 'pending' && status.status !== 'not_found') {
      throw Error('Opening status is unresolved');
    }
    publish(next);
    void sendOpening(next);
  } catch {
    if (current?.phase === 'pending') update(attempt, { phase: 'failed' });
  }
}

export async function stopOpening(attempt: Opening) {
  if (current !== attempt || !attempt.verified || !attempt.admitted) return;
  try {
    const response = await fetch(statusPath(attempt, '/cancel'), {
      method: 'POST', cache: 'no-store', headers: ownerHeaders(attempt.owner), signal: AbortSignal.timeout(8000),
    });
    if (response.ok) {
      const status = await response.json();
      if (status.status === 'cancelled' && status.session_id === attempt.sessionId && status.generation_id === attempt.generationId &&
          current?.generationId === attempt.generationId && current.phase !== 'complete') {
        request?.abort();
        update(attempt, { phase: 'failed', reply: '' });
      }
    }
  } catch { /* An uncertain cancellation is resolved by the status endpoint. */ }
}

export function releaseOpening(sessionId: string) {
  try { sessionStorage.removeItem(pointer(sessionId)); } catch { /* The recovery record is still scoped. */ }
}
