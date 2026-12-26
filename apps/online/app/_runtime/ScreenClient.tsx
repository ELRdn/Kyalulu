'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import { hasOpening, openingSnapshot, releaseOpening, subscribeOpening } from './cloudOpening';
import { OpeningPanel, useOpeningOwner } from '../chats/OpeningPanel';
import type { CharacterOpening } from '../../../web/src/lib/characterHandoff';
import type { ScreenPath } from './views';
import { chatModule, runtimeModule } from './chatRouteModules';
import { selectedExecutionTarget } from '../../../web/src/lib/executionPreference';
import { preloadBrowseRoute } from './browseRouteModules';

const DeferredRuntime = dynamic(runtimeModule.load, { ssr: false });

export function ScreenClient({ path, preview, pending, opening, english }: {
  path: ScreenPath; preview?: ReactNode; pending: ReactNode; opening?: CharacterOpening; english?: boolean;
}) {
  // Choose once per mount so becoming warm cannot remount a live runtime.
  const [Runtime] = useState(() => runtimeModule.current() ?? DeferredRuntime);
  useEffect(() => preloadBrowseRoute(path), [path]);
  const [ready, setReady] = useState(false);
  const params = useParams<{ sessionId?: string }>();
  const sessionId = path === '/chats/:sessionId' ? params.sessionId ?? '' : '';
  const flight = useSyncExternalStore(subscribeOpening, openingSnapshot, () => null);
  const ownerChecked = useOpeningOwner(sessionId);
  const [resume, setResume] = useState('');
  const [painted, setPainted] = useState('');
  useEffect(() => { setResume(sessionId && hasOpening(sessionId) ? sessionId : ''); }, [sessionId]);
  const matching = !!flight && flight.sessionId === sessionId;
  const openingActive = !!sessionId && (matching
    ? flight.phase !== 'hidden' && painted !== sessionId && hasOpening(sessionId)
    : resume === sessionId && !ownerChecked);
  const initialStatus = useRef<(() => Promise<Response | undefined>) | null>(null);
  const takeInitialStatus = useCallback(() => {
    const status = initialStatus.current;
    initialStatus.current = null;
    return status?.();
  }, []);
  useEffect(() => {
    if (runtimeModule.current() || openingActive || (sessionId && hasOpening(sessionId)) ||
        selectedExecutionTarget('cloud') !== 'cloud' || location.hash.startsWith('#remote=')) return;
    const controller = new AbortController();
    const invalidate = () => controller.abort();
    const timer = window.setTimeout(invalidate, 10000);
    // The gate alone interprets identity and opens access to private reads.
    const request = fetch('/api/mobile/status', {
      credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal: controller.signal,
    }).then(async response => {
      if (!response.ok) return;
      const data = await response.arrayBuffer();
      return new Response(data, { headers: response.headers, status: response.status });
    }).catch(() => undefined);
    if (sessionId && document.visibilityState === 'visible' &&
        !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) {
      // Download the view alongside the runtime and status, without reading chat data.
      void chatModule.load().catch(() => {});
    }
    initialStatus.current = async () => {
      const response = await request;
      if (!controller.signal.aborted && selectedExecutionTarget('cloud') === 'cloud') return response;
    };
    window.addEventListener('storage', invalidate);
    window.addEventListener('kyalulu-auth-required', invalidate);
    window.addEventListener('focus', invalidate);
    document.addEventListener('visibilitychange', invalidate);
    return () => {
      window.clearTimeout(timer);
      initialStatus.current = null;
      invalidate();
      window.removeEventListener('storage', invalidate);
      window.removeEventListener('kyalulu-auth-required', invalidate);
      window.removeEventListener('focus', invalidate);
      document.removeEventListener('visibilitychange', invalidate);
    };
  }, [openingActive, sessionId]);
  const completed = matching && flight.phase === 'complete' && flight.verified;
  useEffect(() => {
    if (!completed) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        releaseOpening(sessionId);
        setPainted(sessionId);
      });
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [completed, sessionId]);
  useEffect(() => {
    if (!preview) return;
    const recheck = (event: PageTransitionEvent) => { if (event.persisted) location.reload(); };
    window.addEventListener('pageshow', recheck);
    return () => window.removeEventListener('pageshow', recheck);
  }, [preview]);
  if (openingActive) return <OpeningPanel sessionId={sessionId} english={english === true} />;
  return <>{!ready && (preview ?? pending)}<Runtime takeInitialStatus={takeInitialStatus} path={path} opening={opening} pending={pending} gatePreview={preview} onReady={setReady} /></>;
}
