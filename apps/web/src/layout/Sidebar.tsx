import type { MouseEventHandler } from 'react';
import Icon from '../components/ui/Icon';
import NavItem, { type NavigationLink } from '../components/ui/NavItem';
import { labels, type Language } from '../lib/appContext';
import './shell.css';

// Keep the public character page, runtime and bottom tabs in the same order.
export const NAV = [
  { to: '/', icon: 'home', label: 'home' },
  { to: '/discover', icon: 'search', label: 'discover' },
  { to: '/chats', icon: 'chat', label: 'chats' },
  { to: '/create', icon: 'pen', label: 'create' },
  { to: '/profile', icon: 'user', label: 'profile' },
] as const;

export default function Sidebar({ link: Link, language, selectedIndex, compact = false, onTab }: {
  link: NavigationLink; language: Language; selectedIndex: number;
  compact?: boolean; onTab?: MouseEventHandler<HTMLElement>;
}) {
  const t = labels[language];
  return <nav className={`k-shell__sidebar ${compact ? 'k-shell__sidebar--compact' : ''}`}
    aria-label={language === 'en' ? 'Main navigation' : 'メインナビゲーション'}>
    <Link to="/" className="k-shell__logo" aria-label={`Kyalulu ${t.home}`}>
      <img className="k-shell__logo-mark" src={`${import.meta.env.BASE_URL}mascot/v2/face-default.webp`}
        alt="" aria-hidden="true" width={32} height={32} />
      <span className="k-shell__wordmark">Kyalulu</span>
    </Link>
    <div className="k-shell__nav-group" onClickCapture={onTab}>
      <span className="k-shell__marker" aria-hidden="true" style={{ transform: `translateY(${selectedIndex * 100}%)` }} />
      {NAV.map((item, i) => (
        <NavItem key={item.to} link={Link} to={item.to} icon={<Icon name={item.icon} size={22} />}
          label={t[item.label]} compact={compact} active={selectedIndex === i} />
      ))}
    </div>
  </nav>;
}
