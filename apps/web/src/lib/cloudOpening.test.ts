import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  beginOpening, changeOpeningDraft, hideOpening, openingSnapshot, retryOpening, verifyOpening,
} from '../../../online/app/_runtime/cloudOpening';
import { ChatRecovery } from './chatRecovery';
import { cloudConnectionScope } from './cloudMode';

const intent = { owner: 'first', sessionId: 'chat_fixture', characterId: 'mocha_sfw' };
const encode = new TextEncoder();
const frame = (event: string, data: object) => encode.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
const currentAccount = (owner: string) => Response.json({cloud_mode: true, authenticated: true, owner_scope: owner});
const recovery = (owner = intent.owner) => new ChatRecovery(localStorage, cloudConnectionScope(location.origin, owner), intent.sessionId);

beforeEach(() => {
  const storage = () => {
    const values = new Map<string, string>();
    return {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
      removeItem: (key: string) => { values.delete(key); },
      clear: () => values.clear(),
    };
  };
  vi.stubGlobal('localStorage', storage());
  vi.stubGlobal('sessionStorage', storage());
  vi.stubGlobal('location', new URL('https://fixture.test/'));
});

afterEach(() => {
  hideOpening(intent.sessionId);
  sessionStorage.clear();
  localStorage.clear();
  vi.unstubAllGlobals();
});

it('retains a pending draft, requires owner proof, and clears preview on an account change', async () => {
  let stream!: ReadableStreamDefaultController<Uint8Array>;
  let owner = intent.owner;
  const fetch = vi.fn(async (path: string) => path === '/api/mobile/status' ? currentAccount(owner) :
    new Response(new ReadableStream<Uint8Array>({start(controller) { stream = controller; }})));
  vi.stubGlobal('fetch', fetch);
  beginOpening(intent, 'Fixture text');
  const id = openingSnapshot()!.generationId;
  expect(openingSnapshot()).toMatchObject({verified: false, admitted: false});
  changeOpeningDraft(openingSnapshot()!, 'Unverified input');
  expect(recovery().read().draft).toBe('');
  await verifyOpening(intent.sessionId);
  expect(openingSnapshot()?.verified).toBe(true);
  changeOpeningDraft(openingSnapshot()!, 'Follow-up before admission');
  expect(recovery().read()).toMatchObject({draft: 'Follow-up before admission', pending: {id, draft: 'Fixture text'}});
  stream.enqueue(frame('meta', {owner, generation_id: id, session_id: intent.sessionId}));
  stream.enqueue(frame('delta', {text: 'Preview'}));
  await vi.waitFor(() => expect(openingSnapshot()).toMatchObject({phase: 'streaming', reply: 'Preview'}));
  const former = openingSnapshot()!;
  owner = 'second';
  await verifyOpening(intent.sessionId);
  expect(openingSnapshot()).toMatchObject({phase: 'hidden', verified: false, reply: ''});
  changeOpeningDraft(former, 'Stale edit');
  expect(recovery(owner).read().draft).toBe('');
  owner = intent.owner;
  await verifyOpening(intent.sessionId);
  expect(openingSnapshot()).toMatchObject({phase: 'failed', verified: true, draft: 'Follow-up before admission'});
  expect(fetch.mock.calls.filter(([path]) => path === '/api/chat/start/stream')).toHaveLength(1);
  stream.close();
});

it('uses generation status before retrying and leaves a committed attempt alone', async () => {
  let id: string;
  const responses = vi.fn(async (path: string) => {
    if (path === '/api/mobile/status') return currentAccount(intent.owner);
    if (path.startsWith('/api/chat/generations/')) {
      return Response.json({status: 'completed', generation_id: id, session_id: intent.sessionId, assistant_id: 2});
    }
    throw Error('Fixture disconnected');
  });
  vi.stubGlobal('fetch', responses);
  beginOpening(intent, 'Fixture text');
  id = openingSnapshot()!.generationId;
  await verifyOpening(intent.sessionId);
  await vi.waitFor(() => expect(openingSnapshot()?.phase).toBe('failed'));
  changeOpeningDraft(openingSnapshot()!, 'Next turn');
  await retryOpening(openingSnapshot()!);
  expect(openingSnapshot()).toMatchObject({phase: 'complete', generationId: id});
  expect(responses.mock.calls.filter(([path]) => path === '/api/chat/start/stream')).toHaveLength(1);
  // ActiveChat reconciles the same recovery record with the authoritative history.
  expect(recovery().settle(id, true)).toMatchObject({draft: 'Next turn', pending: null});
});

it.each([
  [402, 'insufficient_credits', 'credits'],
  [409, 'quote_expired', 'credits'],
  [429, 'generation_queue_full', 'busy'],
  [503, 'operator_budget_exhausted', undefined],
] as const)('keeps the reason for a %i %s rejection before admission', async (status, code, problem) => {
  const fetch = vi.fn(async (path: string) => {
    if (path === '/api/mobile/status') return currentAccount(intent.owner);
    if (path.startsWith('/api/chat/generations/')) return Response.json({
      status: 'not_found', assistant_id: null, generation_id: openingSnapshot()!.generationId, session_id: intent.sessionId,
    });
    return Response.json({error: code, code}, {status});
  });
  vi.stubGlobal('fetch', fetch);
  beginOpening(intent, 'Fixture text');
  const id = openingSnapshot()!.generationId;
  await verifyOpening(intent.sessionId);
  await vi.waitFor(() => expect(openingSnapshot()).toMatchObject({phase: 'failed', reply: ''}));
  expect(openingSnapshot()?.problem).toBe(problem);
  expect(recovery().read()).toMatchObject({pending: {id, draft: 'Fixture text'}});
  await retryOpening(openingSnapshot()!);
  // No operation was reserved, so the retry resends the same key.
  const posts = fetch.mock.calls.filter(([path]) => path === '/api/chat/start/stream');
  expect(posts).toHaveLength(2);
  await vi.waitFor(() => expect(openingSnapshot()).toMatchObject({phase: 'failed', generationId: id, problem}));
});

it.each([true, false])('rotates only a server-confirmed released key (%s) and keeps the separate follow-up', async released => {
  const posted: {generation_id: string; text: string}[] = [];
  vi.stubGlobal('fetch', vi.fn(async (path: string, init?: RequestInit) => {
    if (path === '/api/mobile/status') return currentAccount(intent.owner);
    if (path.startsWith('/api/chat/generations/')) return Response.json({
      status: 'not_found', reservation_released: released, assistant_id: null,
      generation_id: posted[0].generation_id, session_id: intent.sessionId,
    });
    posted.push(JSON.parse(String(init?.body)));
    throw Error('Fixture disconnected');
  }));
  beginOpening(intent, 'First turn');
  await verifyOpening(intent.sessionId);
  await vi.waitFor(() => expect(openingSnapshot()?.phase).toBe('failed'));
  changeOpeningDraft(openingSnapshot()!, 'Second turn');
  await retryOpening(openingSnapshot()!);
  expect(posted).toHaveLength(2);
  expect(posted[1].generation_id === posted[0].generation_id).toBe(!released);
  expect(posted[1].text).toBe('First turn');
  expect(recovery().read()).toMatchObject({draft: 'Second turn', pending: {id: posted[1].generation_id, draft: 'First turn'}});
});
