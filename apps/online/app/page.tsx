import { Screen } from './_runtime/Screen';
import { initialLanguage } from './language';
import Icon from '../../web/src/components/ui/Icon';

export const metadata = { title: 'Kyalulu' };
export default async function Home() {
  const en = await initialLanguage() === 'en';
  const preview = <div className="online-browse online-browse--home">
    <header>
      <h1><img src="/mascot/v2/face-default.webp" alt="" width={34} height={34} />Kyalulu</h1>
      <a href="/discover" aria-label={en ? 'Explore characters' : 'キャラクターをさがす'}>
        <Icon name="search" size={22} /><span>{en ? 'Explore characters' : 'キャラクターをさがす'}</span>
      </a>
    </header>
    <div className="online-browse__feature" aria-hidden="true" />
    <div className="online-browse__cards" aria-hidden="true"><i /><i /><i /><i /></div>
    <p className="k-visually-hidden" role="status">{en ? 'Loading characters…' : 'キャラを読み込んでいます…'}</p>
  </div>;
  return <Screen path="/" preview={<main>{preview}</main>} pending={preview} />;
}
