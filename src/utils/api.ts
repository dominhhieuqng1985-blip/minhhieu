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

const DEFAULT_PRODUCTION_RENDER_URL = 'https://minhhieu.onrender.com';

/**
 * Check if running on a static host without an active Node.js server
 */
export const isStaticHost: boolean =
  typeof window !== 'undefined' &&
  (window.location.protocol === 'file:' ||
    /(\.github\.io|\.pages\.dev|\.netlify\.app|\.vercel\.app)$/i.test(window.location.hostname));

/**
 * Whether current origin runs its own Express /api server (localhost, Cloud Run *.run.app, custom full-stack domain)
 */
export function isLocalFullStackOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  if (isStaticHost) return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.run.app') ||
    host.endsWith('.aistudio.google.com')
  );
}

/**
 * Get configured custom backend URL if user deployed server.ts to Render, Railway, etc.
 * On full-stack dev/preview origins (localhost / Cloud Run), always prefer same-origin /api/
 * so hydrated DB preferences from production don't hijack local/preview API requests.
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
    return String(import.meta.env.VITE_BACKEND_URL).trim().replace(/\/$/, '');
  }
  if (isStaticHost) {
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
 * - On local/preview full-stack server: always use same-origin import.meta.env.BASE_URL + 'api/'
 * - On static hosts (GitHub Pages, etc.): use configured custom backend or Render URL
 */
export function getApiBaseUrl(): string | null {
  const customUrl = getCustomBackendUrl();
  if (customUrl) {
    return `${customUrl}/api/`;
  }
  if (!hasBackend()) {
    return null;
  }
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : base + '/'}api/`;
}

// Fallback constant for backwards compatibility
export const API_BASE = `${import.meta.env.BASE_URL || '/'}api/`;

/**
 * Safely resolves an API endpoint path without ever duplicating `/api/api/`.
 * Works identically on localhost, Render, custom domains, and GitHub Pages.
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

/**
 * Safely fetches and parses JSON.
 * Returns clean errors if response is HTML (e.g. fallback error page or offline 404).
 */
export async function safeFetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);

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
