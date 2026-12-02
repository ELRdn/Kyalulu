import { apiFetch as fetch } from './transport';
import type { Language } from './appContext';
import { executionTarget, deviceOwner } from './appContext';
import type { ConversationPageCursor } from './appStore';
import { SSEDecoder } from "./sse";
import { cloudJson, isCloud } from './cloud';
import type { GenerationRecord } from "../../../../packages/schemas/src";
import type { LibraryBinding } from '../../../../packages/schemas/src/portable';
import { ChatContextSchema, GenerationProgressSchema, type GenerationProgress } from '../../../../packages/schemas/src';
import { cloudEpoch, cloudOwner } from './cloudMode';
import { validCloudQuote, validCloudQuoteDisplay, type CloudQuoteDisplay, type QuoteConfirmation } from './quoteConsent';
import { recordClientTimings, readClientTimings, type ClientTimings } from './clientTimings';
import { checkedJson } from './apiJson';
import { injectSessionIntro, saveSessionSettings } from './sessionSetup';
/** API クライアント - Milestone 2 */

export type ModelInfo = {
  id: string;
  display_name: string;
  provider_type: string;
  provider_model: string;
  quantization: string;
  context_length?: number;
  available?: boolean;
  unavailable_reason?: string | null;
  upstream?: string | null;
  reasoning_summary_supported?: boolean;
  reasoning_effort?: string | null;
  pricing?: { input_per_million?: string | number; output_per_million?: string | number;
    currency?: string; observed_at?: string; cache_savings_assumed?: boolean };
  privacy_note?: string | null;
  retains_prompts?: boolean;
  training?: boolean;
  training_consent_required?: boolean;
  one_shot_max_credits?: number;
  service_tier?: string | null;
};

export type ProviderHealth = {
  id: string;
  status: string;
  provider: string;
  base_url?: string;
  error?: string;
  models?: string[];
};

export async function fetchModels(): Promise<ModelInfo[]> {
  const r = await fetch(`/api/models?t=${Date.now()}`, { cache: "no-store" });
  const j = await checkedJson(r);
  return j.models ?? [];
}

export async function fetchProvidersHealth(): Promise<ProviderHealth[]> {
  const r = await fetch("/api/providers/health");
  const j = await checkedJson(r);
  return j.health ?? [];
}

export type DiagnosticCheck = {
  id: string;
  ok: boolean | null;
  message: string;
  hint: string | null;
  detail: Record<string, unknown> | null;
};

export async function fetchDiagnostics(): Promise<{ ready: boolean; checks: DiagnosticCheck[] }> {
  const r = await fetch("/api/diagnostics", { cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

export type MemoryType = "semantic" | "episodic" | "relationship";
export type MemoryProvenance = {
  source_kind?: 'user_statement' | 'user_correction' | 'work_setting' | 'story_event';
  source_quote?: string; source_revision?: string | null; source_message_ids?: number[];
  confirmation?: string;
};

export type MemoryItem = MemoryProvenance & {
  id: string;
  scope: string;
  type: MemoryType;
  content: string;
  origin: string;
  supported: boolean | null;
  source_session_id: string | null;
  source_turn: number | null;
  version: number;
  status: string;
  access_count: number;
  last_accessed: string | null;
  created_at: string;
  updated_at: string;
};

export type MemoryCandidate = MemoryProvenance & { id: string; type: MemoryType; content: string; score: number; decision: string;
  version?: number; origin?: string; source_session_id?: string | null; source_turn?: number | null;
  created_at?: string | null; updated_at?: string | null };

export type MemoryTrace = {
  enabled: boolean;
  scope: string;
  query: string;
  candidates: MemoryCandidate[];
  injected: string[];
  injected_tokens: number;
  retrieval_ms: number;
  stored_count: number;
  evidenced?: string[];
  proposals?: { type: MemoryType; content: string }[];
  decisions?: (MemoryProvenance & { type: MemoryType; content: string; action: "store" | "skip"; reason?: string; supported?: boolean; memory_id?: string })[];
};

async function memoryJson<T>(r: Response): Promise<T> {
  return checkedJson(r);
}

export type MemoryScopePreview = { scope: string; target_scope: string; preview_revision: string; memories: MemoryItem[]; identity: Record<string, unknown> };
export async function previewMemoryScope(sessionId: string): Promise<MemoryScopePreview> {
  return memoryJson(await fetch(`/api/memory/session/${encodeURIComponent(sessionId)}/scope-preview`));
}
export async function migrateMemoryScope(sessionId: string, expected_revision: string, share: boolean): Promise<{ scope: string; copied: number }> {
  return memoryJson(await fetch(`/api/memory/session/${encodeURIComponent(sessionId)}/scope-migrate`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expected_revision, share }),
  }));
}
export async function clearSessionMemories(sessionId: string): Promise<void> {
  const response = await fetch(`/api/memory/session/${encodeURIComponent(sessionId)}/data`, { method: 'DELETE' });
  if (!response.ok) await checkedJson(response);
}

export async function fetchSessionMemory(sessionId: string): Promise<{ enabled: boolean; scope: string }> {
  return memoryJson(await fetch(`/api/memory/session/${encodeURIComponent(sessionId)}`, { cache: "no-store" }));
}

export async function setSessionMemory(sessionId: string, enabled: boolean): Promise<{ enabled: boolean; scope: string }> {
  return memoryJson(await fetch(`/api/memory/session/${encodeURIComponent(sessionId)}`, {
    method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ enabled })
  }));
}

export async function listMemories(scope: string): Promise<MemoryItem[]> {
  const j = await memoryJson<{ memories: MemoryItem[] }>(await fetch(`/api/memory?scope=${encodeURIComponent(scope)}`, { cache: "no-store" }));
  return j.memories;
}

export async function createMemory(scope: string, type: MemoryType, content: string, sourceSessionId?:string): Promise<MemoryItem> {
  return memoryJson(await fetch("/api/memory", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scope, type, content,source_session_id:sourceSessionId })
  }));
}

export async function updateMemory(id: string, patch: { content?: string; type?: MemoryType }): Promise<MemoryItem> {
  return memoryJson(await fetch(`/api/memory/${encodeURIComponent(id)}`, {
    method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(patch)
  }));
}

export async function deleteMemory(id: string): Promise<MemoryItem> {
  return memoryJson(await fetch(`/api/memory/${encodeURIComponent(id)}`, { method: "DELETE" }));
}

export type SlashCommand = { name: string; usage: string; description: string };
export type CommandResult = { ok: boolean; command: string; output: string; refresh_models: boolean };

export async function fetchCommands(): Promise<SlashCommand[]> {
  const r = await fetch("/api/commands");
  const j = await checkedJson(r);
  return j.commands ?? [];
}

export async function runCommand(input: string): Promise<CommandResult> {
  const r = await fetch("/api/commands", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ input }),
  });
  const j = await checkedJson(r);
  if (!j || typeof j.output !== "string") throw new Error(`command failed: ${r.status}`);
  return j;
}

export async function fetchHealth(): Promise<{ status: string; version: string }> {
  const r = await fetch("/api/health");
  return checkedJson(r);
}

export type ChatMessage = {
  role: string; content: string; model_id?: string;
  reasoning_summary?: string | null;
  reasoning_summary_status?: 'available' | 'not_provided' | 'unsupported';
};

export type SessionInfo = {
  offline_available?: boolean;
  sync_recovery?: boolean;
  sync_copy?: {entity_id:string;revision:number};
  session_id: string;
  count: number;
  last_at: string | null;
  last_preview: string | null;
  character_id?: string | null;
  character_name?: string | null;
  portrait_url?: string | null;
  world_id?: string | null;
  nsfw?: boolean;
};

/** 一覧表示用の会話名。キャラ未設定の会話は「新しい会話」として扱い、生IDは出さない。 */
export function sessionTitle(s: Pick<SessionInfo, "session_id" | "character_name">, language: Language = 'ja'): string {
  if (s.character_name) return s.character_name;
  return s.session_id === "default" ? (language === 'en' ? 'Kyalulu' : 'きゃるる') : (language === 'en' ? 'Free chat' : 'フリートーク');
}

const API_BASE_STREAM = ""; // Same-origin SSE through the tested Vite proxy.

type HistoryMessage = ChatMessage & { id?: number; model_id?: string; created_at?: string; session_id?: string };

async function historySnapshot(sessionId?: string, signal?: AbortSignal, withRevision = false) {
  const query = new URLSearchParams({ t: String(Date.now()) });
  if (sessionId) query.set('session_id', sessionId);
  if (withRevision) query.set('with_revision', 'true');
  const url = '/api/chat/history?' + query;
  const r = await fetch(url, { signal, cache: "no-store", headers: { "Cache-Control": "no-cache" } });
  const j = await checkedJson(r);
  return { history: (j.history ?? []) as HistoryMessage[],
    revision: typeof j.history_revision === 'string' && /^[a-f0-9]{64}$/.test(j.history_revision) ? j.history_revision as string : undefined };
}

export async function fetchHistory(sessionId?: string, signal?: AbortSignal): Promise<HistoryMessage[]> {
  return (await historySnapshot(sessionId, signal)).history;
}

export function fetchCloudHistory(sessionId: string, signal?: AbortSignal) {
  return historySnapshot(sessionId, signal, true);
}
export type HistoryPage={session_id:string;history:(ChatMessage&{id?:number;created_at?:string;session_id?:string})[];
  revision:number;body_token:string|null;total:number;start:number;end:number;previous?:ConversationPageCursor;next?:ConversationPageCursor};
export async function fetchHistoryPage(sessionId:string,cursor?:ConversationPageCursor,signal?:AbortSignal):Promise<HistoryPage> {
  const owner=deviceOwner();
  if(executionTarget()!=='device')throw Error('History pages require on-device execution');
  const integer=(value:unknown)=>Number.isSafeInteger(value)&&Number(value)>=0;
  if(cursor!==undefined&&(!cursor||cursor.owner!==owner||cursor.id!==sessionId||!integer(cursor.revision)||!integer(cursor.start)||!integer(cursor.end)
    ||cursor.start>cursor.end||cursor.end-cursor.start>50||cursor.bodyToken!==null&&typeof cursor.bodyToken!=='string'))throw Error('Invalid history cursor');
  const requested=cursor&&{...cursor};
  const query=new URLSearchParams({session_id:sessionId,limit:'50'});if(requested)query.set('cursor',JSON.stringify(requested));
  const j=await checkedJson(await fetch('/api/chat/history/page?'+query,{signal,cache:'no-store'}));
  signal?.throwIfAborted();
  if(executionTarget()!=='device'||deviceOwner()!==owner)throw Error('Connection changed');
  if(!j||j.session_id!==sessionId||!integer(j.revision)||!integer(j.total)||!integer(j.start)||!integer(j.end)||j.start>j.end||j.end>j.total
    ||j.body_token!==null&&typeof j.body_token!=='string'||!Array.isArray(j.history)||j.history.length!==j.end-j.start||j.history.length>50
    ||j.history.some((m:any)=>!m||!['system','user','assistant'].includes(m.role)||typeof m.content!=='string'||m.id!==undefined&&(!integer(m.id)||m.id===0)))throw Error('Invalid history page');
  if(requested?(j.start!==requested.start||j.end!==requested.end||j.revision!==requested.revision||j.body_token!==requested.bodyToken):j.end!==j.total||j.start!==Math.max(0,j.total-50))throw Error('History page changed');
  const position=(p:any,start:number,end:number)=>p&&p.owner===owner&&p.id===sessionId&&p.revision===j.revision&&p.bodyToken===j.body_token&&p.start===start&&p.end===end;
  if(j.start>0?!position(j.previous,Math.max(0,j.start-50),j.start):j.previous!==undefined)throw Error('Invalid previous history page');
  if(j.end<j.total?!position(j.next,j.end,Math.min(j.total,j.end+50)):j.next!==undefined)throw Error('Invalid next history page');
  return j;
}

export async function updateHistoryMessage(id: number, content: string): Promise<void> {
  const r = await fetch(`/api/chat/history/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
}

export async function deleteHistoryMessage(id: number): Promise<void> {
  const r = await fetch(`/api/chat/history/${id}`, { method: "DELETE" });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
}

export async function fetchSessions(): Promise<SessionInfo[]> {
  const r = await fetch(`/api/chat/sessions?t=${Date.now()}`, { cache: "no-store", headers: { "Cache-Control": "no-cache" } });
  const j = await checkedJson(r);
  return j.sessions ?? [];
}

export async function clearHistory(sessionId?: string): Promise<void> {
  const url = sessionId ? `/api/chat/history?session_id=${encodeURIComponent(sessionId)}` : "/api/chat/history";
  const r = await fetch(url, { method: "DELETE" });
  if (!r.ok) await checkedJson(r);
}

export type SessionSettings = {
  session_id: string;
  system_prompt: string;
  temperature: number;
  character_id?: string | null;
  persona_id?: string | null;
  world_id?: string | null;
  intro?: string;
  library_binding?: LibraryBinding | null;
};

export type TakeChatStartup = (sessionId: string) => {
  history: ReturnType<typeof fetchCloudHistory>;
  settings: ReturnType<typeof fetchSettings>;
} | undefined;

export async function fetchSettings(sessionId: string, signal?: AbortSignal): Promise<SessionSettings> {
  const r = await fetch(`/api/chat/settings?session_id=${encodeURIComponent(sessionId)}`, { cache: "no-store", signal });
  const j = await checkedJson(r);
  return {
    session_id: j.session_id ?? sessionId,
    system_prompt: j.system_prompt ?? "",
    temperature: j.temperature ?? 0.8,
    character_id: j.character_id ?? null,
    persona_id: j.persona_id ?? null,
    world_id: j.world_id ?? null,
    intro: j.intro ?? "",
    library_binding: j.library_binding ?? null,
  };
}

export async function injectIntro(sessionId: string): Promise<{ injected: boolean; intro?: string }> {
  return injectSessionIntro(fetch, sessionId);
}

export async function saveSettings(s: SessionSettings): Promise<void> {
  await saveSessionSettings(fetch, s);
}

export type CharacterInfo = { official?: boolean; id: string; display_name: string; version: string; description: string; hook?: string; opening_replies?: string[]; intro?: string; difficulty?: string; tags?: string[]; portrait_url?: string | null; library_revision?: number; alternate_greetings?: string[]; recommended_generation?: Record<string, unknown> };
export type PersonaInfo = { id: string; display_name: string; version: string; description: string };
export type WorldInfo = { id: string; display_name: string; version: string; description: string };

export async function fetchCharacters(include_nsfw = false): Promise<(CharacterInfo & { nsfw?: boolean })[]> {
  const r = await fetch(`/api/characters?include_nsfw=${include_nsfw && !isCloud()}`, { cache: "no-store" });
  const j = await checkedJson(r);
  return j.characters ?? [];
}
export async function fetchPersonas(): Promise<PersonaInfo[]> {
  const r = await fetch("/api/personas", { cache: "no-store" });
  const j = await checkedJson(r);
  return j.personas ?? [];
}
export async function fetchWorlds(): Promise<WorldInfo[]> {
  const r = await fetch("/api/worlds", { cache: "no-store" });
  const j = await checkedJson(r);
  return j.worlds ?? [];
}

export type CompiledPrompt = {
  system_prompt: string;
  prompt_version: string;
  character_version: string | null;
  persona_version: string | null;
  world_version: string | null;
  token_estimate: number;
  sections: Record<string, unknown>;
  ordered_messages?: Record<string, unknown>[];
};
export async function compilePrompt(p: { character_id?: string | null; persona_id?: string | null; world_id?: string | null; extra_system_prompt?: string | null; library_binding?: SessionSettings["library_binding"] }): Promise<CompiledPrompt> {
  const r = await fetch("/api/prompt/compile", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(p),
  });
  const j = await checkedJson(r);
  return j;
}

export type DeviceDiagnostics={state:'stored'|'erased'|'unavailable'|'corrupt';bytes?:number;sha256?:string;export_url?:string};
export async function fetchChatDebug(sessionId: string): Promise<{ session_id: string; settings: SessionSettings; compiled: CompiledPrompt|null; prompt_source?:'saved_generation'|'current_settings'|'unavailable'|'stored'|'erased'|'corrupt'; device_diagnostics?:DeviceDiagnostics; story?:Record<string,unknown>; history_count: number; approx_turn: number; relationship: string; state: Record<string, unknown>; generation: GenerationResult | null; memory: MemoryTrace | null; memory_session: { enabled: boolean; scope: string } }> {
  const identity = cloudEpoch();
  const r = await fetch(`/api/chat/debug?session_id=${encodeURIComponent(sessionId)}`, { cache: "no-store" });
  const j = await checkedJson(r);
  if (identity === cloudEpoch() && j.generation?.generation_id) {
    const timings = readClientTimings(j.generation.generation_id);
    if (timings) j.generation.telemetry = { ...j.generation.telemetry, client_timings_ms: timings };
  }
  return j;
}

export type PromptPreset = {
  id: string;
  name: string;
  content: string;
  temperature: number;
  created_at?: string;
  updated_at?: string;
  nsfw?: boolean;
  nsfw_level?: string | null;
};

export async function fetchPresets(include_nsfw = false): Promise<PromptPreset[]> {
  const r = await fetch(`/api/prompts/presets?include_nsfw=${include_nsfw}`, { cache: "no-store" });
  const j = await checkedJson(r);
  return j.presets ?? [];
}

export async function createPreset(name: string, content: string, temperature: number, nsfw = false, nsfw_level: string | null = null): Promise<PromptPreset> {
  const r = await fetch("/api/prompts/presets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, content, temperature, nsfw, nsfw_level }),
  });
  const j = await checkedJson(r);
  return j;
}

export async function updatePreset(id: string, name: string, content: string, temperature: number): Promise<PromptPreset> {
  const r = await fetch(`/api/prompts/presets/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, content, temperature }),
  });
  const j = await checkedJson(r);
  return j;
}

export async function deletePreset(id: string): Promise<void> {
  const r = await fetch(`/api/prompts/presets/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    throw new Error(j.error || `HTTP ${r.status}`);
  }
}

// M5 Experiments
export type ExperimentMeta = {
  experiment_id: string;
  model_id: string;
  scenario_id: string;
  run_number: number;
  character_id?: string | null;
  world_id?: string | null;
  prompt_version?: string;
  timestamp?: string;
  turns?: number;
  [k: string]: unknown;
};
export type ExperimentListItem = ExperimentMeta;
export async function fetchExperiments(limit = 50, include_nsfw = false): Promise<ExperimentMeta[]> {
  const r = await fetch(`/api/experiments?limit=${limit}&include_nsfw=${include_nsfw}`, { cache: "no-store" });
  const j = await checkedJson(r);
  return j.experiments ?? [];
}
export async function fetchScenarios(include_nsfw = false): Promise<{ id: string; version: string; character: string; difficulty: string; turns: number; nsfw?: boolean; nsfw_level?: string | null }[]> {
  const r = await fetch(`/api/scenarios?include_nsfw=${include_nsfw}`, { cache: "no-store" });
  const j = await checkedJson(r);
  return j.scenarios ?? [];
}
export type ExperimentDetail = {
  meta: ExperimentMeta & { metrics?: ExperimentMetrics };
  turns: { turn: number; type: string; user: string; assistant: string; elapsed_ms: number; state?: Record<string, unknown>; status?: string; token_budget?: Record<string, unknown>; telemetry?: Record<string, unknown>; compiled?: CompiledPrompt; generation_config?: GenerationResult["generation_config"]; validation?: GenerationResult["validation"]; raw_prompt?: string; state_before?: Record<string, unknown>; attempts?: unknown[]; device_diagnostics?:DeviceDiagnostics }[];
  raw_prompt: string;
  ratings: Record<string, { score: number; comment: string; rater?: string; updated_at?: string }>;
  metrics?: ExperimentMetrics | null;
};
export async function fetchExperimentDetail(id: string): Promise<ExperimentDetail> {
  const r = await fetch(`/api/experiments/${encodeURIComponent(id)}`, { cache: "no-store" });
  const j = await checkedJson(r);
  return j;
}
export async function putRating(experiment_id: string, turn: number, score: number, comment = "", rater = "local"): Promise<void> {
  const r = await fetch("/api/ratings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ experiment_id, turn, score, comment, rater }),
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    throw new Error(j.error || `HTTP ${r.status}`);
  }
}
export async function fetchRatings(experiment_id: string): Promise<{ turn: number; score: number; comment: string }[]> {
  const r = await fetch(`/api/ratings?experiment_id=${encodeURIComponent(experiment_id)}`, { cache: "no-store" });
  const j = await checkedJson(r);
  return j.ratings ?? [];
}
export async function runExperiments(scenario: string, model_id: string, runs = 1, temperature?: number, allow_nsfw = false, memory = false, request_id?: string, signal?:AbortSignal): Promise<{ experiment_id: string }[]> {
  const r = await fetch("/api/experiments/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scenario, model_id, runs, temperature, allow_nsfw, memory, request_id }),
    signal,
  });
  const j = await checkedJson(r);
  return j.results ?? [];
}

export type LeaderboardEntry = { model_id: string; runs: number; avg_human: number | null; auto_score: number | null; avg_chars: number | null; avg_failure_rate: number | null; avg_repetition: number | null };
export type Leaderboard = { scope: string; ranking: LeaderboardEntry[]; generated_at: string; total_experiments: number; excluded?: Record<string, number> };
export async function fetchLeaderboard(scope: "official" | "all" = "official"): Promise<Leaderboard> {
  const r = await fetch(`/api/leaderboard?scope=${scope}`, { cache: "no-store" });
  const j = await checkedJson(r);
  return j as Leaderboard;
}

export type ExperimentMetrics = { turn_count: number; char_count: number; avg_chars: number; max_chars: number; repetition_score: number | null; failure_rate: number; empty_rate: number; avg_elapsed_ms: number | null };

export async function fetchChatNonStream(model_id: string, messages: ChatMessage[], session_id?: string, temperature?: number | null, system_prompt?: string | null): Promise<string> {
  const body: Record<string, unknown> = { model_id, messages, stream: false, session_id: session_id ?? "default" };
  if (temperature !== undefined && temperature !== null) body.temperature = temperature;
  if (system_prompt !== undefined && system_prompt !== null) body.system_prompt = system_prompt;
  const r = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = await checkedJson(r);
  return j.reply ?? "";
}

/** 次にユーザーが送る返事の候補（履歴には保存されない） */
export async function fetchSuggestions(model_id: string, session_id: string, messages: ChatMessage[], allow_nsfw = false): Promise<string[]> {
  const r = await fetch("/api/chat/suggest", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model_id, session_id, messages, allow_nsfw }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  return Array.isArray(j.suggestions) ? j.suggestions : [];
}

/** Read-only reconciliation. A 404 is uncertain and must never trigger a POST retry. */
export async function fetchGeneration(generationId: string, sessionId: string): Promise<import('./chatRecovery').GenerationStatus> {
  const response = await fetch(`/api/chat/generations/${encodeURIComponent(generationId)}?session_id=${encodeURIComponent(sessionId)}`, {
    cache: "no-store", signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`送信結果の確認に失敗しました (HTTP ${response.status})`);
  return response.json();
}

export async function fetchRecoveryHistory(sessionId:string,status:import('./chatRecovery').GenerationStatus,signal?:AbortSignal):Promise<(ChatMessage&{id?:number})[]> {
  if(executionTarget()!=='device')return fetchHistory(sessionId,signal);
  const owner=deviceOwner(),expected={...status};
  if(expected.session_id!==sessionId||!expected.generation_id)throw Error('Invalid generation history request');
  const query=new URLSearchParams({session_id:sessionId,generation_id:expected.generation_id});
  const proof=await checkedJson(await fetch('/api/chat/history/proof?'+query,{signal,cache:'no-store'}));
  signal?.throwIfAborted();
  if(executionTarget()!=='device'||owner!==deviceOwner())throw Error('Connection changed');
  if(!proof||!Number.isSafeInteger(proof.revision)||proof.revision<0||proof.body_token!==null&&typeof proof.body_token!=='string'
    ||!proof.status||(['generation_id','session_id','status','assistant_id','user_id'] as const).some(key=>proof.status[key]!==expected[key])
    ||!Array.isArray(proof.history)||proof.history.length>2||proof.history.some((m:any)=>!m||!Number.isSafeInteger(m.id)||m.id<=0||!['user','assistant'].includes(m.role)||typeof m.content!=='string'
      ||m.id!==(m.role==='assistant'?expected.assistant_id:expected.user_id))
    ||new Set(proof.history.map((m:any)=>m.id)).size!==proof.history.length
    ||expected.assistant_id!==null&&!proof.history.some((m:any)=>m.id===expected.assistant_id&&m.role==='assistant'))throw Error('Invalid generation history proof');
  return proof.history;
}

/** Explicit user Stop only; never called by resume or reconnect. */
export async function cancelGeneration(generationId: string, sessionId: string, legacyRevision?:number): Promise<void> {
  const response = await fetch(`/api/chat/generations/${encodeURIComponent(generationId)}/cancel?session_id=${encodeURIComponent(sessionId)}`, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(15000),
    ...(legacyRevision===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify({legacy_recovery_confirmed:true,expected_revision:legacyRevision})}),
  });
  if (!response.ok) await checkedJson(response);
}

/** SSEストリーミングでチャット — temperature/system_prompt未指定ならサーバ側のsession_settingsを使う */
export function streamChat(
  model_id: string,
  messages: ChatMessage[],
  opts: { temperature?: number | null; system_prompt?: string | null; session_id?: string; generation_id?: string; regenerate_message_id?: number; allow_nsfw?: boolean; route_profile?:'auto'|'structured'|'contributor';contributor_training_consent?:boolean; provider_training_consent?:boolean; context_mode?: 'stored'; history_revision?: string; quoteResolvesHistory?: boolean; oneShotCeiling?: number } = {},
  handlers: {
    onToken: (t: string) => void;
    onMeta?: (m: unknown) => void;
    onProgress?: (progress: GenerationProgress) => void;
    confirmQuote?: QuoteConfirmation;
    onQuote?: (quote: CloudQuoteDisplay) => void;
    onDispatch?: () => void;
    onTiming?: (timings: ClientTimings) => void;
    onReset?: (full: string) => void;
    onDone?: (full: string, result?: GenerationResult) => void;
    onError?: (e: string, details?: { rejected: boolean; code?: string }) => void;
    /** Durable bookkeeping even if an auth gate has just unmounted the caller. */
    onRejected?: () => void;
  },
): () => void {
  const controller = new AbortController();
  let rejected = false;
  const cloud = isCloud();
  const identity = cloudEpoch();
  const owner = cloudOwner();
  const target = executionTarget();
  const stillCurrent = () => !controller.signal.aborted && target === executionTarget() && (!cloud || cloudEpoch() === identity);
  const timings: ClientTimings = { context_fetch_ms: null, quote_fetch_ms: null, quote_consent_ms: null, post_to_first_body_ms: null, post_to_full_ms: null };
  let postAt = 0;
  const firstBody = (body: string) => { if (body && timings.post_to_first_body_ms === null) timings.post_to_first_body_ms = performance.now() - postAt; };
  (async () => {
    const { quoteResolvesHistory, oneShotCeiling, ...generationOptions } = opts;
    const request = { model_id, messages: messages.map(({ role, content }) => ({ role, content })), ...generationOptions, generation_id: opts.generation_id ?? crypto.randomUUID(), stream: true };
    const latest = messages.at(-1);
    const oneShot = cloud && owner && target === 'cloud' && model_id === 'cloud-standard' && opts.context_mode === 'stored'
      && opts.session_id && opts.history_revision && !opts.allow_nsfw && opts.route_profile !== 'contributor'
      && oneShotCeiling !== undefined && latest?.role === 'user' && latest.content.length <= 12000 && latest.content.trim()
      ? { model_id, session_id: opts.session_id, generation_id: request.generation_id, text: latest.content,
        history_revision: opts.history_revision, max_credits: oneShotCeiling, regenerate_message_id: opts.regenerate_message_id,
        system_prompt: opts.system_prompt, temperature: opts.temperature, route_profile: opts.route_profile }
      : null;
    const reportTiming = () => {
      if (cloudEpoch() !== identity) return;
      recordClientTimings(request.generation_id, timings);
      if (stillCurrent()) handlers.onTiming?.({ ...timings });
    };
    let quote: {quote_id?: string; max_credits?: number} = {};
    if (cloud && !oneShot) {
      // Provider training consent comes only from this send's confirmed quote.
      delete request.provider_training_consent;
      try {
        const resolveHistory = opts.context_mode === 'stored' && quoteResolvesHistory === true && opts.history_revision === undefined;
        if (opts.context_mode === 'stored') {
          if (!latest || latest.role !== 'user') throw Error('送信する発言を確認できません。');
          request.messages = [{ role: latest.role, content: latest.content }];
          if (!resolveHistory && request.history_revision === undefined) {
            const start = performance.now();
            const context = await fetchChatContext(opts.session_id ?? 'default', controller.signal);
            timings.context_fetch_ms = performance.now() - start;
            reportTiming();
            if (!stillCurrent()) throw Error('送信を取り消しました。');
            request.history_revision = context.history_revision;
          }
        }
        const quoteStart = performance.now();
        const preview = await cloudJson(resolveHistory ? 'quotes?resolve_history=true' : 'quotes', {
          method: 'POST', body: JSON.stringify(request), signal: controller.signal,
        });
        timings.quote_fetch_ms = performance.now() - quoteStart;
        reportTiming();
        if (!validCloudQuote(preview)) throw Error('見積もりを確認できません。');
        if (!stillCurrent()) throw Error('送信を取り消しました。');
        if (resolveHistory) {
          const revision: unknown = (preview as { history_revision?: unknown }).history_revision;
          if (typeof revision !== 'string' || !/^[a-f0-9]{64}$/.test(revision)) throw Error('会話の履歴を確認できません。');
          request.history_revision = revision;
        }
        const expiresAt = Date.now() + (preview.expires_in ?? 120) * 1000;
        handlers.onQuote?.(preview);
        if (preview.route.training_consent_required === true) {
          const consentStart = performance.now();
          const accepted = await handlers.confirmQuote?.(preview, controller.signal, opts.route_profile === 'contributor' && opts.contributor_training_consent === true);
          timings.quote_consent_ms = performance.now() - consentStart;
          reportTiming();
          if (!accepted) throw Error('送信を取り消しました。');
        }
        if (!stillCurrent()) throw Error('送信を取り消しました。');
        if (Date.now() >= expiresAt) throw Error('見積もりの期限が切れました。内容を確認して、もう一度送信してください。');
        request.provider_training_consent = preview.route.training_consent_required === true;
        quote = {quote_id:preview.quote_id,max_credits:preview.max_credits};
      } catch(error) {rejected=true;handlers.onRejected?.();throw error;}
    }
    postAt = performance.now(); handlers.onDispatch?.();
    const response = await fetch(`${API_BASE_STREAM}/api/chat/${oneShot ? 'start/stream' : 'stream'}`, {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
      signal: controller.signal,
      body: JSON.stringify(oneShot ?? {...request,...quote}),
    });
    if (!response.ok || !response.body) {
      rejected = [400, 401, 403, 422].includes(response.status);
      if (rejected) handlers.onRejected?.();
      const error = await response.json().catch(() => null) ?? {};
      if (response.status === 409 && error.code === 'history_revision_conflict' ||
          oneShot && ([402, 413, 429].includes(response.status) ||
            ['quote_not_accepted', 'regeneration_conflict', 'generation_context_changed'].includes(error.code))) {
        rejected = true;
        handlers.onRejected?.();
      }
      throw Object.assign(Error(error.error ?? `HTTP ${response.status}`), { code: error.code });
    }
    const reader = response.body.getReader();
    const text = new TextDecoder();
    const parser = new SSEDecoder();
    let terminal = false;
    let verified = !oneShot;
    try {
      while (!terminal) {
        const { done, value } = await reader.read();
        for (const event of parser.feed(text.decode(value, { stream: !done }), done)) {
          if (terminal || !stillCurrent()) break;
          const data = JSON.parse(event.data);
          if (!verified) {
            if (event.event !== 'meta' || data.owner !== owner || data.session_id !== request.session_id ||
                data.generation_id !== request.generation_id || data.model_id !== model_id) {
              throw Error('The stream does not match this account and send.');
            }
            verified = true;
          }
          if (event.event === "token" && !cloud) { firstBody(data.token ?? ''); handlers.onToken(data.token ?? ""); }
          else if (event.event === "reset" && !cloud) { firstBody(data.full ?? ''); handlers.onReset?.(data.full ?? ""); }
          else if (event.event === "delta" && cloud) {
            if (data.reset === true) handlers.onReset?.("");
            else if (typeof data.text === 'string' && data.text) {
              firstBody(data.text);
              handlers.onToken(data.text);
            }
          }
          else if (event.event === "meta") handlers.onMeta?.(data);
          else if (event.event === "quote" && oneShot && validCloudQuoteDisplay(data)) handlers.onQuote?.(data);
          else if (event.event === 'progress') handlers.onProgress?.(GenerationProgressSchema.parse(data));
          else if (event.event === "done") {
            if (oneShot && (data.generation_id !== request.generation_id || data.session_id !== request.session_id)) {
              throw Error('The result does not match this send.');
            }
            terminal = true;
            const completedAt = performance.now() - postAt;
            if (data.full && timings.post_to_first_body_ms === null) timings.post_to_first_body_ms = completedAt;
            timings.post_to_full_ms = completedAt;
            data.telemetry = { ...data.telemetry, client_timings_ms: { ...timings } };
            reportTiming();
            handlers.onDone?.(data.full ?? "", data);
          } else if (event.event === "error") {
            terminal = true;
            handlers.onError?.(data.error ?? "Generation failed");
          }
        }
        if (done) break;
      }
      if (!terminal) throw new Error("応答の途中で接続が終了しました。再送は自動実行しません。");
    } finally { await reader.cancel().catch(() => {}); }
  })().catch(e => {
    if (!stillCurrent()) return;
    const details = typeof e?.code === 'string' ? { rejected, code: e.code } : { rejected };
    handlers.onError?.(String(e), details);
  });
  return () => controller.abort();
}

export async function fetchChatContext(sessionId: string, signal?: AbortSignal) {
  return ChatContextSchema.parse(await checkedJson(await fetch(`/api/chat/context/${encodeURIComponent(sessionId)}`, { signal, cache: 'no-store' })));
}
export async function updateChatSummary(sessionId: string, id: string, text: string, expected_revision: string | number) {
  return checkedJson(await fetch(`/api/chat/context/${encodeURIComponent(sessionId)}/summaries/${encodeURIComponent(id)}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, expected_revision }),
  }));
}
export async function branchSession(sessionId: string, message_id: number): Promise<{ session_id: string }> {
  return checkedJson(await fetch(`/api/chat/sessions/${encodeURIComponent(sessionId)}/branch`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message_id }),
  }));
}
export const eraseConversationConfirm = (en: boolean) => ({
  title: en ? 'Permanently erase conversation data?' : '会話データを完全消去しますか？',
  description: en ? 'Conversation text, generation results and memories linked to this conversation will be permanently erased. Shared memories without an originating conversation are excluded. For conversations you allowed to sync, synced copies with the same conversation ID are included. Conflicting updates require another review; unsent changes on other devices remain device only. Cost ledgers are retained. Backup retention follows the connected service’s policy.' : '会話本文・生成結果・この会話にひも付く記憶を完全消去します。出典がない共有記憶は対象外です。同期を許可した会話は、同じ会話IDの同期コピーも対象です。更新の競合は再確認し、他の端末の未送信変更は端末限定で保持します。費用台帳は残り、バックアップの保持期間は接続先の方針に従います。',
  confirmLabel: en ? 'Erase permanently' : '完全消去する', cancelLabel: en ? 'Cancel' : 'キャンセル', danger: true,
});

export async function deleteSessionData(sessionId: string): Promise<void> {
  const response = await fetch(`/api/chat/sessions/${encodeURIComponent(sessionId)}/data`, { method: 'DELETE' });
  if (!response.ok) await checkedJson(response);
}

export type GenerationResult = {
  generation_id: string; status: string; reply: string; full: string;
  reasoning_summary?: ChatMessage['reasoning_summary'];
  reasoning_summary_status?: ChatMessage['reasoning_summary_status'];
  state: Record<string, unknown>; telemetry: Record<string, unknown>;
  generation_config: GenerationRecord['generation_config'];
  validation: GenerationRecord['validation'];
  raw_prompt?: string; attempts?: { number: number; raw: string; errors: string[]; messages: ChatMessage[] }[]; device_diagnostics?:DeviceDiagnostics;
  snapshot_valid?: boolean; token_budget?: Record<string, unknown>;
};
export async function replayExperiment(id: string, allow_nsfw = false, options?:{request_id:string;signal:AbortSignal}): Promise<{ experiment_id: string }[]> {
  const r = await fetch(`/api/experiments/${encodeURIComponent(id)}/rerun`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ runs: 1, allow_nsfw,request_id:options?.request_id }),signal:options?.signal,
  });
  const j = await checkedJson(r);
  return j.results;
}
