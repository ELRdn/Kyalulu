import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import CharacterEntry from './CharacterEntry';

const fixture = vi.hoisted(() => ({ language: 'en', guest: false, adult: false, id: 'hero',
  next: 0, states: [] as unknown[], characters: [] as any[], worlds: [] as any[], sessions: [] as any[],
  error: null as { cause: unknown } | null, loadError: null as { cause: unknown } | null,
  start: vi.fn(), navigate: vi.fn(), browse: vi.fn(), save: vi.fn(),
}));
vi.mock('react', async importOriginal => ({ ...await importOriginal<typeof import('react')>(),
  useEffect: vi.fn(), useMemo: (fn: () => unknown) => fn(), useRef: (initial: unknown) => ({ current: initial }),
  useState: (initial: unknown) => [fixture.states[fixture.next++] ?? (typeof initial === 'function' ? initial() : initial), vi.fn()],
}));
vi.mock('react-router-dom', () => ({ useNavigate: () => fixture.navigate, useParams: () => ({ characterId: fixture.id }),
  useLocation: () => ({ search: '' }),
  Link: ({ to, children, ...props }: any) => <a href={to} {...props}>{children}</a>,
}));
vi.mock('../lib/appContext', () => ({ useLanguage: () => fixture.language }));
vi.mock('../lib/adult', () => ({ useAdultContent: () => [fixture.adult] }));
vi.mock('../lib/title', () => ({ useDocumentTitle: vi.fn() }));
vi.mock('../lib/saved', () => ({ useSavedCharacters: () => [], toggleSaved: fixture.save }));
vi.mock('../lib/session', () => ({ startNewSession: fixture.start }));
vi.mock('../components/RuntimeGate', () => ({ useRuntimeAccess: () => ({}) }));
vi.mock('../lib/cloudGuest', () => ({ PENDING_START: 'kyalulu-pending-start', isCloudGuest: () => fixture.guest, fetchBrowseCatalog: fixture.browse,
  loginPath: (to: string) => '/login?next=' + encodeURIComponent(to) }));
vi.mock('../components/RuntimeMedia', () => ({ RuntimeImage: ({ src, alt, ...props }: any) => <img src={src} alt={alt} {...props} /> }));
vi.mock('../components/ScenePreview', () => ({ default: ({ content }: { content: string }) => <div>{content}</div> }));

// State order: profile-transfer fallback, characters, worlds, sessions, loading, error, loadError, reload, starting, greeting,
// detailsOpen, detailsTab, loginOpen, draft, repliesOpen. The details sheet opens on its profile tab.
function view() {
  fixture.next = 0;
  fixture.states = [null, fixture.characters, fixture.worlds, fixture.sessions, false, fixture.error,
    fixture.loadError, 0, false, 1, true, 'profile', false, '', true];
  return CharacterEntry();
}
function find(tree: ReactNode, match: (element: ReactElement<any>) => boolean): ReactElement<any> {
  for (const node of Children.toArray(tree)) {
    if (!isValidElement<{ children?: ReactNode }>(node)) continue;
    if (match(node)) return node;
    try { return find(node.props.children, match); } catch { /* Continue with siblings. */ }
  }
  throw Error('Missing action');
}

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(fixture, { language: 'en', guest: false, adult: false, id: 'hero', error: null, loadError: null,
    characters: [{ id: 'hero', display_name: 'Hero', description: 'First line! Profile overview.', tags: ['butler', 'formal'],
      species: 'Elf', age: 'Adult', personality: '{{char}} remembers {{user}}.', speaking_style: 'Formal speech',
      intro: 'FIRST_ORIGINAL', alternate_greetings: ['SECOND_ORIGINAL'], library_revision: 2,
      recommended_generation: { temperature: .63 } }],
    worlds: [{ id: 'world', display_name: 'Original world', description: 'Original description' }],
    sessions: [{ session_id: 'past', character_id: 'hero', character_name: 'Hero', count: 2,
      last_preview: 'Original preview', last_at: '2026-10-25 10:00:00' }],
  });
  fixture.start.mockResolvedValue('created-chat');
});

it('translates controls and display helpers without changing the selected original greeting', async () => {
  const tree = view(), html = renderToStaticMarkup(tree);
  expect(html).toContain('Start conversation');
  expect(html).toContain('Species');
  expect(html).toContain('Hero remembers you.');
  expect(html).toContain('SECOND_ORIGINAL');
  expect(html).toContain('Butler');
  expect(html).not.toMatch(/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u);
  expect(fixture.browse).not.toHaveBeenCalled();
  expect(fixture.start).not.toHaveBeenCalled();
  fixture.language = 'ja';
  expect(renderToStaticMarkup(view())).toContain('SECOND_ORIGINAL');
  expect(fixture.start).not.toHaveBeenCalled();
  await find(tree, node => node.props.className === 'k-plot-composer').props.onSubmit({ preventDefault: vi.fn() });
  expect(fixture.start).toHaveBeenCalledExactlyOnceWith({ characterId: 'hero', intro: 'SECOND_ORIGINAL', temperature: .63 });
  expect(fixture.navigate).toHaveBeenCalledWith('/chats/created-chat', { state: undefined });
});

it('shows an optional supporting portrait separately from the main character art', () => {
  fixture.language = 'ja';
  expect(renderToStaticMarkup(view())).not.toContain('登場人物');
  Object.assign(fixture.characters[0], {
    portrait_url: '/icons/hero.png',
    supporting_characters: [{ display_name: 'Guest', portrait_url: '/icons/guest.png' }],
  });
  const tree = view();
  const main = find(tree, node => node.props.className === 'k-plot-hero');
  const cast = find(tree, node => node.props.className === 'k-plot-section k-plot-cast');
  expect(renderToStaticMarkup(main)).toContain('/icons/hero.png');
  expect(renderToStaticMarkup(main)).not.toContain('/icons/guest.png');
  expect(renderToStaticMarkup(cast)).toContain('/icons/guest.png');
  expect(renderToStaticMarkup(cast)).toContain('Guest');
});

it('sends a picked first reply after starting, and keeps a guest pick for after login', async () => {
  fixture.characters[0].opening_replies = ['Good evening'];
  const stored = new Map<string, string>();
  vi.stubGlobal('sessionStorage', { setItem: (key: string, value: string) => stored.set(key, value), getItem: (key: string) => stored.get(key) ?? null, removeItem: (key: string) => stored.delete(key) });
  const chip = (tree: ReactNode) => find(tree, node => node.type === 'button' && node.props.className === 'k-starter');
  await chip(view()).props.onClick();
  expect(fixture.navigate).toHaveBeenCalledWith('/chats/created-chat', { state: { send: 'Good evening' } });
  fixture.navigate.mockClear(); fixture.guest = true;
  await chip(view()).props.onClick();
  expect(fixture.navigate).not.toHaveBeenCalled();
  expect(JSON.parse(stored.get('kyalulu-pending-start')!)).toEqual({ character: 'hero', text: 'Good evening' });
  vi.unstubAllGlobals();
});

it('rerenders stored failures in the current language without retrying or starting a chat', () => {
  fixture.loadError = { cause: Error('insufficient_credits') };
  expect(renderToStaticMarkup(view())).toContain('Could not load character');
  fixture.language = 'ja';
  expect(renderToStaticMarkup(view())).toContain('キャラクターを読み込めませんでした');
  fixture.loadError = null;
  fixture.error = { cause: Error('insufficient_credits') };
  fixture.language = 'en';
  expect(renderToStaticMarkup(view())).toContain('Could not start the conversation.');
  expect(fixture.browse).not.toHaveBeenCalled();
  expect(fixture.start).not.toHaveBeenCalled();
});

it('preserves guest login and adult-view restrictions in both languages', async () => {
  fixture.guest = true;
  let tree = view();
  expect(renderToStaticMarkup(tree)).not.toContain('Sign in to start a conversation');
  await find(tree, node => node.props['aria-label'] === 'Save in this browser').props.onClick();
  expect(fixture.save).toHaveBeenCalledExactlyOnceWith('hero');
  expect(fixture.navigate).not.toHaveBeenCalled();
  await find(tree, node => node.props.className === 'k-plot-composer').props.onSubmit({ preventDefault: vi.fn() });
  expect(fixture.navigate).not.toHaveBeenCalled();
  expect(fixture.start).not.toHaveBeenCalled();
  fixture.characters[0].nsfw = true;
  for (const language of ['ja', 'en']) {
    fixture.language = language;
    tree = view();
    const html = renderToStaticMarkup(tree);
    expect(html).toContain(language === 'en' ? 'required adult verification' : '必要な成人確認');
    expect(html).not.toContain('SECOND_ORIGINAL');
    expect(html).not.toContain('Profile overview.');
  }
  expect(fixture.start).not.toHaveBeenCalled();
});
