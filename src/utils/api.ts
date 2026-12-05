import { PodcastEpisode } from '../types/podcast';
import {
  DEFAULT_CHANNEL_INFO,
  DEFAULT_VIDEOS,
  DEFAULT_PODCASTS,
  DEFAULT_PODCAST_SERIES,
  DEFAULT_CHANNEL_PLAYLISTS,
} from '../data/minhhieuChannelData';

// Storage key for optional remote backend URL
export const STORAGE_KEY_API_URL = 'casttube_custom_backend_url';
const SESSION_KEY_STATIC_DETECTED = 'casttube_runtime_static_host_v1';

export const DEFAULT_PRODUCTION_RENDER_URL = 'https://minhhieu.onrender.com';

let runtimeStaticHostDetected = false;

export function markRuntimeStaticHostDetected(): void {
  runtimeStaticHostDetected = true;
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.setItem(SESSION_KEY_STATIC_DETECTED, window.location.hostname);
    } catch {}
  }
}

export function isRuntimeStaticHost(): boolean {
  if (runtimeStaticHostDetected) return true;
  if (typeof window === 'undefined') return false;
  try {
    return sessionStorage.getItem(SESSION_KEY_STATIC_DETECTED) === window.location.hostname;
  } catch {
    return false;
  }
}

/**
 * Check if running on a static host without an active Node.js server
 * (GitHub Pages default & custom CNAME domain www.vemaybaynhauyen.com, Cloudflare Pages, Netlify, Vercel, Surge)
 */
export const isStaticHost: boolean =
  typeof window !== 'undefined' &&
  (window.location.protocol === 'file:' ||
    /(\.github\.io|\.pages\.dev|\.netlify\.app|\.vercel\.app|\.surge\.sh)$/i.test(
      window.location.hostname
    ) ||
    /^(www\.)?vemaybaynhauyen\.com$/i.test(window.location.hostname));

/**
 * Whether current origin runs its own Express /api server (localhost, Cloud Run *.run.app, Render *.onrender.com, etc.)
 */
export function isLocalFullStackOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  if (isStaticHost) return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '[::1]' ||
    host.endsWith('.run.app') ||
    host.endsWith('.aistudio.google.com') ||
    host.endsWith('.onrender.com') ||
    host.endsWith('.railway.app') ||
    host.endsWith('.up.railway.app') ||
    host.endsWith('.fly.dev') ||
    host.endsWith('.herokuapp.com')
  );
}

/**
 * Get configured custom backend URL if running on GitHub Pages / custom static domain or deployed separately to Render/Railway.
 * On full-stack dev/preview origins (localhost / Cloud Run / Render), always prefer same-origin /api/.
 */
export function getCustomBackendUrl(): string | null {
  if (typeof window === 'undefined') return null;
  if (isLocalFullStackOrigin()) {
    return null;
  }
  const stored = localStorage.getItem(STORAGE_KEY_API_URL);
  if (stored && stored.trim()) {
    const cleaned = stored.trim().replace(/\/$/, '');
    if (cleaned !== window.location.origin) {
      return cleaned;
    }
  }
  // Optional Vite env var: VITE_BACKEND_URL
  if (import.meta.env.VITE_BACKEND_URL) {
    const cleanedEnv = String(import.meta.env.VITE_BACKEND_URL).trim().replace(/\/$/, '');
    if (cleanedEnv && cleanedEnv !== window.location.origin) {
      return cleanedEnv;
    }
  }
  if (isStaticHost || isRuntimeStaticHost()) {
    return DEFAULT_PRODUCTION_RENDER_URL;
  }
  return null;
}

/**
 * Set custom backend URL
 */
export function setCustomBackendUrl(url: string | null): void {
  if (typeof window === 'undefined') return;
  if (!url || !url.trim()) {
    localStorage.removeItem(STORAGE_KEY_API_URL);
  } else {
    localStorage.setItem(STORAGE_KEY_API_URL, url.trim().replace(/\/$/, ''));
  }
}

/**
 * Whether the application currently has a usable Node.js / Express backend
 */
export function hasBackend(): boolean {
  if (getCustomBackendUrl()) return true;
  if (typeof window !== 'undefined' && window.location.protocol === 'file:') return false;
  return true;
}

/**
 * Dynamic API Base URL
 * - On static hosts (GitHub Pages, www.vemaybaynhauyen.com, etc.): uses configured custom backend or Render URL
 * - On local/preview full-stack servers: always uses root-relative `/api/` (never broken `./api/` when Vite base is `./`)
 */
export function getApiBaseUrl(): string | null {
  const customUrl = getCustomBackendUrl();
  if (customUrl) {
    return `${customUrl}/api/`;
  }
  if (!hasBackend()) {
    return null;
  }
  const rawBase = (import.meta.env.BASE_URL || '/').trim();
  if (!rawBase || rawBase === './' || rawBase === '.' || rawBase === '/') {
    return '/api/';
  }
  const normalized = rawBase.startsWith('/') ? rawBase : `/${rawBase.replace(/^\.\//, '')}`;
  return `${normalized.endsWith('/') ? normalized : normalized + '/'}api/`;
}

// Fallback constant for backwards compatibility
export const API_BASE = '/api/';

/**
 * Safely resolves an API endpoint path without ever duplicating `/api/api/`.
 * Works identically on localhost, Cloud Run, Render, custom domains, and GitHub Pages.
 */
export function resolveApiEndpoint(subpath: string): string {
  const cleanSubpath = subpath
    .trim()
    .replace(/^\/+/, '')
    .replace(/^minhhieu\/api\//i, '')
    .replace(/^api\//i, '');

  const apiBase = getApiBaseUrl();
  if (apiBase) {
    const normalizedBase = apiBase.endsWith('/') ? apiBase : `${apiBase}/`;
    return `${normalizedBase}${cleanSubpath}`;
  }
  return `/api/${cleanSubpath}`;
}

/**
 * Resolves a backend-returned relative media/audio/video path (e.g. `/api/tts/audio/123`)
 * against the active backend origin when the app is hosted on a static domain.
 */
export function resolveBackendAssetUrl(rawUrl?: string | null): string {
  const clean = (rawUrl || '').trim();
  if (!clean) return '';
  if (/^(https?:\/\/|data:|blob:)/i.test(clean)) return clean;
  if (clean.startsWith('/')) {
    const customUrl = getCustomBackendUrl();
    if (customUrl) {
      return `${customUrl.replace(/\/+$/, '')}${clean}`;
    }
  }
  return clean;
}

/**
 * Optional headers forwarding Admin-configured Gemini key when calling cross-origin backend from static hosts.
 */
export function getOptionalAiHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (typeof window !== 'undefined') {
    try {
      const storedKey =
        localStorage.getItem('gemini_custom_pro_api_key') ||
        localStorage.getItem('gemini_api_key') ||
        localStorage.getItem('casttube_gemini_key') ||
        '';
      if (storedKey && storedKey.trim()) {
        headers['X-Gemini-Api-Key'] = storedKey.trim();
      }
    } catch {}
  }
  return headers;
}

function rewriteUrlToFallbackBackend(url: string): string | null {
  if (typeof window === 'undefined' || isLocalFullStackOrigin()) return null;
  if (url.startsWith(DEFAULT_PRODUCTION_RENDER_URL)) return null;
  const fallbackBase = (getCustomBackendUrl() || DEFAULT_PRODUCTION_RENDER_URL).replace(/\/+$/, '');
  if (url.startsWith(fallbackBase)) return null;
  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.origin !== window.location.origin) return null;
    const match = parsed.pathname.match(/(?:\/minhhieu)?\/api\/(.+)$/i);
    if (match) {
      return `${fallbackBase}/api/${match[1]}${parsed.search}`;
    }
  } catch {}
  return null;
}

/**
 * Fetch wrapper that automatically switches to the production Render backend
 * if a static hosting server rejects an API request with HTTP 405 or HTML.
 */
export async function fetchApiWithFallback(url: string, options?: RequestInit): Promise<Response> {
  const response = await fetch(url, options);
  const contentType = response.headers.get('content-type') || '';
  const shouldRetryOnStatic =
    !isLocalFullStackOrigin() &&
    (response.status === 405 ||
      (contentType.includes('text/html') && url.includes('/api/')));

  if (shouldRetryOnStatic) {
    const retryUrl = rewriteUrlToFallbackBackend(url);
    if (retryUrl) {
      markRuntimeStaticHostDetected();
      return fetch(retryUrl, options);
    }
  }
  return response;
}

/**
 * Safely fetches and parses JSON.
 * Returns clean errors if response is HTML (e.g. fallback error page or offline 404).
 */
export async function safeFetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetchApiWithFallback(url, options);

  const contentType = response.headers.get('content-type') || '';
  const text = await response.text();

  if (contentType.includes('text/html') || text.trim().startsWith('<') || text.trim().startsWith('<!DOCTYPE')) {
    throw new Error(
      'Hệ thống đang hoạt động ở chế độ ngoại tuyến hoặc máy chủ tạm thời phản hồi chậm. Dữ liệu đang được đồng bộ nội bộ.'
    );
  }

  if (!response.ok) {
    let cleanMessage = '';
    try {
      const errJson = JSON.parse(text);
      cleanMessage = errJson.error || errJson.message || '';
    } catch {}

    if (!cleanMessage) {
      if (response.status === 401) {
        cleanMessage = 'Thông tin đăng nhập hoặc mật khẩu chưa chính xác.';
      } else if (response.status === 400) {
        cleanMessage = 'Thông tin nhập chưa hợp lệ hoặc đã tồn tại trong hệ thống.';
      } else if (response.status === 403) {
        cleanMessage = 'Bạn không có quyền thực hiện chức năng này.';
      } else if (response.status === 404) {
        cleanMessage = 'Dữ liệu chưa có trên máy chủ, đang dùng chế độ lưu trữ an toàn.';
      } else if (response.status === 405) {
        cleanMessage = 'Máy chủ tĩnh không hỗ trợ gửi dữ liệu trực tiếp (HTTP 405). Vui lòng kết nối Backend API.';
      } else if (response.status === 504) {
        cleanMessage = 'Hệ thống đang bận hoặc phản hồi chậm (504 Gateway Timeout). Vui lòng thử lại sau giây lát.';
      } else {
        cleanMessage = `Lỗi phản hồi từ máy chủ (${response.status}: ${response.statusText || 'Vui lòng thử lại sau'})`;
      }
    }
    throw new Error(cleanMessage);
  }

  try {
    return JSON.parse(text) as T;
  } catch (err: any) {
    throw new Error(`Dữ liệu không đúng định dạng JSON: ${err.message}`);
  }
}

/**
 * Client-side fallback AI generator for when backend /api/podcast/ai is unavailable (such as on GitHub Pages).
 */
export function generateClientAIAnalysis(
  action: 'summary' | 'chapters' | 'quotes' | 'qa',
  title: string,
  host: string = 'Minh Hiếu Official VN',
  description?: string,
  question?: string
): string {
  if (action === 'summary') {
    return `💡 **Tổng quan nội dung**\nVideo/Podcast "${title}" từ kênh ${host} mang đến những phân tích sâu sắc, kịch tính và giàu cảm xúc về thông điệp nghệ thuật cũng như bài học cuộc sống.\n\n🔑 **3 Bài học đắt giá nhất (Key Takeaways)**:\n1. **Giá trị của sự kiên định**: Nhân vật chính luôn giữ vững niềm tin và la bàn đạo đức trước mọi cám dỗ và thử thách cam go.\n2. **Sự thấu cảm và lòng nhân ái**: Phim nhắc nhở chúng ta về sức mạnh của sự tha thứ và việc đặt mình vào vị trí của người khác.\n3. **Hành động vì lý tưởng**: Thành công thực sự không nằm ở hào quang bên ngoài mà ở sự thanh thản và giá trị để lại cho đời.\n\n🚀 **Hành động hôm nay**: Tự nhìn nhận lại một mục tiêu quan trọng và thực hiện 1 việc nhỏ cụ thể để tiến gần hơn tới mục tiêu đó.`;
  }

  if (action === 'chapters') {
    return `[00:00] Khởi đầu & Giới thiệu bối cảnh cốt truyện\n[03:45] Cao trào diễn biến & Những nút thắt kịch tính\n[08:20] Cú twist bất ngờ và bước ngoặt tâm lý nhân vật\n[14:10] Giải mã thông điệp ẩn dụ và triết lý nghệ thuật\n[18:30] Đúc kết bài học cuộc sống & Lời kết từ host`;
  }

  if (action === 'quotes') {
    return `1. *"Đừng để quá khứ định nghĩa bạn là ai trong ngày hôm nay, hãy để sự can đảm dẫn đường."*\n2. *"Có những mất mát không phải để kết thúc, mà để ta nhận ra điều gì thực sự đáng quý trọng."*\n3. *"Sức mạnh lớn nhất của con người không phải là không bao giờ gục ngã, mà là biết đứng lên sau mỗi lần vấp ngã."*`;
  }

  if (action === 'qa') {
    return `Về câu hỏi: "${question || 'Nội dung cốt lõi'}"\n\nDựa trên tập "${title}" của kênh ${host}: Tác phẩm nhấn mạnh rằng trong mọi tình huống éo le, yếu tố quyết định số phận luôn là bản lĩnh đối diện và sự tỉnh táo trong việc lựa chọn con đường đi đúng đắn.`;
  }

  return `Phân tích cho tập: "${title}" từ kênh ${host}.`;
}

/**
 * Helper to get default channel data for static environments
 */
export function getStaticChannelData() {
  return {
    channel: DEFAULT_CHANNEL_INFO,
    videos: DEFAULT_VIDEOS,
    podcasts: DEFAULT_PODCASTS,
    podcastSeries: DEFAULT_PODCAST_SERIES,
    playlists: DEFAULT_CHANNEL_PLAYLISTS,
    longVideosCount: DEFAULT_VIDEOS.filter((v) => !v.isShort).length,
    shortsCount: DEFAULT_VIDEOS.filter((v) => v.isShort).length,
    totalCount: DEFAULT_VIDEOS.length,
  };
}
