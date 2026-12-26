import { preferences, type Language } from './appContext';

export type FriendlyError = {
  message: string;
  action?: { label: string; to: string };
  /** チャット欄でそのまま実行できるスラッシュコマンド。 */
  command?: { label: string; input: string };
};

const knownEnglish: Record<string, string> = {
  '32MiB以下の媒体を選んでください。': 'Choose media up to 32 MiB.',
  'WAV音声・MP4動画を選んでください。': 'Choose WAV audio or MP4 video.',
  '未対応のブラウザー取得先です。': 'This browser download source is not supported.',
  '配布元がこの形式・利用条件での取得を許可していません。': 'The source does not allow downloads with this format or these usage terms.',
  '公開コンテンツが見つかりません。': 'Public content was not found.',
  '配布元の取得制限です。時間を置いて再試行してください。': 'The source has limited downloads. Wait before trying again.',
  'ファイルが32 MiBを超えています。': 'The file exceeds 32 MiB.',
  '取得データがありません。': 'No download data was received.',
  '下書きの保存データを読み込めません。送信を停止しています。': 'The saved draft could not be read. Sending is blocked.',
  '下書きを端末に保存できませんでした。': 'The draft could not be saved on this device.',
  '前の送信結果を確認しています。': 'The previous send result is being checked.',
  '送信IDが変わったため確認を中断しました。': 'The send ID changed, so reconciliation stopped.',
  '送信結果のIDが一致しません。': 'The send-result IDs do not match.',
  '送信結果をまだ確認できません。': 'The send result cannot be verified yet.',
  '履歴への保存結果を確認できません。': 'Saving to history could not be verified.',
  '保存された返信を履歴で確認できません。': 'The saved reply could not be verified in history.',
  '端末の送信下書きを消去できません。': 'The send draft on this device could not be erased.',
  'アカウントの保存内容を確認できませんでした。': 'The saved account data could not be verified.',
  '同期の途中でつまずいちゃった…接続を確認して、もう一度試してね': 'Your account could not be synced. Check your connection and try again.',
  'アカウントを保存できませんでした。': 'Your account could not be saved.',
  '接続先を保存できませんでした。ブラウザーの保存容量と設定を確認してください。': 'The destination could not be saved. Check browser storage space and settings.',
  '保存された接続先が無効です。削除して登録し直してください。': 'The saved destination is invalid. Remove it and register it again.',
  'アドレスを確認してください。': 'Check the address.',
  'スマホから接続するサーバーにはHTTPSのアドレスを指定してください。': 'Use an HTTPS address for a server accessed from your phone.',
  '認証情報やパスを含まないアドレスを指定してください（例：https://my-pc.example.ts.net）。': 'Use an address without credentials or a path (e.g. https://my-pc.example.ts.net).',
  '登録した接続先を読み込めません。': 'Registered destinations could not be loaded.',
  '端末鍵を削除できません。': 'The key on this device could not be removed.',
  '端末鍵を保存できません。ブラウザーの保存設定を確認してください。': 'Device keys could not be saved. Check browser storage settings.',
  '端末登録を保存できませんでした。': 'Device registration could not be saved.',
  '接続先の端末鍵が見つかりません。PCから再登録してください。': 'The destination’s device key was not found. Register again from the PC.',
  '中継サーバーのアドレスが無効です。': 'The relay server address is invalid.',
  'このアプリに対応しない中継サーバーです。': 'This relay server is not configured for this app.',
  'Remote用の中継サーバーが設定されていません。': 'A relay server has not been configured for Remote.',
  '登録用QRが無効です。': 'The registration QR code is invalid.',
  '登録用QRの期限が切れているか、内容が無効です。PCで発行し直してください。': 'The registration QR code is expired or invalid. Issue a new one on the PC.',
  '端末鍵が無効です。再登録してください。': 'The device key is invalid. Register again.',
  '接続は終了しています。': 'The connection has ended.',
  'PCとの接続を確認してください。': 'Check the connection to your PC.',
  'PCへの接続・承認がタイムアウトしました。': 'Connecting to or approving the PC timed out.',
  'PCに接続できません。起動状態と端末登録を確認してください。': 'Could not connect to the PC. Check that it is running and this device is registered.',
  'PCへの接続を確認できません。PC側の登録解除も確認してください。': 'The PC connection could not be verified. Check whether this device was revoked on the PC.',
  '通信が混雑しています。': 'The connection is busy. Try again shortly.',
  '接続が変わりました。': 'The connection changed.',
  '接続を更新しています。': 'The connection is being refreshed.',
  '接続先を選んでください。': 'Choose a destination.',
  '登録用QRの期限が切れました。': 'The registration QR code expired.',
  '登録用QRを使用できません。PCで発行し直してください。': 'The registration QR code cannot be used. Issue a new one on the PC.',
  '接続先が登録用QRと一致しません。': 'The destination does not match the registration QR code.',
  '登録に失敗しました。': 'Registration failed.',
  '登録コードが違うか、有効期限が切れています。サーバーで新しいコードを発行してください。': 'The registration code is incorrect or expired. Issue a new code on the server.',
  '登録コードが無効になりました。サーバーで新しいコードを発行してください。': 'The registration code is locked. Issue a new code on the server.',
  '登録できる端末数の上限に達しました。サーバーで不要な端末を解除してください。': 'The device limit was reached. Revoke unused devices on the server.',
  '試行回数が多すぎます。1分ほど待ってから再試行してください。': 'Too many attempts. Wait about a minute before trying again.',
  '端末の名前を確認してください。': 'Check the device name.',
  '端末を登録してください。': 'Register this device.',
  '8桁の登録コードと端末の名前を確認してください。': 'Check the eight-digit registration code and device name.',
  'サーバーに接続できません。PC・サーバーの起動とネットワークを確認してください。': 'Could not connect to the server. Check the network and that your PC and server are running.',
  '認証の有効期限が切れました。もう一度ログインしてください。': 'Authentication expired. Sign in again.',
  '端末を登録できませんでした。': 'This device could not be registered.',
  '登録を解除できませんでした。接続を確認して再試行してください。': 'Registration could not be revoked. Check the connection and try again.',
  '登場人物・RPGルールを確認してください。': 'Check the cast and RPG rules.',
  '100KB以下の設定ファイルを選んでください。': 'Choose a settings file no larger than 100 KB.',
  'ペルソナのKyalulu設定ファイルを選んでください。': 'Choose a Kyalulu persona settings file.',
  '世界観のKyalulu設定ファイルを選んでください。': 'Choose a Kyalulu world settings file.',
  '設定ファイルの形式が正しくありません。': 'The settings file format is invalid.',
  '登場人物は12人までです。': 'The cast is limited to 12 characters.',
  'アカウントを確認できないため、一時下書きを保存できません。ログイン状態を確認してください。': 'Your account could not be verified, so the temporary draft cannot be saved. Check your login status.',
  'アカウントを確認できないため、一時下書きを保存できません。': 'Your account could not be verified, so the temporary draft cannot be saved.',
  '一時下書きを保存できませんでした。画面を閉じずに再試行するか、内容を保存してください。': 'The temporary draft could not be saved. Keep this screen open and retry, or save the content.',
  '保存できなかった…書いた内容はこの画面に残ってるよ': 'The temporary draft could not be saved. Your input remains on this screen.',
  '一時下書きを保存できませんでした。画面を閉じずに再試行してください。': 'The temporary draft could not be saved. Keep this screen open and try again.',
};
const erasedCleanupPrefix = 'サーバーの会話データは消去しましたが、この端末の下書き・返信履歴の消去を確認できません。';
const uncertainSaveSuffix = ' この下書きと保存IDは残っています。内容を変えずに再保存すると同じ保存IDで結果を確認します。内容を変える前にライブラリの保存結果を確認してください。';

/** API・ネットワーク由来のエラーを、表示言語と次の操作に合わせて説明する。 */
export function friendlyError(raw: unknown, language: Language = typeof window === 'undefined' ? 'ja' : preferences().language): FriendlyError {
  const en = language === 'en';
  const text = String(raw ?? "").replace(/^(Type)?Error:\s*/, "").trim();
  if (text === 'generation_rate_limited') return { message: en
    ? 'You’ve reached the short-term message limit. Wait a moment and check the send result before trying again.'
    : '短時間に送れるメッセージの上限に達しました。少し待ってから、送信結果を確認してください。' };
  if (text === 'quote_rate_limited') return { message: en
    ? 'Too many cost estimates were requested. Wait a moment before requesting another estimate.'
    : '短時間に見積もりを依頼できる回数の上限に達しました。少し待ってからもう一度お試しください。' };
  if (text === 'generation_queue_full') return { message: en
    ? 'The reply queue is full. Wait a moment and check the send result.'
    : '返信のリクエストが混み合っています。少し待ってから、送信結果を確認してください。' };
  if (text.endsWith(uncertainSaveSuffix)) return { message: friendlyError(text.slice(0,-uncertainSaveSuffix.length),language).message + (en
    ? ' This draft and its save ID are retained. Saving again without changes checks the result using the same ID. Check the saved library result before changing the content.' : uncertainSaveSuffix) };
  if (text.startsWith(erasedCleanupPrefix)) {
    const detail = text.slice(erasedCleanupPrefix.length).replace(/^(Type)?Error:\s*/, '');
    return { message: en ? 'Server conversation data was erased, but cleanup of the draft and reply history on this device could not be verified. ' + (knownEnglish[detail] ?? detail) : text };
  }
  if (en && knownEnglish[text]) return { message: knownEnglish[text] };
  const capabilityFailure = text.match(/^機能情報の取得に失敗しました \(HTTP (\d{3})\)$/);
  if (capabilityFailure) return { message: en ? `Could not retrieve feature information (HTTP ${capabilityFailure[1]})` : text };
  const generationCheck = text.match(/^送信結果の確認に失敗しました \(HTTP (\d{3})\)$/);
  if (generationCheck) return { message: en ? `Could not check the send result (HTTP ${generationCheck[1]}).` : text };
  if (text === 'generation_id belongs to a different session') return { message: en ? 'This send ID belongs to another chat. Check its result in the original chat.' : 'この送信IDは別の会話に紐づいています。元の会話で結果を確認してください。' };
  if (text === 'Stop generation and confirm its saved result before switching.') return { message: en ? text : '生成を停止し、保存結果を確認してから切り替えてください。' };
  if (text === 'Already imported; select an existing item or explicitly copy') return { message: en ? text : '取り込み済みです。既存の項目を選ぶか、新しい項目として複製することを確認してください。' };
  if (text === 'Content rating must be selected before saving this URL import') return { message: en ? text : '保存前に取り込み内容を確認し、内容区分を選んでください。' };
  if (text === 'Saved memory history is invalid') return { message: en ? text : '保存された記憶の履歴が不正です。' };
  if (text === 'Memory identity is ambiguous; use a separate conversation copy') return { message: en ? text : '記憶の識別情報が曖昧です。会話を別のコピーにして利用してください。' };
  if (text === 'Memory must have 1-200 characters') return { message: en ? text : '記憶は1〜200文字で入力してください。' };
  if (text === 'Invalid memory type') return { message: en ? text : '記憶の種類が不正です。' };
  if (text === 'Invalid memory source') return { message: en ? text : '記憶の出典が不正です。' };
  if (text === 'Memory source does not match this conversation' || text === 'source session memory scope does not match request scope') return { message: en ? text : '記憶の保存範囲と出典の会話が一致しません。' };
  if (text === 'Memory source session not found' || text === 'source session not found') return { message: en ? text : '出典の会話が見つかりません。' };
  if (text === 'source session was deleted') return { message: en ? text : '出典の会話は完全消去されています。' };
  if (text === 'stop generation before creating memories') return { message: en ? text : '記憶を追加する前に生成を停止してください。' };
  if (text === 'Choose whether memory is enabled') return { message: en ? text : '記憶を有効にするか選んでください。' };
  if (text === 'Stop generation before editing') return { message: en ? text : '編集する前に生成を停止してください。' };
  if (text === 'stop_generation_before_editing') return { message: en ? 'Wait for the reply to finish, then try again.' : '応答の生成が終わってから、もう一度お試しください。' };
  if (text === 'Stop generation and confirm its saved result before receiving conversation deletions') return { message: en ? text : '生成を停止して保存結果を確認すると、削除の同期を続けられます。' };
  if (text === 'Web Locks are required for on-device generation') return { message: en ? text : '安全に端末内で生成するため、Web Locksに対応したブラウザーで開いてください。' };
  if (text === 'A generation is already running in another tab') return { message: en ? text : '別のタブで生成中です。完了するか、そのタブで停止してから送信してください。' };
  if (text === 'Generation is running in another tab; stop it there') return { message: en ? text : '別のタブで生成中です。そのタブで停止してください。' };
  if (text === 'Reconcile the pending generation before sending again') return { message: en ? text : '前の送信結果を確認してから、もう一度送信してください。' };
  if (text === 'Pending generation changed; reload before recovery') return { message: en ? text : '未完了の生成記録が変わりました。再読込して保存結果を確認してください。' };
  if (text === 'Close the original app tabs and confirm the saved result before recovering this older generation') return { message: en ? text : '元のタブで保存結果を確認し、旧アプリのタブをすべて閉じてから復旧を確認してください。' };
  if (text === 'On-device memories remain isolated to their conversation') return { message: en ? text : '端末内の記憶は、その会話内だけで保持されます。' };
  if (text === 'Device save/read failed; original data retained / 保存・読込に失敗しました。原本は保持されています') return { message: localTransferMessage(text,language) };
  const connectionCheck = text.match(/^接続を確認して再試行してください（HTTP (\d{3})）。$/);
  if (connectionCheck) return { message: en ? `Check the connection and try again (HTTP ${connectionCheck[1]}).` : text };
  const hubStatus = text.match(/^配布元のエラー（HTTP (\d{3})）$/);
  if (hubStatus) return { message: en ? `Source error (HTTP ${hubStatus[1]})` : text };
  const status = typeof raw === 'object' && raw !== null && 'status' in raw ? raw.status : undefined;
  if (/history.*revision|summary.*revision|context_conflict|summary_conflict/i.test(text)) return { message: (en ? "The conversation or summary changed in another operation. Reload and review the latest version before trying again." : '会話または要約が別の操作で更新されました。再読込して内容を確認してから、もう一度操作してください。') };
  if (/community_awaiting_acceptance/.test(text)) return { message: (en ? "Public works and community features are not available on this connection yet." : 'この接続先の公開作品・交流は未提供です。') };
  if (/transfer_source_changed_restart_download/.test(text)) return { message: (en ? "The conversation was updated or deleted, so the previous transfer stopped. Cancel that transfer and start again with the latest data." : '会話データが更新・削除されたため、以前の転送を停止しました。転送を取り消し、最新のデータでやり直してください。') };
  if (/generation_context_changed/.test(text)) return { message: (en ? "The conversation was deleted while preparing generation. Reload and review a new quote before sending. No K-Credits were charged." : '生成の準備中に会話データが削除されました。再読込して、新しい見積りを確認してから送信してください。K-Creditsの消費は0です。') };
  if (/login_cancelled/.test(text)) return {message:(en ? "Login was canceled. You can try again with Google or email." : 'ログインをキャンセルしました。もう一度Googleまたはメールでログインできます。')};
  if (/authentication_not_configured|legal_publication_pending/.test(text)) return {message:(en ? "Login is not available in this environment yet." : 'この環境のログインは準備中です。')};
  if (/profile_conflict/.test(text)) return {message:(en ? "Changes were made on another device. The latest version has been loaded. Review the changes before saving again." : '別の端末で変更されました。最新の内容を読み込みました。変更内容を確認して、もう一度保存してください。')};
  if (/invalid_display_name/.test(text)) return {message:(en ? "Enter a display name of 1–80 characters without line breaks." : '表示名は1〜80文字で、改行を含めずに入力してください。')};
  if (/profile_item_limit/.test(text)) return {message:(en ? "You have reached the saved-item limit. Remove items you no longer need." : '保存できる項目の上限に達しました。不要な項目を解除してください。')};
  if (/account_not_allowed/.test(text)) return {message:(en ? "Sign in with an account invited to this test." : 'テストに招待したアカウントでログインしてください。')};
  if (/cloud_residence_country_required/.test(text)) return {message:(en ? "Choose your country of residence. This beta is available in Japan and the United States." : '居住国を選択してください。このベータの提供地域は日本と米国です。')};
  if (/terms_consent_required/.test(text)) return {message:(en ? "Review and accept the terms, privacy policy, eligibility conditions and data destinations." : '利用条件を含む規約・プライバシーポリシーとデータ送信先を確認し、同意してください。')};
  if (/authentication_flow_expired/.test(text)) return {message:(en ? "The login link expired. Start login again in the same browser." : 'このリンク、期限が切れちゃったみたい…同じブラウザでもう一度ログインしてね')};
  if (/authentication_failed|authentication_unavailable|verified_email_required/.test(text)) return {message:(en ? "Login could not be verified. Try again with a verified Google account or email." : 'ログインできなかったみたい…確認済みのGoogleアカウントかメールで、もう一度試してね')};
  if (/insufficient_credits/.test(text)) return {message:(en ? "You do not have enough K-Credits to cover the conversation input cost. Check your balance or shorten the input." : 'K-Creditsがちょっと足りないみたい…入力料金に届かないので、残高を確認するか、会話の入力を短くしてね')};
  if (/operator_budget_exhausted/.test(text)) return {message:(en ? "Generation is stopped because the operator API budget is exhausted or cost information is invalid. Sending may be unavailable even with K-Credits remaining." : '運営側のAPI予算が上限に達したか、料金情報に問題があるため生成を停止しています。K-Credits残高があっても送信できない場合があります。')};
  if (/cloud_registration_capacity_reached/.test(text)) return {message:(en ? "Registration capacity has been reached. Existing accounts can still sign in. Free Core is available locally." : '今回の新規受付枠に達しました。既存のアカウントは引き続きログインできます。無料Coreはローカルで利用できます。')};
  if (/provider_consent_renewal_required/.test(text)) return {message:(en ? "The provider disclosure changed. Sign in again and review consent for data destinations." : '接続先の説明が更新されました。再ログインして、データ送信先への同意を確認してください。')};
  if (/provider_retention_approval_required/.test(text)) return {message:(en ? "Approval of provider input retention is required. This route stays closed until review is complete." : '提供元による入力保存への承認が必要です。確認が終わるまで、この経路には送信できません。')};
  if (/provider_endpoint_unavailable/.test(text)) return {message:(en ? "This provider endpoint is currently unavailable." : 'この提供元の接続先は現在利用できません。')};
  if (/provider_privacy_unverified/.test(text)) return {message:(en ? "The provider retention and training-use terms are under review. Sending stays unavailable until review is complete." : '提供元の保存・学習利用条件を確認中です。確認が終わるまで送信できません。')};
  if (/provider_terms_unverified/.test(text)) return {message:(en ? "The provider terms, including training use and international transfers, have not been verified. Sending stays unavailable until review is complete." : '提供元の学習利用・国外移転などの利用条件を確認できていません。確認が終わるまで送信できません。')};
  if (/model_catalog_unverified/.test(text)) return {message:(en ? "This model has not been verified in the public provider catalog." : '公開カタログでこのモデルの提供を確認できていません。')};
  if (/cloud_route_not_available/.test(text)) return {message:(en ? "This conversation model is unavailable in this environment." : 'この環境ではこの会話モデルを利用できません。')};
  if (/provider_key_not_configured/.test(text)) return {message:(en ? "The provider connection has not been configured." : '提供元への接続設定が準備されていません。')};
  if (/opencode_go_hosting_permission_required|opencode_go_cost_attribution_not_accepted|openrouter_not_accepted|openrouter_migration_not_accepted|inference_awaiting_acceptance|safety_not_configured/.test(text)) return {message:(en ? "Cloud generation is not available yet. You can view, delete and export existing data." : 'クラウドの生成は準備中です。現在のデータは閲覧・削除・エクスポートできます。')};
  if (/provider_auth_failed/.test(text)) return {message:(en ? "The provider refused the connection, so no reply was generated. No K-Credits were charged. Please try again later." : '提供元への接続が拒否されたため、返事を作れませんでした。K-Creditsは消費していません。時間をおいて試してください。')};
  if (/provider_usage_unavailable/.test(text)) return {message:(en ? "The generation cost could not be verified, so the result was not saved. No K-Credits were charged." : '生成料金を確認できなかったため、保存せず終了しました。K-Creditsの消費は0です。')};
  if (/provider_rate_limited|HTTP\s+429\b/.test(text) || status === 429) return {message:(en ? "The selected provider rate limit prevented generation. Wait before retrying, or choose another conversation model. Failed generation charged no K-Credits." : 'ちょっと急ぎすぎたかも…提供元の利用制限にかかったので、時間を置いて再試行するか、別の会話モデルを選んでね。失敗した生成のK-Creditsの消費は0です。')};
  if (/cloud_sfw_only/.test(text)) return {message:(en ? "Cloud storage and generation currently support general-audience content only. Review what you are sending." : 'クラウドではSFWの内容のみ保存・生成できます。送信内容を確認してください。')};
  if (/allow_nsfw|NSFW execution/i.test(text)) {
    return { message: (en ? "Adult conversations require enabling adult content in your profile." : "成人向けの会話は、プロフィールで成人向けコンテンツを有効にすると楽しめます。"), action: { label: (en ? "Open settings" : "設定をひらく"), to: "/profile#adult" } };
  }
  const notLoaded = text.match(/model_not_loaded \[(?:le:)?(le\/[^\]\s]+)\]/);
  if (notLoaded) {
    return {
      message: (en ? `“${notLoaded[1]}” is not loaded yet. Load it to start a conversation.` : `「${notLoaded[1]}」はまだ読み込まれていません。ロードすると会話できます。`),
      command: { label: (en ? "Load model" : "ロードする"), input: `/le load ${notLoaded[1]}` }
    };
  }
  if (/le_unavailable|LE unavailable|LE token not found/i.test(text)) {
    return { message: (en ? "Could not connect to the local engine (LE). Check that LE is running." : "ローカルエンジン（LE）に接続できませんでした。LE が起動しているか確認してね。"), action: { label: (en ? "Diagnose connection" : "接続を診断"), to: "/status" } };
  }
  if (/ConnectError|ConnectTimeout|Connection refused|ECONNREFUSED|All connection attempts failed|provider.*(offline|unavailable)/i.test(text)) {
    return { message: (en ? "Could not connect to the AI. Check the conversation engine connection." : "AIにつながりませんでした。会話エンジンの接続を確認してね。"), action: { label: (en ? "Check connection" : "接続を確認"), to: "/studio" } };
  }
  if (/HTTPStatusError|model .*not found|Generation failed/i.test(text)) {
    return { message: (en ? "The AI could not respond. Choosing another conversation engine may help." : "AIがうまく応答できませんでした。別の会話エンジンを選ぶと解決することがあります。"), action: { label: (en ? "Choose an engine" : "エンジンを選ぶ"), to: "/studio" } };
  }
  if (/Failed to fetch|NetworkError|Load failed/i.test(text)) {
    return { message: (en ? "Could not connect to the server. Check your network and that the app is running, then try again." : "うまくつながらないみたい…ネットワークやアプリの起動状態を確認して、もう一度試してね") };
  }
  if (/timed? ?out|Timeout/i.test(text)) {
    return { message: (en ? "The response timed out. Wait a little before sending again." : "応答に時間がかかりすぎたみたい。少し待ってから、もう一度送ってみてね。") };
  }
  if (/cloud_unavailable|HTTP 5\d\d|Internal Server Error/i.test(text)) {
    return { message: (en ? "A server error occurred. Wait a little before trying again." : "サーバーでエラーが起きました。少し待ってから、もう一度試してね。") };
  }
  if (/HTTP 404|not found/i.test(text)) {
    return { message: (en ? "This could not be found. It may have been deleted or moved to another URL." : "見つかりませんでした。削除されたか、URLが変わった可能性があります。") };
  }
  if (status === 401 || /HTTP 401|authentication_required/.test(text)) return { message: (en ? "Your login expired or authentication is required. Sign in again." : 'しばらく会えなかったから、もう一度ログインしてね。会話は消えていません。') };
  if (status === 403 || /HTTP 403/.test(text)) return { message: (en ? "You do not have permission to view or change this content. Check the account and eligibility conditions." : 'この内容を表示・操作する権限がありません。ログイン先と利用条件を確認してください。') };
  if (/^[a-z][a-z0-9]*(?:_[a-z0-9]+)+$/.test(text)) return { message: (en ? "This action is currently unavailable. Check the eligibility conditions for this connection." : 'この操作は現在利用できません。接続先の利用条件を確認してください。') };
  return { message: text || (en ? "The action could not be completed. Please try again." : "うまくいきませんでした。もう一度試してね。") };
}

export function friendlyMessage(raw: unknown, language?: Language): string {
  return friendlyError(raw, language).message;
}

const localTransferMessages:Record<string,[string,string]>={
  'Account changed':['アカウントが切り替わりました。','The account changed.'],
  'Account changed / アカウントが切り替わりました':['アカウントが切り替わりました。','The account changed.'],
  'Allow popups or use a file below.':['ポップアップを許可するか、下のファイル方式を利用してください。','Allow popups or use a file below.'],
  'Reconnect to transfer models / モデル転送には再接続してください':['モデル転送には再接続してください。','Reconnect to transfer models.'],
  'Close other app tabs and reload to upgrade device storage / 他のタブを閉じて再読み込みしてください':['端末の保存領域を更新するため、他のアプリのタブを閉じて再読み込みしてください。','Close other app tabs and reload to upgrade device storage.'],
  'Cannot open device storage; use a v3-compatible client / v3対応のアプリで保存領域を開いてください':['端末の保存領域を開けません。v3対応のアプリを利用してください。','Cannot open device storage. Use a v3-compatible app.'],
  'Device save/read failed; original data retained / 保存・読込に失敗しました。原本は保持されています':['保存・読込に失敗しました。原本は保持されています。','Device save/read failed. Original data is retained.'],
  '40 MiB limit':['移行ファイルは40 MiB以下にしてください。','Choose a migration file up to 40 MiB.'],
  'Migration exceeds 40 MiB':['移行ファイルは40 MiB以下にしてください。','Choose a migration file up to 40 MiB.'],
  'Unsupported migration format':['未対応の移行ファイル形式です。','This migration file format is not supported.'],
  'Migration size or SHA-256 mismatch':['移行データのサイズまたはSHA-256が一致しません。','The migration data size or SHA-256 does not match.'],
  'Invalid migration manifest / 移行情報が不正です':['移行情報が不正です。','The migration manifest is invalid.'],
  'Migration reply out of order':['移行の応答順序が一致しません。','Migration replies arrived out of order.'],
  'Invalid migration reply':['移行の応答が不正です。','The migration reply is invalid.'],
  'Migration cancelled / 移行を中止しました':['移行を中止しました。','Migration was canceled.'],
  'Migration connection closed / 再接続してください':['移行の接続が終了しました。再接続してください。','The migration connection closed. Reconnect to continue.'],
  'Migration connection closed':['移行の接続が終了しました。','The migration connection closed.'],
  'Concurrent migration request':['別の移行要求を処理中です。','Another migration request is in progress.'],
  'Migration timed out / 移行元を開いて再接続してください':['移行がタイムアウトしました。移行元を開いて再接続してください。','Migration timed out. Open the source and reconnect.'],
  'Migration timed out / 移行元で転送を許可してください':['移行がタイムアウトしました。移行元で転送を許可してください。','Migration timed out. Allow transfer in the source window.'],
  'Migration send failed':['移行要求を送信できませんでした。','The migration request could not be sent.'],
  'Migration chunk size mismatch':['移行データの分割サイズが一致しません。','The migration chunk size does not match.'],
  'Migration SHA-256 mismatch':['移行データのSHA-256が一致しません。','The migration SHA-256 does not match.'],
  'Migration read failed / 元データを読み取れません。書き出し方式を利用してください。':['元データを読み取れません。書き出し方式を利用してください。','The source data could not be read. Export a migration file instead.'],
  'バックアップは32MiB以下にしてください。':['バックアップは32MiB以下にしてください。','Choose a backup up to 32 MiB.'],
  'Kyalulu Mobileのバックアップではありません。':['Kyalulu Mobileのバックアップではありません。','This is not a Kyalulu Mobile backup.'],
  'キャラIDが重複しています。':['キャラIDが重複しています。','Character IDs are duplicated.'],
  '会話データが不正です。':['会話データが不正です。','The conversation data is invalid.'],
  'メッセージが不正です。':['メッセージが不正です。','The message data is invalid.'],
  '不正なモデル登録':['不正なモデル登録','The model registration is invalid.'],
  '不正なモデルファイル':['不正なモデルファイル','The model file registration is invalid.'],
  'GGUFは2GiB未満の分割が必要です。':['GGUFは2GiB未満の分割が必要です。','GGUF shards must be smaller than 2 GiB.'],
  'このブラウザはモデルを保存するOPFSに対応していません。最新版のChromeまたはSafariで開いてください。':['このブラウザはモデルを保存するOPFSに対応していません。最新版のChromeまたはSafariで開いてください。','This browser does not support OPFS model storage. Open the latest Chrome or Safari.'],
  'Model files unavailable':['モデルファイルを利用できません。','Model files are unavailable.'],
  'Storage full / 端末の保存容量が不足しています':['端末の保存容量が不足しています。','Device storage is full.'],
  'Web Locks required / 対応ブラウザで開いてください':['Web Locksに対応したブラウザーで開いてください。','Open a browser that supports Web Locks.'],
  'このモデルの分割配布はまだ準備中です。':['このモデルの分割配布はまだ準備中です。','Sharded downloads for this model are not available yet.'],
  '端末の保存容量が不足しています。不要なモデルを削除してください。':['端末の保存容量が不足しています。不要なモデルを削除してください。','Device storage is full. Remove models you no longer need.'],
  'モデルのサイズが登録内容と異なります。':['モデルのサイズが登録内容と異なります。','The model size does not match its registration.'],
  'モデルのサイズまたはSHA-256が一致しません。再試行してください。':['モデルのサイズまたはSHA-256が一致しません。再試行してください。','The model size or SHA-256 does not match. Try again.'],
};

/** Translate only known local-transfer failures; preserve unknown diagnostics verbatim. */
export function localTransferMessage(raw:string,language:Language):string {
  const text=raw.replace(/^Error:\s*/, '');
  if(Object.hasOwn(localTransferMessages,text))return localTransferMessages[text][language==='en'?1:0];
  if(Object.hasOwn(knownEnglish,text))return language==='en'?knownEnglish[text]:text;
  const download=text.match(/^モデルの取得に失敗しました（HTTP (\d{3})）。$/);
  if(download)return language==='en'?`Could not download the model (HTTP ${download[1]}).`:text;
  return raw;
}
