import { useEffect, useState } from 'react';
import Icon from './Icon';

/** Share the public path only, never a sign-in, start or draft handoff query. */
export default function ShareCharacter({ name, en }: { name: string; en: boolean }) {
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function share() {
    const url = new URL(location.href);
    url.search = '';
    url.hash = url.hash.startsWith('#/characters/') ? url.hash.split('?')[0] : '';
    try {
      if (navigator.share) {
        await navigator.share({ title: name, url: url.href });
      } else {
        await navigator.clipboard.writeText(url.href);
        setNotice(en ? 'Link copied' : 'リンクをコピーしました');
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setNotice(en ? 'Could not share this link.' : 'リンクを共有できませんでした');
    }
  }

  return <>
    <button type="button" className="k-plot-bar__btn" onClick={share} aria-label={en ? 'Share' : '共有'}>
      <Icon name="share" size={20} />
    </button>
    {notice && <span className="k-plot-bar__notice" role="status">{notice}</span>}
  </>;
}
