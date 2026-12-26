import { routeModule } from './chatRouteModules';

// Fetch code for the requested route in parallel with the runtime. Data still
// belongs to the mounted screen after access and account checks have finished.
export const homeModule = routeModule(() => import('../../../web/src/pages/Home'));
export const discoverModule = routeModule(() => import('../../../web/src/pages/Discover'));
export const characterModule = routeModule(() => import('../../../web/src/pages/CharacterEntry'));

export function preloadBrowseRoute(path: string) {
  const route = path === '/' ? homeModule : path === '/discover' ? discoverModule
    : path === '/characters/:characterId' ? characterModule : null;
  void route?.load().catch(() => {});
}
