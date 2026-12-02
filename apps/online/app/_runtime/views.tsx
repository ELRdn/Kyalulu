import { Suspense, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import AdminPage from '../../../web/src/components/AdminPage';
import { useDeviceOwner, useExecutionTarget } from '../../../web/src/lib/appContext';
import type { CharacterOpening } from '../../../web/src/lib/characterHandoff';
import type { TakeChatStartup } from '../../../web/src/lib/api';
import { chatModule, routeModule } from './chatRouteModules';

const home = routeModule(() => import('../../../web/src/pages/Home'));
const profile = routeModule(() => import('../../../web/src/pages/Profile'));
const published = routeModule(() => import('../../../web/src/pages/Published'));
const publishedDetail = routeModule(() => import('../../../web/src/pages/Published')
  .then(module => ({ default: module.PublishedDetail })));
const views = {
  '/': home,
  '/login': routeModule(async () => ({ default: () => null })), // CloudRouteChoice owns sign-in.
  '/characters/:characterId': routeModule(() => import('../../../web/src/pages/CharacterEntry')),
  '/discover': routeModule(() => import('../../../web/src/pages/Discover')),
  '/published': published,
  '/published/:publicationId': publishedDetail,
  '/works/:workId': routeModule(() => import('../../../web/src/pages/PublicWork')),
  '/authors/:authorId': routeModule(() => import('../../../web/src/pages/PublicAuthor')),
  '/chats': routeModule(() => import('../../../web/src/pages/ChatsLanding')),
  '/chats/:sessionId': chatModule,
  '/profile': profile,
  '/profile/:section': profile,
  '/profile/legal/:doc': routeModule(() => import('../../../web/src/pages/Legal')),
  '/create': routeModule(() => import('../../../web/src/pages/Create')),
  '/create/settings': routeModule(() => import('../../../web/src/pages/CreatorSettings')),
  '/publications': routeModule(() => import('../../../web/src/pages/Publications')),
  '/studio': routeModule(() => import('../../../web/src/pages/Studio')),
  '/status': routeModule(() => import('../../../web/src/pages/Status')),
  '/research': routeModule(() => import('../../../web/src/pages/Research')),
  '/research/benchmarks': routeModule(() => import('../../../web/src/pages/BenchmarkLab')),
};

export type ScreenPath = keyof typeof views;
export const screenPaths = Object.keys(views) as ScreenPath[];

// Read the route's code in parallel with RuntimeGate. Render the pending view
// directly while it downloads so data effects can run as soon as both are ready.
export function useScreenModule(path: ScreenPath, enabled: boolean) {
  const module = views[path];
  const [result, setResult] = useState<{ module: typeof module; error?: unknown }>();
  useEffect(() => {
    if (!enabled || module.current()) return;
    let active = true;
    void module.load().then(() => {
      if (active) setResult({ module });
    }, (error: unknown) => {
      if (active) setResult({ module, error });
    });
    return () => { active = false; };
  }, [module, enabled]);
  if (result?.module === module && 'error' in result) throw result.error;
  return module.current();
}

export function ScreenView({ path, View: loaded, opening, pending, takeChatStartup }: {
  path: ScreenPath;
  View?: ComponentType<{ opening?: CharacterOpening; takeChatStartup?: TakeChatStartup }>;
  opening?: CharacterOpening;
  takeChatStartup?: TakeChatStartup;
  pending?: ReactNode;
}) {
  const view = useScreenModule(path, !loaded);
  const View = loaded ?? view;
  const target = useExecutionTarget();
  const owner = useDeviceOwner();
  const administrative = path === '/studio' || path === '/status' ||
    (path.startsWith('/research') && target !== 'device');
  const fallback = pending ?? <div className="k-page" aria-busy="true" />;
  const content = <Suspense fallback={fallback}>
    {View ? <View key={owner} opening={opening} takeChatStartup={takeChatStartup} /> : fallback}
  </Suspense>;
  return administrative ? <AdminPage>{content}</AdminPage> : content;
}
