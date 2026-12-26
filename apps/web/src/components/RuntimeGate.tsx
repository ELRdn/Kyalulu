import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { apiFetch } from '../lib/transport';
import Button from './ui/Button';
import './connection.css';
import { activeRemote, connectionScope } from '../lib/remoteStore';
import CloudRouteChoice from './CloudRouteChoice';
import { setCloud, setCloudOwner } from '../lib/cloud';
import { refreshAccountProfile } from '../lib/accountProfile';
import { useLocation, useNavigate } from 'react-router-dom';
import { isCloud } from '../lib/cloudMode';
import { loginPath } from '../lib/cloudGuest';
import { rememberOwner, clearDeviceOwner, useLanguage } from '../lib/appContext';
import { friendlyMessage } from '../lib/errors';
import { ExecutionPicker } from './UnifiedEntry';
import type { OnlineRouteGroup } from '../lib/onlineRoutes';

const ConnectionSettings = lazy(() => import('./ConnectionSettings'));

type Access = { remote_mode: boolean; authenticated: boolean; administrative?: boolean; device_name?: string;
  cloud_mode?: boolean; onlineRoutes?: ReadonlySet<OnlineRouteGroup> };
const AccessContext = createContext<Access>({ remote_mode: false, authenticated: true });
export const useRuntimeAccess = () => useContext(AccessContext);
export function useAdministrative() { const access = useRuntimeAccess(); return access.administrative ?? !access.remote_mode; }

async function readResponse(response: Response) {
  if (response.status === 204) return {};
  const body = await response.json();
  const errors: Record<string, string> = {
    invalid_pair_code: '登録コードが違うか、有効期限が切れています。サーバーで新しいコードを発行してください。',
    pair_code_locked: '登録コードが無効になりました。サーバーで新しいコードを発行してください。',
    device_limit: '登録できる端末数の上限に達しました。サーバーで不要な端末を解除してください。',
    invalid_pairing_code: '登録コードが違うか、有効期限が切れています。サーバーで新しいコードを発行してください。',
    pair_invalid: '登録コードが違うか、有効期限が切れています。サーバーで新しいコードを発行してください。',
    pair_rate_limited: '試行回数が多すぎます。1分ほど待ってから再試行してください。',
    pair_locked: '登録コードが無効になりました。サーバーで新しいコードを発行してください。',
    invalid_device_name: '端末の名前を確認してください。',
    authentication_required: '端末を登録してください。',
  };
  if (!response.ok) throw new Error(errors[body.code] || (response.status === 422 ? '8桁の登録コードと端末の名前を確認してください。' : `接続を確認して再試行してください（HTTP ${response.status}）。`));
  return body;
}

export default function RuntimeGate({ children, pending, takeInitialStatus, onInitialCloudAccess }: {
  children: ReactNode; pending?: ReactNode;
  takeInitialStatus?: () => Promise<Response | undefined> | undefined;
  onInitialCloudAccess?: () => void;
}) {
  const language=useLanguage(),en=language==='en';
  const route = useLocation();
  const navigate = useNavigate();
  const returnRoute = useRef(route.pathname + route.search);
  returnRoute.current = route.pathname + route.search;
  const [access, setAccess] = useState<Access | null>(null);
  const delivery = useRef<Set<OnlineRouteGroup> | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('Android');
  const mounted = useRef(false);
  const epoch = useRef(0);
  const initialCloudAccess = useRef(onInitialCloudAccess);
  initialCloudAccess.current = onInitialCloudAccess;
  const check = useCallback(async (initial?: Promise<Response | undefined>, startInitialReads = false) => {
    const attempt = ++epoch.current;
    setBusy(true);
    try {
      const response = (initial && await initial) ?? await apiFetch('/api/mobile/status', { signal: AbortSignal.timeout(10000) });
      const result = await readResponse(response);
      if (typeof result.remote_mode !== 'boolean' || typeof result.authenticated !== 'boolean') throw new Error('サーバーの応答を確認できません。Kyaluluのバージョンを確認してください。');
      if (!mounted.current || attempt!==epoch.current) return;
      if (result.cloud_mode && result.authenticated && (typeof result.owner_scope !== 'string' || !result.owner_scope.trim())) {
        setCloudOwner(''); setAccess(null);
        throw new Error('アカウントを確認できません。もう一度接続してください。');
      }
      setCloud(result.cloud_mode === true);
      setCloudOwner(result.authenticated && typeof result.owner_scope === 'string' ? result.owner_scope : '');
      if (result.cloud_mode && result.authenticated) rememberOwner(result.owner_scope);
      else if (result.cloud_mode) clearDeviceOwner();
      if (result.cloud_mode && result.authenticated) void refreshAccountProfile();
      if (mounted.current && attempt === epoch.current) {
        // Pin delivery for the life of the app shell, including focus/reconnect checks.
        if (delivery.current === null && result.cloud_mode === true) {
          delivery.current = new Set();
          if (response.headers.get('X-Kyalulu-Next-Chats') === '1') delivery.current.add('chats');
          if (response.headers.get('X-Kyalulu-Next-Pages') === '1') delivery.current.add('pages');
          if (response.headers.get('X-Kyalulu-Next-Browse') === '1') delivery.current.add('browse');
          if (response.headers.get('X-Kyalulu-Next-Entry') === '1') delivery.current.add('entry');
        }
        if (startInitialReads && result.cloud_mode === true && result.authenticated) initialCloudAccess.current?.();
        setAccess({ ...result, onlineRoutes: result.cloud_mode ? delivery.current : undefined });
        setError('');
      }
    } catch {
      if (mounted.current && attempt === epoch.current) setError('サーバーに接続できません。PC・サーバーの起動とネットワークを確認してください。');
    } finally { if (mounted.current && attempt === epoch.current) setBusy(false); }
  }, []);
  useEffect(() => {
    mounted.current = true;
    void check(takeInitialStatus?.(), true);
    const required = () => {
      if (isCloud()) clearDeviceOwner();
      ++epoch.current; setCloudOwner(''); setBusy(false);
      setAccess(previous=>({...previous, remote_mode: previous?.remote_mode ?? true, authenticated: false}));
      setError('認証の有効期限が切れました。もう一度ログインしてください。');
      if (isCloud()) navigate(loginPath(returnRoute.current));
    };
    const online = () => { void check(); };
    const visible = () => { if (document.visibilityState === 'visible') void check(); };
    window.addEventListener('kyalulu-auth-required', required);
    window.addEventListener('online', online);
    window.addEventListener('focus', online);
    document.addEventListener('visibilitychange', visible);
    return () => { mounted.current = false; ++epoch.current; window.removeEventListener('kyalulu-auth-required', required); window.removeEventListener('online', online); window.removeEventListener('focus', online); document.removeEventListener('visibilitychange', visible); };
  }, [check, navigate, takeInitialStatus]);
  const pair = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      await readResponse(await apiFetch('/api/mobile/pair', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code.trim(), name: name.trim() }), signal: AbortSignal.timeout(15000) }));
      setCode(''); await check();
    } catch (error) { setError(error instanceof Error ? error.message : '端末を登録できませんでした。'); }
    finally { setBusy(false); }
  };
  if (access?.cloud_mode) return <AccessContext.Provider key={connectionScope()} value={access}><CloudRouteChoice authenticated={access.authenticated}>{children}</CloudRouteChoice></AccessContext.Provider>;
  if (access?.authenticated) return <AccessContext.Provider key={connectionScope()} value={access}>{children}</AccessContext.Provider>;
  if (!access && busy && !error && pending != null) return <>{pending}</>;
  return <main className="k-connect-screen"><div className="k-connect-screen__body">
    <div className="k-connect-screen__brand">Kyalulu ✦</div><ExecutionPicker/>
    <h1>{access ? (en?'Your conversations on this device.':'いつもの会話を、この端末で。') : (en?'Connect to the conversation server':'会話のサーバーに接続')}</h1>
    <p className="k-connect-screen__intro">{access ? (en?'Enter the registration code issued by the server to connect this device.':'サーバーで発行した登録コードを入力して、この端末をつなぎます。') : (en?'Checking the server that stores your characters, conversations and memories.':'キャラ・会話・記憶を保管しているサーバーを確認しています。')}</p>
    <section className="k-connection" aria-label={en?'Device registration':'端末登録'}>
      <p>{en?'Destination: ':'接続先：'}{location.host || (en?'This PC':'このPC')}</p>
      {error && <p role="alert">{friendlyMessage(error,language)}</p>}
      {access && <form onSubmit={pair} className="k-connection__form">
        <label>{en?'Device name':'端末の名前'}<input value={name} maxLength={80} onChange={e => setName(e.target.value)} required autoComplete="off" /></label>
        <label>{en?'Registration code':'登録コード'}<input value={code} onChange={e => setCode(e.target.value.replace(/[^0-9]/g, ''))} required minLength={8} maxLength={8} pattern="[0-9]{8}" inputMode="numeric" autoComplete="one-time-code" autoCapitalize="none" autoCorrect="off" spellCheck={false} /></label>
        <Button type="submit" disabled={busy}>{busy ? (en?'Checking…':'確認中…') : (en?'Register this device':'この端末を登録')}</Button>
      </form>}
      {!access && <Button type="button" onClick={() => void check()} disabled={busy}>{busy ? (en?'Checking connection…':'接続を確認中…') : (en?'Retry connection':'もう一度接続する')}</Button>}
    </section>
    {!busy && <Suspense fallback={<p role="status">{en ? 'Loading connection settings…' : '接続設定を読み込んでいます…'}</p>}>
      <ConnectionSettings />
    </Suspense>}
  </div></main>;
}

export function DeviceRegistration() {
  const language=useLanguage(),en=language==='en';
  const access = useRuntimeAccess();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!access.remote_mode || activeRemote()) return null;
  const logout = async () => {
    setBusy(true);
    try {
      await readResponse(await apiFetch('/api/mobile/logout', { method: 'POST', signal: AbortSignal.timeout(10000) }));
      window.dispatchEvent(new Event('kyalulu-auth-required'));
    } catch { setError('登録を解除できませんでした。接続を確認して再試行してください。'); }
    finally { setBusy(false); }
  };
  return <section className="k-connection"><h2>{en?'This device’s registration':'この端末の登録'}</h2><p>{en?`Connected as ${access.device_name || 'a registered device'}. Revoking registration removes this device’s access to server conversations. Drafts saved on this device are retained.`:`${access.device_name || '登録済みの端末'}から接続しています。登録を解除すると、この端末からサーバーの会話にアクセスできなくなります。端末に保存した下書きは残ります。`}</p>
    <Button type="button" variant="secondary" disabled={busy} onClick={() => void logout()}>{en?'Revoke this device’s registration':'この端末の登録を解除'}</Button>{error && <p role="alert">{friendlyMessage(error,language)}</p>}
  </section>;
}
