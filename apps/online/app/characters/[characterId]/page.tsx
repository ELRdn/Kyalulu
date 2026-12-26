import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { officialPortraitSrcSet } from '../../../../web/src/lib/officialPortraits';
import type { CharacterOpening } from '../../../../web/src/lib/characterHandoff';
import { splitLeadingScene } from '../../../../web/src/lib/text';
import Icon from '../../../../web/src/components/ui/Icon';
import '../../../../web/src/pages/characterEntry.css';
import './encounter.css';
import EncounterCover, { Encounter, ProfileLink } from './EncounterCover';
import CharacterComposer from './CharacterComposer';
import { initialLanguage } from '../../language';
import { publicOrigin } from '../../_public/origin';
import { Screen } from '../../_runtime/Screen';
import { runtimeScriptPaths } from '../../_runtime/runtimeScriptPaths';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ characterId: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
type Card = {
  id: string; display_name: string; description: string; portrait_url: string | null;
  hook?: string; opening?: CharacterOpening; opening_replies?: string[];
};

const readCard = cache(async (id: string): Promise<Card | null> => {
  if (!/^[a-z0-9][a-z0-9_-]{0,79}$/.test(id)) notFound();
  const url = new URL('/api/cloud/public/characters/' + id + '?opening=true', publicOrigin());
  const response = await fetch(url, {
    cache: 'no-store', redirect: 'error',
    signal: AbortSignal.timeout(5000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Character catalog returned HTTP ' + response.status);
  return response.json();
});

function portrait(card: Card) {
  return card.portrait_url && /^\/icons\/[\w.-]+$/.test(card.portrait_url)
    ? card.portrait_url : card.id === 'librarian_sfw' ? '/scenes/library-dusk.webp' : '/apple-touch-icon.png';
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const card = await readCard((await params).characterId);
  if (!card) return { title: 'Kyalulu' };
  const url = new URL('/characters/' + card.id, publicOrigin());
  const title = card.display_name + ' | Kyalulu';
  return { title, description: card.description, alternates: { canonical: url },
    openGraph: { title, description: card.description, url, images: [new URL(portrait(card), url)] } };
}

export default async function CharacterPage({ params, searchParams }: Props) {
  const [{ characterId }, query] = await Promise.all([params, searchParams]);
  const card = await readCard(characterId);
  if (!card) return <Screen path="/characters/:characterId" />;
  const language = await initialLanguage();
  const src = portrait(card);
  const [scene, speech] = splitLeadingScene(card.opening?.intro || '');
  const loading = !!(query.view === 'profile' || query.start || query.login_error);
  const srcSet = process.env.NODE_ENV === 'production' ? officialPortraitSrcSet(src) : undefined;
  const art = src === '/apple-touch-icon.png' ? null : <picture className="k-official-portrait">
    {srcSet && <source type="image/webp" srcSet={srcSet} sizes="(min-width: 1200px) 448px, (min-width: 960px) 36vw, (max-width: 640px) 100vw, 640px" />}
    <img src={src} alt={src.startsWith('/scenes/') ? '' : card.display_name}
      className={src.startsWith('/scenes/') ? 'k-scene-art' : undefined}
      width="448" height="672" loading="eager" fetchPriority="high" />
  </picture>;
  // Keep only the public art and opening in view while the runtime checks
  // the account. Never mount a second composer or read an unverified draft.
  const article = <article className="k-plot" aria-busy={loading || undefined}>
      {loading ? <div className="k-plot-hero">{art}</div>
        : <EncounterCover key={card.id} name={card.display_name}>{art}</EncounterCover>}
      <div className="k-plot-body">
        <section className="k-plot-head">
          <h1 className="k-plot-title">{card.display_name}</h1>
          <p className="k-plot-tagline">{card.hook || card.description}</p>
          {loading ? <span className="k-plot-profile-link" aria-hidden="true" /> : <ProfileLink id={card.id} />}
        </section>
        {(scene || speech) && <div className="k-scene-preview">
          {scene && <p className="online-encounter__scene"><Icon name="lines" size={16} />{scene}</p>}
          {speech && <div className="online-encounter__speech">
            <span>{card.display_name}</span>
            <p>{speech.split(/(\*[^*\n]+\*)/).map((part, i) => i % 2 ? <em key={i}>{part.slice(1, -1)}</em> : part)}</p>
          </div>}
        </div>}
        {loading ? <div role="status" className="online-encounter__loading">
          {language === 'en' ? 'Loading…' : '読み込み中…'}
        </div> : <CharacterComposer key={card.id} character={card.id} opening={card.opening} replies={card.opening_replies}
          runtimeScripts={card.opening ? runtimeScriptPaths() : []} />}
      </div>
    </article>;
  const entry = <Encounter initialLanguage={language}>{article}</Encounter>;
  return loading ? <Screen path="/characters/:characterId" opening={query.start ? card.opening : undefined}
    preview={entry} pending={article} /> : entry;
}
