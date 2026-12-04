import { getApiBaseUrl, isStaticHost, getCustomBackendUrl, resolveApiEndpoint, hasBackend } from './api';

export const DEFAULT_EVERAI_API_KEY = '';
export const DEFAULT_GIONG_NOI_AI_API_KEY = '';
export const MINH_HIEU_LE_CHUA_VOICE_ID = 'Giảng Đạo';
export const DEFAULT_STUDIO_VOICE_ID = MINH_HIEU_LE_CHUA_VOICE_ID;
export const STORAGE_KEY_EVERAI_KEY = 'casttube_gnoi_api_key_v1';
export const STORAGE_KEY_LEGACY_EVERAI_KEY = 'casttube_everai_api_key';
export const STORAGE_KEY_EVERAI_HISTORY = 'casttube_everai_history_v1';
export const STORAGE_KEY_CUSTOM_VOICES = 'casttube_custom_everai_voices_v1';
export const STORAGE_KEY_SELECTED_EVERAI_VOICE = 'casttube_selected_everai_voice_v1';
export const STUDIO_VOICE_CHANGED_EVENT = 'casttube:studio-voice-changed';
export const STUDIO_VOICES_UPDATED_EVENT = 'casttube:studio-voices-updated';

const LEGACY_VOICE_MIGRATION_MAP: Record<string, string> = {
  'voice-ab888766-b59f-402b': 'Giảng Đạo',
  'voice-74bb4b22-98a7-41a4': 'Minh Hiếu',
  'voice-0e62b161-5866-4e85': 'Thiền Tâm Đức',
  'voice-f9ae90f1-12e4-470d': 'Thiện Minh',
  vi_male_lehoang_mb: 'Minh Đức',
  vi_male_dominhhieu_mb: 'Giảng Đạo',
  vi_male_dominhhieu_mn: 'Minh Hiếu',
  vi_male_nhanvatnam_default: 'Giảng Đạo',
  vi_male_minhtriet_mb: 'Minh Triết',
  vi_male_ductrong_mb: 'Đức Trí',
  vi_female_kieunhi_mn: 'Thùy Dung',
  vi_female_thuytrang_mb: 'Mai Anh',
  vi_female_hacuc_mb: 'Ngọc Huyền',
  vi_female_hoaian_mb: 'Hoài An',
};

export function normalizeVoiceId(rawId: string): string {
  const clean = (rawId || '').trim();
  if (!clean) return DEFAULT_STUDIO_VOICE_ID;
  if (LEGACY_VOICE_MIGRATION_MAP[clean]) return LEGACY_VOICE_MIGRATION_MAP[clean];
  if (clean.startsWith('voice-') || clean.startsWith('vi_') || clean.startsWith('en_')) {
    return DEFAULT_STUDIO_VOICE_ID;
  }
  return clean;
}

export function getSelectedStudioVoiceId(): string {
  if (typeof window === 'undefined') return DEFAULT_STUDIO_VOICE_ID;
  const saved = (localStorage.getItem(STORAGE_KEY_SELECTED_EVERAI_VOICE) || '').trim();
  if (!saved) return DEFAULT_STUDIO_VOICE_ID;
  return normalizeVoiceId(saved);
}

export function setSelectedStudioVoiceId(voiceId: string): void {
  if (typeof window === 'undefined') return;
  const clean = normalizeVoiceId(voiceId);
  try {
    localStorage.setItem(STORAGE_KEY_SELECTED_EVERAI_VOICE, clean);
    window.dispatchEvent(new CustomEvent(STUDIO_VOICE_CHANGED_EVENT, { detail: { voiceId: clean } }));
  } catch {}
}

export interface GiongNoiAiVoice {
  id: string;
  name: string;
  gender: 'Nam' | 'Nữ' | 'Male' | 'Female' | string;
  region: string;
  language: string;
  description: string;
  cost: string;
  isSpecial?: boolean;
  isCustom?: boolean;
  createdAt?: string;
}

export type EverAiVoice = GiongNoiAiVoice;

export interface GiongNoiAiAccountInfo {
  logged_in: boolean;
  username: string;
  plan_label: string;
  credits: number;
  limit_chars: number;
}

export const EVERAI_MODELS = [
  {
    id: 'voice-v2-hd',
    name: 'Giọng Nói AI Cloud HD (voice.vemaybaynhauyen.com)',
    description: 'Kết nối trực tiếp API Giọng Nói AI — ưu tiên giọng Giảng Đạo & Tin Tức',
  },
];

export const GIONG_NOI_AI_MODELS = EVERAI_MODELS;

export const GIONG_NOI_AI_VOICES: GiongNoiAiVoice[] = [
  {
    id: 'Giảng Đạo',
    name: 'Giảng Đạo',
    gender: 'Nam',
    region: 'Miền Nam · Giảng Đạo & Lễ Chùa',
    language: 'Việt Nam',
    description:
      'Giọng Giảng Đạo chính thức từ Giọng Nói AI — trầm ấm, trang nghiêm dùng cho Chú Tiểu, giảng đạo, tụng kinh và thuyết minh',
    cost: 'Giới hạn 10.000 ký tự / tác vụ',
    isSpecial: true,
  },
  {
    id: 'Minh Hiếu',
    name: 'Minh Hiếu',
    gender: 'Nam',
    region: 'Miền Trung · Giọng Cộng Đồng',
    language: 'Việt Nam',
    description: 'Giọng đọc Minh Hiếu truyền cảm, sâu sắc cho đạo lý và video tin tức',
    cost: 'Giới hạn 10.000 ký tự / tác vụ',
    isSpecial: true,
  },
  {
    id: 'Thiền Tâm Đức',
    name: 'Thiền Tâm Đức',
    gender: 'Nam',
    region: 'Miền Bắc · Kể Chuyện',
    language: 'Việt Nam',
    description: 'Giọng trầm lắng, điềm đạm phù hợp kể chuyện và triết lý sống',
    cost: 'Giới hạn 10.000 ký tự / tác vụ',
    isSpecial: true,
  },
  {
    id: 'Mai Anh',
    name: 'Mai Anh',
    gender: 'Nữ',
    region: 'Miền Bắc · Phong Cách Tin Tức',
    language: 'Việt Nam',
    description: 'Giọng nữ phát thanh viên VTV / bản tin thời sự sắc nét, rõ ràng',
    cost: 'Giới hạn 10.000 ký tự / tác vụ',
    isSpecial: true,
  },
  {
    id: 'Thùy Dung',
    name: 'Thùy Dung',
    gender: 'Nữ',
    region: 'Miền Nam · Phong Cách Tin Tức',
    language: 'Việt Nam',
    description: 'Giọng nữ miền Nam chuẩn mực, truyền cảm cho bản tin 9:16 & đời sống',
    cost: 'Giới hạn 10.000 ký tự / tác vụ',
  },
  {
    id: 'Minh Đức',
    name: 'Minh Đức',
    gender: 'Nam',
    region: 'Miền Bắc · Phong Cách Tin Tức',
    language: 'Việt Nam',
    description: 'Giọng nam phát thanh viên tin tức thời sự uy tín, mạnh mẽ',
    cost: 'Giới hạn 10.000 ký tự / tác vụ',
  },
  {
    id: 'Minh Triết',
    name: 'Minh Triết',
    gender: 'Nam',
    region: 'Miền Nam · Phong Cách Tin Tức',
    language: 'Việt Nam',
    description: 'Giọng nam thời sự rõ ràng, dứt khoát cho video tin nóng TikTok/Shorts',
    cost: 'Giới hạn 10.000 ký tự / tác vụ',
  },
  {
    id: 'Thiện Minh',
    name: 'Thiện Minh',
    gender: 'Nam',
    region: 'Miền Bắc · Kể Chuyện',
    language: 'Việt Nam',
    description: 'Giọng nam kể chuyện truyền cảm, tự nhiên',
    cost: 'Giới hạn 10.000 ký tự / tác vụ',
  },
  {
    id: 'Ngọc Huyền',
    name: 'Ngọc Huyền',
    gender: 'Nữ',
    region: 'Miền Bắc · Tự Nhiên',
    language: 'Việt Nam',
    description: 'Giọng nữ đọc tự nhiên, dễ nghe',
    cost: 'Giới hạn 10.000 ký tự / tác vụ',
  },
  {
    id: 'Adam',
    name: 'Adam',
    gender: 'Nam',
    region: 'Miền Nam · Tự Nhiên',
    language: 'Việt Nam',
    description: 'Giọng đọc mặc định tự nhiên từ Giọng Nói AI',
    cost: 'Giới hạn 10.000 ký tự / tác vụ',
  },
];

export const EVERAI_VOICES = GIONG_NOI_AI_VOICES;

let liveFetchedVoices: GiongNoiAiVoice[] = [];
let voicesFetchPromise: Promise<GiongNoiAiVoice[]> | null = null;

function mapUpstreamVoiceToGiongNoiAiVoice(raw: {
  name: string;
  description?: string;
  gender?: string;
}): GiongNoiAiVoice {
  const name = String(raw.name || '').trim();
  const desc = String(raw.description || '').trim();
  const genderRaw = String(raw.gender || '').toLowerCase();
  const genderLabel = genderRaw === 'female' || genderRaw === 'nữ' ? 'Nữ' : 'Nam';
  const lower = `${name} ${desc}`.toLowerCase();
  const isSpecial =
    lower.includes('giảng đạo') ||
    lower.includes('minh hiếu') ||
    lower.includes('thiền') ||
    lower.includes('tin tức');

  return {
    id: name,
    name,
    gender: genderLabel,
    region: desc || 'Giọng đọc AI',
    language: 'Việt Nam',
    description: desc ? `${name} — ${desc}` : `Giọng đọc ${name}`,
    cost: 'Giới hạn 10.000 ký tự / tác vụ',
    isSpecial,
  };
}

/**
 * Fetch full live voice catalog from backend (/api/tts/voices -> https://voice.vemaybaynhauyen.com/api/v1/voices)
 * Prioritizing "Giảng Đạo" at the very top of the list.
 */
export async function fetchStudioVoices(forceRefresh = false): Promise<GiongNoiAiVoice[]> {
  if (!forceRefresh && liveFetchedVoices.length > 0) {
    return liveFetchedVoices;
  }
  if (!forceRefresh && voicesFetchPromise) {
    return voicesFetchPromise;
  }

  voicesFetchPromise = (async () => {
    try {
      const endpoint = hasBackend()
        ? resolveApiEndpoint('tts/voices')
        : getCustomBackendUrl()
        ? `${getCustomBackendUrl()!.replace(/\/+$/, '')}/api/tts/voices`
        : 'https://voice.vemaybaynhauyen.com/api/v1/voices';

      const res = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
      if (res.ok) {
        const json = await res.json();
        const rawVoices: Array<{ name: string; description?: string; gender?: string }> = Array.isArray(json?.voices)
          ? json.voices
          : [];
        if (rawVoices.length > 0) {
          const mapped = rawVoices.map(mapUpstreamVoiceToGiongNoiAiVoice);
          mapped.sort((a, b) => {
            const score = (v: GiongNoiAiVoice) => {
              const n = v.name.toLowerCase();
              if (n === 'giảng đạo') return 0;
              if (n === 'minh hiếu') return 1;
              if (n.includes('thiền')) return 2;
              if (v.description.toLowerCase().includes('tin tức')) return 3;
              return 10;
            };
            return score(a) - score(b);
          });
          liveFetchedVoices = mapped;
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent(STUDIO_VOICES_UPDATED_EVENT, { detail: { voices: mapped } }));
          }
          return mapped;
        }
      }
    } catch (err) {
      console.warn('Could not fetch live voices, using built-in catalog:', err);
    } finally {
      voicesFetchPromise = null;
    }
    return GIONG_NOI_AI_VOICES;
  })();

  return voicesFetchPromise;
}

/**
 * Fetch Giọng Nói AI account info (credits, plan_label, limit_chars) via GET /api/tts/me
 */
export async function fetchGiongNoiAiAccount(explicitKey?: string): Promise<{
  ok: boolean;
  hasKey: boolean;
  loggedIn: boolean;
  member?: GiongNoiAiAccountInfo;
  error_message?: string;
}> {
  try {
    let endpoint = resolveApiEndpoint('tts/me');
    if (!hasBackend()) {
      const customBackend = getCustomBackendUrl();
      endpoint = customBackend
        ? `${customBackend.replace(/\/+$/, '')}/api/tts/me`
        : '/api/tts/me';
    }
    const headers: Record<string, string> = {};
    const candidate = (explicitKey || getStoredEverAiKey() || '').trim();
    if (candidate && candidate.startsWith('gnai_')) {
      headers['X-API-Key'] = candidate;
      headers['Authorization'] = `Bearer ${candidate}`;
    }
    const res = await fetch(endpoint, { method: 'GET', headers, signal: AbortSignal.timeout(8000) });
    const data = await res.json().catch(() => null);
    if (data && typeof data === 'object') {
      return data;
    }
    return { ok: false, hasKey: false, loggedIn: false, error_message: `HTTP ${res.status}` };
  } catch (err: any) {
    return { ok: false, hasKey: false, loggedIn: false, error_message: err?.message || 'Network error' };
  }
}

export interface EverAiTtsHistoryItem {
  id: string;
  requestId: string;
  text: string;
  voiceCode: string;
  voiceName: string;
  audioLink: string;
  srtLink?: string;
  createdAt: string;
  characters: number;
  modelId?: string;
  audioType?: string;
}

export type GiongNoiAiTtsHistoryItem = EverAiTtsHistoryItem;

export function getStoredEverAiKey(): string {
  if (typeof window === 'undefined') return '';
  const stored = (
    localStorage.getItem(STORAGE_KEY_EVERAI_KEY) ||
    localStorage.getItem(STORAGE_KEY_LEGACY_EVERAI_KEY) ||
    ''
  ).trim();
  if (!stored || !stored.startsWith('gnai_')) return '';
  return stored;
}

export function setStoredEverAiKey(key: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = key.trim();
  if (!trimmed || !trimmed.startsWith('gnai_')) {
    localStorage.removeItem(STORAGE_KEY_EVERAI_KEY);
    localStorage.removeItem(STORAGE_KEY_LEGACY_EVERAI_KEY);
  } else {
    localStorage.setItem(STORAGE_KEY_EVERAI_KEY, trimmed);
    localStorage.setItem(STORAGE_KEY_LEGACY_EVERAI_KEY, trimmed);
  }
}

export const getStoredGiongNoiAiKey = getStoredEverAiKey;
export const setStoredGiongNoiAiKey = setStoredEverAiKey;

export class EverAiCorsError extends Error {
  isCorsBlocked: boolean = true;
  isGithubPages: boolean = true;
  constructor(message?: string) {
    super(
      message ||
        'Lỗi CORS / Kết nối máy chủ proxy Giọng Nói AI. Vui lòng kiểm tra kết nối backend proxy.'
    );
    this.name = 'GiongNoiAiCorsError';
  }
}

export const GiongNoiAiCorsError = EverAiCorsError;

export async function testEverAiBackendConnection(rawUrl: string): Promise<{
  ok: boolean;
  message: string;
  details?: any;
}> {
  const cleanUrl = rawUrl.trim().replace(/\/+$/, '');
  if (!cleanUrl) {
    return { ok: false, message: 'Vui lòng nhập URL Backend' };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const healthUrl = cleanUrl.endsWith('/api') ? `${cleanUrl}/health` : `${cleanUrl}/api/health`;

    const res = await fetch(healthUrl, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json().catch(() => null);
      return {
        ok: true,
        message: 'Kết nối máy chủ Backend Giọng Nói AI thành công! Sẵn sàng tổng hợp giọng đọc.',
        details: data,
      };
    }

    return {
      ok: false,
      message: `Máy chủ phản hồi HTTP ${res.status}. Vui lòng kiểm tra lại URL.`,
    };
  } catch (err: any) {
    return {
      ok: false,
      message: `Không thể kết nối (${err.message || 'Lỗi mạng hoặc CORS'}).`,
    };
  }
}

function buildHeadersWithOptionalCustomKey(explicitKey?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const candidate = (explicitKey || getStoredEverAiKey() || '').trim();
  if (candidate && candidate.startsWith('gnai_')) {
    headers['X-API-Key'] = candidate;
    headers['Authorization'] = `Bearer ${candidate}`;
  }
  return headers;
}

/**
 * Submit TTS generation job via backend proxy -> POST https://voice.vemaybaynhauyen.com/member-api/tts
 */
export async function createEverAiTtsJob(params: {
  inputText: string;
  voiceCode: string;
  modelId?: string;
  audioType?: 'mp3' | 'wav';
  bitrate?: number;
  speedRate?: number;
  pitchRate?: number;
  volume?: number;
  generateSrt?: boolean;
  callbackUrl?: string;
  apiKey?: string;
}): Promise<{ requestId: string; characters: number; status: number; voice?: string; limitChars?: number }> {
  const sanitizedText = (params.inputText || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

  const resolvedVoice = normalizeVoiceId(params.voiceCode || DEFAULT_STUDIO_VOICE_ID);

  const bodyPayload = {
    text: sanitizedText || params.inputText,
    voice: resolvedVoice,
  };

  let endpoint = resolveApiEndpoint('tts/jobs');
  if (!hasBackend()) {
    const customBackend = getCustomBackendUrl();
    if (customBackend) {
      endpoint = `${customBackend.replace(/\/+$/, '')}/api/tts/jobs`;
    } else {
      endpoint = '/api/tts/jobs';
    }
  }

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: buildHeadersWithOptionalCustomKey(params.apiKey),
      body: JSON.stringify(bodyPayload),
    });
  } catch (networkErr: any) {
    if (isStaticHost) {
      throw new EverAiCorsError();
    }
    throw new Error(
      `Không thể kết nối đến máy chủ Giọng Nói AI (${networkErr.message || 'Lỗi mạng'}).`
    );
  }

  if (!res.ok) {
    const errText = await res.text();
    let errorMessage = '';
    try {
      const parsed = JSON.parse(errText);
      errorMessage = parsed.error_message || parsed.error || parsed.detail || parsed.message || `Lỗi TTS HTTP ${res.status}`;
    } catch {
      errorMessage = errText.slice(0, 150);
    }
    throw new Error(errorMessage || `Lỗi TTS HTTP ${res.status}`);
  }

  const data = await res.json();
  const jobId = data.job_id || data.result?.request_id;
  if (!jobId || data.ok === false || data.status === 0) {
    throw new Error(data.error_message || data.error || data.detail || 'Không khởi tạo được tác vụ Giọng Nói AI');
  }

  return {
    requestId: jobId,
    characters: data.chars || data.result?.characters || bodyPayload.text.length,
    status: 1,
    voice: data.voice || resolvedVoice,
    limitChars: data.limit_chars || data.result?.limit_chars || 10000,
  };
}

export const createGiongNoiAiTtsJob = createEverAiTtsJob;

/**
 * Poll TTS job status via backend proxy -> GET https://voice.vemaybaynhauyen.com/member-api/tts/:jobId
 */
export async function pollEverAiTtsJob(
  requestId: string,
  apiKey?: string
): Promise<{
  isDone: boolean;
  progress: number;
  audioLink?: string;
  srtLink?: string;
  status: string;
  errorMessage?: string;
  duration?: number | null;
  audioExpired?: boolean;
}> {
  let endpoint = resolveApiEndpoint(`tts/jobs/${encodeURIComponent(requestId)}`);
  if (!hasBackend()) {
    const customBackend = getCustomBackendUrl();
    if (customBackend) {
      endpoint = `${customBackend.replace(/\/+$/, '')}/api/tts/jobs/${encodeURIComponent(requestId)}`;
    } else {
      endpoint = `/api/tts/jobs/${encodeURIComponent(requestId)}`;
    }
  }

  const headers: Record<string, string> = {};
  const candidate = (apiKey || getStoredEverAiKey() || '').trim();
  if (candidate && candidate.startsWith('gnai_')) {
    headers['X-API-Key'] = candidate;
    headers['Authorization'] = `Bearer ${candidate}`;
  }

  const res = await fetch(endpoint, { method: 'GET', headers });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Chưa lấy được trạng thái giọng đọc`);
  }

  const data = await res.json();
  if (data.ok === false || data.status === 0) {
    throw new Error(data.error_message || data.error || data.detail || 'Tác vụ Giọng Nói AI thất bại');
  }

  const r = data.result || {};
  const rawStatus = String(data.upstream_status || r.status || data.status || '').toLowerCase();
  const isDone =
    rawStatus === 'done' ||
    rawStatus === 'completed' ||
    rawStatus === 'success' ||
    r.progress === 100 ||
    !!r.audio_link;

  let audioLink: string | undefined = r.audio_link;
  if (isDone && audioLink && audioLink.startsWith('/')) {
    const apiBase = getApiBaseUrl();
    if (apiBase && isStaticHost) {
      audioLink = `${apiBase.replace(/\/api\/?$/, '')}${audioLink}`;
    }
  }

  return {
    isDone,
    progress: r.progress || (isDone ? 100 : 15),
    audioLink,
    srtLink: r.srt_link,
    status: rawStatus || 'running',
    errorMessage: data.error_message || data.error,
    duration: data.duration ?? r.duration ?? null,
    audioExpired: false,
  };
}

export const pollGiongNoiAiTtsJob = pollEverAiTtsJob;

export function getSavedEverAiHistory(): EverAiTtsHistoryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_EVERAI_HISTORY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveEverAiHistoryItem(item: EverAiTtsHistoryItem): void {
  if (typeof window === 'undefined') return;
  try {
    const list = getSavedEverAiHistory();
    const updated = [item, ...list.filter((x) => x.id !== item.id)].slice(0, 30);
    localStorage.setItem(STORAGE_KEY_EVERAI_HISTORY, JSON.stringify(updated));
  } catch {}
}

export function getCustomVoices(): GiongNoiAiVoice[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CUSTOM_VOICES);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCustomVoice(voice: Partial<GiongNoiAiVoice> & { id: string; name: string }): GiongNoiAiVoice[] {
  if (typeof window === 'undefined') return [];
  try {
    const list = getCustomVoices();
    const cleanId = voice.id.trim();
    if (!cleanId) return list;

    const existingIndex = list.findIndex((v) => v.id.toLowerCase() === cleanId.toLowerCase());
    const voiceToSave: GiongNoiAiVoice = {
      id: cleanId,
      name: voice.name.trim() || cleanId,
      gender: (voice.gender as any) || 'Nam',
      region: voice.region?.trim() || 'Tùy chỉnh',
      language: voice.language?.trim() || 'Việt Nam',
      description:
        voice.description?.trim() ||
        `Giọng đọc AI tùy chỉnh (Mã: ${cleanId})`,
      cost: voice.cost || 'Giới hạn 10.000 ký tự / tác vụ',
      isCustom: true,
      createdAt: voice.createdAt || new Date().toISOString(),
    };

    let updated: GiongNoiAiVoice[];
    if (existingIndex >= 0) {
      updated = [...list];
      updated[existingIndex] = voiceToSave;
    } else {
      updated = [voiceToSave, ...list];
    }

    localStorage.setItem(STORAGE_KEY_CUSTOM_VOICES, JSON.stringify(updated));
    return updated;
  } catch {
    return getCustomVoices();
  }
}

export function deleteCustomVoice(id: string): GiongNoiAiVoice[] {
  if (typeof window === 'undefined') return [];
  try {
    const list = getCustomVoices();
    const cleanId = id.trim().toLowerCase();
    const updated = list.filter((v) => v.id.trim().toLowerCase() !== cleanId);
    localStorage.setItem(STORAGE_KEY_CUSTOM_VOICES, JSON.stringify(updated));
    return updated;
  } catch {
    return getCustomVoices();
  }
}

export function getAllEverAiVoices(): GiongNoiAiVoice[] {
  const custom = getCustomVoices();
  const base = liveFetchedVoices.length > 0 ? liveFetchedVoices : GIONG_NOI_AI_VOICES;
  return [...custom, ...base];
}

export const getAllGiongNoiAiVoices = getAllEverAiVoices;

export function exportCustomVoicesJson(): string {
  const custom = getCustomVoices();
  return JSON.stringify(custom, null, 2);
}

export function importCustomVoices(rawJson: string): GiongNoiAiVoice[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(rawJson);
    const items: any[] = Array.isArray(parsed) ? parsed : [parsed];
    const current = getCustomVoices();
    const map = new Map<string, GiongNoiAiVoice>();

    for (const v of current) {
      if (v.id) map.set(v.id.trim().toLowerCase(), v);
    }

    for (const item of items) {
      if (item && item.id && item.name) {
        const cleanId = String(item.id).trim();
        const v: GiongNoiAiVoice = {
          id: cleanId,
          name: String(item.name).trim() || cleanId,
          gender: item.gender || 'Nam',
          region: item.region || 'Tùy chỉnh',
          language: item.language || 'Việt Nam',
          description: item.description || `Giọng đọc AI tùy chỉnh (Mã: ${cleanId})`,
          cost: item.cost || 'Giới hạn 10.000 ký tự / tác vụ',
          isCustom: true,
          createdAt: item.createdAt || new Date().toISOString(),
        };
        map.set(cleanId.toLowerCase(), v);
      }
    }

    const updated = Array.from(map.values());
    localStorage.setItem(STORAGE_KEY_CUSTOM_VOICES, JSON.stringify(updated));
    return updated;
  } catch (err: any) {
    throw new Error(`Định dạng JSON không hợp lệ: ${err.message}`);
  }
}
