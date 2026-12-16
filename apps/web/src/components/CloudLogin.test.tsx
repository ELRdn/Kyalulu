import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import CloudLogin from './CloudLogin';

const fixture=vi.hoisted(()=>({language:'en',states:[] as any[],refs:[] as {current:any}[],effects:[] as (()=>(()=>void)|void)[],
  unified:false,next:0,ref:0,request:vi.fn(),analytics:vi.fn(),navigate:vi.fn(),assign:vi.fn(),remember:vi.fn()}));
vi.mock('react',async original=>({...await original<typeof import('react')>(),
  useState:(initial:any)=>{const index=fixture.next++;if(fixture.states[index]===undefined)fixture.states[index]=typeof initial==='function'?initial():initial;return [fixture.states[index],(value:any)=>{fixture.states[index]=typeof value==='function'?value(fixture.states[index]):value;}];},
  useRef:(value:any)=>{const index=fixture.ref++;return fixture.refs[index]??(fixture.refs[index]={current:value});},
  useEffect:(effect:()=>void)=>{fixture.effects.push(effect);},
}));
vi.mock('react-router-dom',()=>({useNavigate:()=>fixture.navigate}));
vi.mock('../lib/cloud',()=>({cloudJson:fixture.request}));
vi.mock('../lib/analytics',()=>({analyticsConsent:fixture.analytics}));
vi.mock('../lib/cloudGuest',()=>({clearLoginReturn:vi.fn(),rememberLoginReturn:fixture.remember}));
vi.mock('../lib/appContext',()=>({isUnifiedEntry:()=>fixture.unified,useLanguage:()=>fixture.language,preferences:()=>({language:fixture.language}),
  savePreferences:(value:{language:string})=>{fixture.language=value.language;}}));

function find(tree:ReactNode,predicate:(node:ReactElement<any>)=>boolean):ReactElement<any>{
  for(const node of Children.toArray(tree)){
    if(!isValidElement<{children?:ReactNode}>(node))continue;
    if(predicate(node))return node;
    try{return find(node.props.children,predicate);}catch{}
  }
  throw Error('Missing login control');
}
function view(props:{characterName?:string}={}){fixture.next=fixture.ref=0;return CloudLogin({returnTo:'/chats/selected',...props});}
function submit(tree:ReactNode){find(tree,node=>node.type==='form').props.onSubmit({preventDefault:vi.fn()});}
function entry(tree:ReactNode,label:string){return find(tree,node=>node.props.role==='radio'&&node.props.children===label);}
function google(tree:ReactNode){return find(tree,node=>node.props.className==='k-cloud-login__provider');}
function analytics(tree:ReactNode){return find(find(tree,node=>node.type==='label'&&renderToStaticMarkup(node).includes('Share usage analytics')),node=>node.type==='input');}
beforeEach(()=>{
  vi.clearAllMocks();fixture.unified=false;fixture.language='en';fixture.refs=[];fixture.effects=[];
  fixture.states=['fixture@example.test',true,'JP',true,false,null,'deepseek',{provider:'deepseek',safety:{enabled:false}},
    '2026-10-03-provider-routing-v2-deepseek-direct-generation',true,false,true,0,['JP','GB']];
  vi.stubGlobal('location',{hash:'',assign:fixture.assign});
  vi.stubGlobal('localStorage',{getItem:()=> 'fixture-eligibility'});
});
afterEach(()=>vi.unstubAllGlobals());

it('renders both languages without changing the entered email, country or consent',()=>{
  let tree=view(),html=renderToStaticMarkup(tree);
  expect(html).toContain('Create an account to save your conversations');expect(html).toContain('DeepSeek V4.1 Flash');
  expect(html.replace('>日本語<','><')).not.toMatch(/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u);
  find(tree,node=>node.type==='select'&&node.props['aria-label']==='Language').props.onChange({target:{value:'ja'}});
  tree=view();html=renderToStaticMarkup(tree);expect(html).toContain('アカウントを作って会話を保存しよう');
  expect(find(tree,node=>node.type==='input'&&node.props.type==='email').props.value).toBe('fixture@example.test');
  expect(find(tree,node=>node.type==='select'&&node.props['aria-label']==='地域').props.value).toBe('JP');
  expect(fixture.states[1]).toBe(true);expect(fixture.request).not.toHaveBeenCalled();
});
it('shows sign-up and log-in as separate labelled entries in both languages',()=>{
  let tree=view(),html=renderToStaticMarkup(tree);
  expect(entry(tree,'Sign up').props['aria-checked']).toBe(true);expect(entry(tree,'Log in').props['aria-checked']).toBe(false);
  for(const text of ['Sign up with Google','Sign up with email','Send sign-up link','Open the link in the email to finish signing up.'])expect(html).toContain(text);
  entry(tree,'Log in').props.onClick();tree=view();html=renderToStaticMarkup(tree);
  expect(entry(tree,'Log in').props['aria-checked']).toBe(true);
  for(const text of ['Welcome back','Log in to pick up your saved conversations.','Log in with Google','Log in with email','Send login link'])expect(html).toContain(text);
  expect(html).not.toContain('Sign up with');
  expect(html.replace('>日本語<','><')).not.toMatch(/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u);
  expect(renderToStaticMarkup(view({characterName:'Mina'}))).toContain('Welcome back. Log in to continue with Mina');
  fixture.language='ja';tree=view();html=renderToStaticMarkup(tree);
  expect(entry(tree,'ログイン').props['aria-checked']).toBe(true);expect(entry(tree,'新規登録').props['aria-checked']).toBe(false);
  for(const text of ['おかえりなさい','Googleでログイン','メールでログイン','ログインリンクを送る','届いたメールのリンクを開くとログインできます。'])expect(html).toContain(text);
  expect(renderToStaticMarkup(view({characterName:'ミナ'}))).toContain('おかえりなさい。ミナとの会話を続けよう');
  entry(tree,'新規登録').props.onClick();tree=view();html=renderToStaticMarkup(tree);
  for(const text of ['アカウントを作って会話を保存しよう','Googleで登録','メールで登録','登録リンクを送る','届いたメールのリンクを開くと登録が完了します。'])expect(html).toContain(text);
  expect(html).not.toContain('おかえりなさい');
  expect(renderToStaticMarkup(view({characterName:'ミナ'}))).toContain('アカウントを作って、ミナとの会話を保存しよう');
  expect(fixture.states.slice(0,3)).toEqual(['fixture@example.test',true,'JP']);expect(fixture.request).not.toHaveBeenCalled();
});
it('sends the same login request from either entry',async()=>{
  fixture.request.mockResolvedValue({});view();fixture.effects[0]();
  google(view()).props.onClick();
  await vi.waitFor(()=>expect(fixture.states[5]).toBe('email'));
  entry(view(),'Log in').props.onClick();google(view()).props.onClick();
  await vi.waitFor(()=>expect(fixture.request).toHaveBeenCalledTimes(2));
  const [signup,login]=fixture.request.mock.calls;
  expect(signup[0]).toBe('auth/login');expect(login[0]).toBe('auth/login');
  expect(JSON.parse(login[1].body)).toEqual(JSON.parse(signup[1].body));expect(JSON.parse(login[1].body).provider).toBe('google');
});
it('does not start authentication while provider confirmation is unavailable',()=>{
  fixture.states[9]=false;submit(view());expect(fixture.request).not.toHaveBeenCalled();expect(fixture.remember).not.toHaveBeenCalled();
});
it('offers only server-listed countries and blocks a stale selection even on direct submit',()=>{
  let tree=view(),html=renderToStaticMarkup(tree);
  expect(html).toContain('United Kingdom');expect(html).not.toContain('value="US"');
  fixture.language='ja';expect(renderToStaticMarkup(view())).toContain('イギリス');
  fixture.states[2]='US';tree=view();submit(tree);
  expect(fixture.request).not.toHaveBeenCalled();expect(fixture.remember).not.toHaveBeenCalled();
  fixture.states[13]=[];fixture.states[2]='JP';submit(view());expect(fixture.request).not.toHaveBeenCalled();
});
it('rerenders the original error code in the current language without retrying',()=>{
  fixture.states[5]={cause:Object.assign(Error('Previously rendered message'),{code:'login_cancelled'})};
  expect(renderToStaticMarkup(view())).toContain('Login was canceled');fixture.language='ja';
  expect(renderToStaticMarkup(view())).toContain('ログインをキャンセルしました');expect(fixture.request).not.toHaveBeenCalled();
});
it('keeps analytics revoked while an earlier login request completes',async()=>{
  fixture.states[2]='GB';
  let resolve!:(value:unknown)=>void;fixture.request.mockImplementation(()=>new Promise(done=>{resolve=done;}));
  const tree=view();fixture.effects[0]();submit(tree);
  expect(fixture.request).toHaveBeenCalledOnce();
  const body=JSON.parse(fixture.request.mock.calls[0][1].body);
  expect(body).toMatchObject({email:'fixture@example.test',country:'GB',consent:true,eligibility_ticket:'fixture-eligibility',
    operator_backend:'deepseek',provider_consent_version:fixture.states[8],provider_disclosure_version:fixture.states[8]});
  analytics(tree).props.onChange({target:{checked:false}});resolve({});
  await vi.waitFor(()=>expect(fixture.states[5]).toBe('email'));
  expect(fixture.analytics.mock.calls.map(call=>call[0])).toEqual(['denied','denied']);
  fixture.language='ja';expect(renderToStaticMarkup(view())).toContain('メールを送ったよ');expect(fixture.request).toHaveBeenCalledOnce();
});
it('uses the latest explicit analytics choice when it is enabled again before login finishes',async()=>{
  fixture.states[2]='GB';
  let resolve!:(value:unknown)=>void;fixture.request.mockImplementation(()=>new Promise(done=>{resolve=done;}));
  const tree=view();fixture.effects[0]();submit(tree);
  analytics(tree).props.onChange({target:{checked:false}});analytics(tree).props.onChange({target:{checked:true}});resolve({});
  await vi.waitFor(()=>expect(fixture.states[5]).toBe('email'));
  expect(fixture.analytics.mock.calls.map(call=>call[0])).toEqual(['denied','granted']);
});
it('ignores an authentication reply after the login page is left',async()=>{
  let resolve!:(value:unknown)=>void;fixture.request.mockImplementation(()=>new Promise(done=>{resolve=done;}));
  const tree=view(),cleanup=fixture.effects[0]();submit(tree);cleanup?.();resolve({url:'https://oauth.fixture.test/authorize'});
  await Promise.resolve();await Promise.resolve();
  expect(fixture.analytics).not.toHaveBeenCalled();expect(fixture.assign).not.toHaveBeenCalled();expect(fixture.states[5]).toBeNull();
});
it('issues the region and age ticket inside the sheet before unified login',async()=>{
  fixture.unified=true;const stored:Record<string,string>={};
  vi.stubGlobal('localStorage',{getItem:(key:string)=>stored[key]??null,setItem:(key:string,value:string)=>{stored[key]=value;}});
  submit(view());expect(fixture.request).not.toHaveBeenCalled();
  fixture.states[14]=20;fixture.request.mockResolvedValueOnce({ticket:'issued-ticket',country:'JP'}).mockResolvedValueOnce({});
  fixture.effects[0]();submit(view());
  await vi.waitFor(()=>expect(fixture.request).toHaveBeenCalledTimes(2));
  expect(fixture.request.mock.calls[0][0]).toBe('app/eligibility');expect(JSON.parse(fixture.request.mock.calls[0][1].body)).toEqual({country:'JP',age:20});
  expect(fixture.request.mock.calls[1][0]).toBe('auth/login');expect(JSON.parse(fixture.request.mock.calls[1][1].body).eligibility_ticket).toBe('issued-ticket');
});
