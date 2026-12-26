import type { ReactNode } from 'react';
import type { CharacterOpening } from '../../../web/src/lib/characterHandoff';
import { initialLanguage } from '../language';
import { ScreenClient } from './ScreenClient';
import type { ScreenPath } from './views';

export async function Screen({ path, preview, pending, opening }: {
  path: ScreenPath; preview?: ReactNode; pending?: ReactNode; opening?: CharacterOpening;
}) {
  const language = await initialLanguage();
  const waiting = pending ?? <div className="online-character online-wait" role="status">
    {language === 'en' ? 'Loading page…' : 'ページを読み込んでいます…'}
  </div>;
  return <ScreenClient path={path} preview={preview} pending={waiting} opening={opening} english={language === 'en'} />;
}
