import { useState } from 'react';
import { RuntimeImage } from '../RuntimeMedia';
import Icon from './Icon';

/** Keep user media on the runtime transport. Only the local scene is a static asset. */
export default function CharacterArt({ id, name, src, eager = false, alt = '', sizes }: {
  id: string;
  name: string;
  src?: string | null;
  eager?: boolean;
  sizes?: string;
  alt?: string;
}) {
  const [failed, setFailed] = useState<string>();
  const [sceneFailed, setSceneFailed] = useState(false);
  const loading = eager ? 'eager' : 'lazy';
  if (src && failed !== src) {
    return <RuntimeImage className="k-media-card__img" src={src} alt={alt} loading={loading}
      sizes={sizes} fetchPriority={eager ? "high" : undefined} decoding="async" onError={() => setFailed(src)} />;
  }
  const scene = `${import.meta.env.BASE_URL}scenes/library-dusk.webp`;
  if (id === 'librarian_sfw' && !sceneFailed) {
    return <img className="k-media-card__img k-scene-art" src={scene} onError={() => setSceneFailed(true)}
      alt="" loading={loading} decoding="async" fetchPriority={eager ? 'high' : 'auto'} />;
  }
  return <span className="k-character-monogram" aria-hidden="true">
    <Icon name="sparkle" size={20} />
    <span>{Array.from(name.trim())[0]}</span>
    <Icon name="sparkle" size={14} />
  </span>;
}
