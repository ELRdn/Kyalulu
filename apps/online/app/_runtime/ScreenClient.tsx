'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import { hasOpening, openingSnapshot, releaseOpening, subscribeOpening } from './cloudOpening';
import { OpeningPanel, useOpeningOwner } from '../chats/OpeningPanel';
import type { CharacterOpening } from '../../../web/src/lib/characterHandoff';
import type { ScreenPath } from './views';
import { runtimeModule } from './chatRouteModules';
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
  return <>{!ready && (preview ?? pending)}<Runtime path={path} opening={opening} pending={pending}
    gatePreview={preview} onReady={setReady} /></>;
}
