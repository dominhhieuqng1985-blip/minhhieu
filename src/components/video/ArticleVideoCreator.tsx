import React, { useState, useRef, useEffect } from 'react';
import {
  Video,
  Play,
  Pause,
  RotateCcw,
  Download,
  Link,
  Sparkles,
  ShieldCheck,
  Eye,
  EyeOff,
  Image as ImageIcon,
  BarChart3,
  List,
  GitCommit,
  GitBranch,
  Split,
  Hash,
  Palette,
  Clock,
  Upload,
  AlertTriangle,
  Volume2,
  VolumeX,
  ChevronRight,
  Flame,
  Mic,
  Loader2,
  Radio,
  Tv,
  Subtitles,
  CloudUpload,
  CheckCircle2,
  Calendar,
  Camera,
  Wand2,
  Trash2,
} from 'lucide-react';
import {
  speakViaStudioVoiceApi,
  stopSpeaking,
  synthesizeWithMinhHieuVoice,
} from '../../utils/buddhistAudio';
import {
  DEFAULT_STUDIO_VOICE_ID,
  getAllEverAiVoices,
  getSelectedStudioVoiceId,
  setSelectedStudioVoiceId,
  fetchStudioVoices,
  STUDIO_VOICES_UPDATED_EVENT,
  EverAiVoice,
} from '../../utils/everai';
import {
  fetchApiWithFallback,
  resolveApiEndpoint,
  resolveBackendAssetUrl,
} from '../../utils/api';

export type GraphicType = 'chart' | 'list' | 'timeline' | 'diagram' | 'comparison' | 'big_number';
export type VideoTheme = 'tin-tuc' | 'doi-song' | 'cong-nghe' | 'the-thao';
export type BroadcastStyle = 'vtv' | 'tiktok' | 'editorial';
export type SubtitleStyle = 'broadcast' | 'tiktok' | 'minimal';

export interface SceneItem {
  sceneNumber: number;
  durationSec: number;
  headline: string;
  script: string;
  captionText: string;
  graphicType: GraphicType;
  needsBlur: boolean;
  blurReason: string;
  bgImageUrl?: string;
  photoCredit?: string;
  photoCaption?: string;
}

export interface ArticleImageDetail {
  url: string;
  proxiedUrl: string;
  caption: string;
  credit: string;
}

export interface ArticleVideoData {
  title: string;
  summary: string;
  theme: VideoTheme;
  durationSeconds: number;
  source: string;
  publishDate?: string;
  photoCredit?: string;
  articleUrl?: string;
  communitySafetyReport: {
    isSafe: boolean;
    rating: string;
    warnings: string[];
    sensitiveKeywords: string[];
    recommendedSubstitutions: { original: string; safe: string }[];
    platformTips: {
      tiktok: string;
      shorts: string;
      facebook: string;
    };
  };
  graphics: {
    chart: {
      title: string;
      chartType: 'bar' | 'pie';
      items: { label: string; value: number }[];
    };
    list: {
      title: string;
      items: { icon: string; text: string }[];
    };
    timeline: {
      title: string;
      milestones: { time: string; event: string }[];
    };
    diagram: {
      title: string;
      steps: { step: string; desc: string }[];
    };
    comparison: {
      title: string;
      leftTitle: string;
      leftItems: string[];
      rightTitle: string;
      rightItems: string[];
    };
    big_number: {
      number: string;
      label: string;
      trend: 'up' | 'down' | 'neutral';
    };
  };
  articleImages?: string[];
  imageDetails?: ArticleImageDetail[];
  scenes: SceneItem[];
}

interface SavedVideoProject {
  id: string;
  title: string;
  source: string;
  publishDate: string;
  savedAt: string;
  data: ArticleVideoData;
}

const LOCAL_STORAGE_KEY_CONFIG = 'casttube_article_video_studio_v2';

function toProxiedCanvasUrl(rawUrl?: string): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  if (trimmed.startsWith('/api/')) {
    return resolveBackendAssetUrl(trimmed);
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return resolveApiEndpoint(`article-to-video/proxy-image?url=${encodeURIComponent(trimmed)}`);
  }
  return trimmed;
}

const DEFAULT_VIDEO_DATA: ArticleVideoData = {
  title: 'Đột Phá Công Nghệ Xanh: Giải Pháp Tương Lai Cho Năng Lượng Tái Tạo',
  summary:
    'Nghiên cứu khoa học mới công bố giúp giảm 45% chi phí pin quang điện và nâng hiệu suất lưu trữ năng lượng gấp ba lần.',
  theme: 'tin-tuc',
  durationSeconds: 60,
  source: 'Khoa Học & Đời Sống',
  publishDate: new Date().toLocaleDateString('vi-VN'),
  photoCredit: 'Ảnh tư liệu báo chí / Unsplash',
  communitySafetyReport: {
    isSafe: true,
    rating: 'An Toàn (Chuẩn Mực)',
    warnings: [
      'Ghi rõ nguồn bài báo và ngày đăng để tuân thủ bản quyền thông tin trên TikTok, Shorts và Reels.',
      'Tránh giật tít sai sự thật để bảo vệ uy tín kênh truyền hình / tin tức.',
      'Bật chế độ Làm mờ (Blur) cho các phân cảnh hiện trường nhạy cảm.',
    ],
    sensitiveKeywords: [],
    recommendedSubstitutions: [
      { original: 'chết chóc', safe: 'thiệt hại nghiêm trọng' },
      { original: 'kinh hoàng', safe: 'đáng chú ý' },
    ],
    platformTips: {
      tiktok: '3 giây đầu tiên hiển thị tiêu đề nổi bật kèm phụ đề karaoke dễ đọc.',
      shorts: 'Thời lượng 45-60 giây, gắn rõ nguồn và ngày xuất bản bài báo.',
      facebook: 'Khung hình nhà đài có thanh chạy chữ tin tức tăng tỷ lệ giữ chân.',
    },
  },
  graphics: {
    chart: {
      title: 'Tăng Trưởng Hiệu Suất Năng Lượng',
      chartType: 'bar',
      items: [
        { label: 'Công nghệ cũ', value: 38 },
        { label: 'Thử nghiệm mới', value: 84 },
        { label: 'Kỳ vọng 2026', value: 95 },
      ],
    },
    list: {
      title: '3 Ưu Điểm Đột Phá Được Ghi Nhận',
      items: [
        { icon: '🌱', text: 'Giảm 45% phát thải carbon khi sản xuất' },
        { icon: '🔋', text: 'Tuổi thọ pin lưu trữ kéo dài gấp 3 lần' },
        { icon: '⚡', text: 'Hấp thu quang năng ngay cả khi trời râm' },
      ],
    },
    timeline: {
      title: 'Lộ Trình Triển Khai Thực Tế',
      milestones: [
        { time: 'Quý 1', event: 'Hoàn thiện thử nghiệm phòng thí nghiệm' },
        { time: 'Quý 3', event: 'Triển khai thử nghiệm quy mô 100MW' },
        { time: 'Cuối năm', event: 'Thương mại hóa rộng rãi toàn cầu' },
      ],
    },
    diagram: {
      title: 'Cơ Chế Vận Hành Đột Phá',
      steps: [
        { step: '1. Thu nhận ánh sáng', desc: 'Vật liệu nano perovskite hấp thu đa phổ' },
        { step: '2. Tách điện tử', desc: 'Giảm thiểu hao hụt năng lượng nhiệt' },
        { step: '3. Lưu trữ siêu dẫn', desc: 'Chuyển hóa dòng điện vào lưới tức thời' },
      ],
    },
    comparison: {
      title: 'So Sánh Trước & Sau Đột Phá',
      leftTitle: 'Trước Đây',
      leftItems: ['Chi phí sản xuất cao', 'Hiệu suất đạt 22%', 'Suy giảm sau 5 năm'],
      rightTitle: 'Hiện Nay',
      rightItems: ['Chi phí giảm một nửa', 'Hiệu suất vượt 36.8%', 'Độ bền trên 15 năm'],
    },
    big_number: {
      number: '45%',
      label: 'Mức giảm giá thành sản xuất tấm quang năng',
      trend: 'down',
    },
  },
  articleImages: [
    toProxiedCanvasUrl('https://images.unsplash.com/photo-1509391365360-2e959784a276?w=1080&auto=format&fit=crop&q=80'),
    toProxiedCanvasUrl('https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=1080&auto=format&fit=crop&q=80'),
    toProxiedCanvasUrl('https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9?w=1080&auto=format&fit=crop&q=80'),
    toProxiedCanvasUrl('https://images.unsplash.com/photo-1518770660439-4636190af475?w=1080&auto=format&fit=crop&q=80'),
    toProxiedCanvasUrl('https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=1080&auto=format&fit=crop&q=80'),
  ],
  scenes: [
    {
      sceneNumber: 1,
      durationSec: 10,
      headline: 'ĐỘT PHÁ NĂNG LƯỢNG MỚI',
      script:
        'Một nghiên cứu khoa học vừa được công bố chính thức, mở ra bước ngoặt lớn cho ngành năng lượng tái tạo thế giới.',
      captionText: 'Bước ngoặt lớn cho năng lượng tái tạo toàn cầu',
      graphicType: 'big_number',
      needsBlur: false,
      blurReason: '',
      bgImageUrl: toProxiedCanvasUrl(
        'https://images.unsplash.com/photo-1509391365360-2e959784a276?w=1080&auto=format&fit=crop&q=80'
      ),
    },
    {
      sceneNumber: 2,
      durationSec: 12,
      headline: 'CON SỐ BIẾT NÓI',
      script:
        'Theo số liệu thống kê từ bài báo, hiệu suất lưu trữ đã tăng vọt từ 38 phần trăm lên tới hơn 84 phần trăm trong thực tế.',
      captionText: 'Hiệu suất lưu trữ tăng vọt từ 38% lên 84%',
      graphicType: 'chart',
      needsBlur: false,
      blurReason: '',
      bgImageUrl: toProxiedCanvasUrl(
        'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=1080&auto=format&fit=crop&q=80'
      ),
    },
    {
      sceneNumber: 3,
      durationSec: 13,
      headline: '3 ƯU ĐIỂM VƯỢT TRỘI',
      script:
        'Ba điểm then chốt gồm giảm 45 phần trăm phát thải, nhân ba tuổi thọ pin và hấp thu quang năng cả khi trời râm.',
      captionText: 'Giảm 45% phát thải - Tuổi thọ pin bền gấp 3 lần',
      graphicType: 'list',
      needsBlur: false,
      blurReason: '',
      bgImageUrl: toProxiedCanvasUrl(
        'https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9?w=1080&auto=format&fit=crop&q=80'
      ),
    },
    {
      sceneNumber: 4,
      durationSec: 12,
      headline: 'SO SÁNH THỰC TẾ',
      script:
        'So với công nghệ cũ đắt đỏ, giải pháp mới mang lại độ bền trên 15 năm với chi phí sản xuất thấp hơn một nửa.',
      captionText: 'Độ bền trên 15 năm - Chi phí giảm một nửa',
      graphicType: 'comparison',
      needsBlur: false,
      blurReason: '',
      bgImageUrl: toProxiedCanvasUrl(
        'https://images.unsplash.com/photo-1518770660439-4636190af475?w=1080&auto=format&fit=crop&q=80'
      ),
    },
    {
      sceneNumber: 5,
      durationSec: 13,
      headline: 'LỘ TRÌNH ỨNG DỤNG',
      script:
        'Dự kiến ngay trong năm nay, công nghệ sẽ được đưa vào sản xuất thương mại và áp dụng rộng rãi trên toàn cầu.',
      captionText: 'Sẵn sàng thương mại hóa ngay trong năm nay',
      graphicType: 'timeline',
      needsBlur: false,
      blurReason: '',
      bgImageUrl: toProxiedCanvasUrl(
        'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=1080&auto=format&fit=crop&q=80'
      ),
    },
  ],
};

function wrapCanvasTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines - 1) {
        // Put remainder in last line truncated if needed
        const restWords = words.slice(words.indexOf(w));
        let last = restWords.join(' ');
        while (last.length > 4 && ctx.measureText(last + '...').width > maxWidth) {
          last = last.slice(0, -1);
        }
        lines.push(restWords.join(' ').length > last.length ? `${last.trim()}...` : last);
        return lines;
      }
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function formatSrtTime(secondsTotal: number): string {
  const ms = Math.max(0, Math.round(secondsTotal * 1000));
  const hrs = Math.floor(ms / 3600000);
  const mins = Math.floor((ms % 3600000) / 60000);
  const secs = Math.floor((ms % 60000) / 1000);
  const remMs = ms % 1000;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(remMs).padStart(3, '0')}`;
}

interface ArticleVideoCreatorProps {
  onShowToast?: (msg: string) => void;
  onSendToTTS?: (text: string) => void;
}

export const ArticleVideoCreator: React.FC<ArticleVideoCreatorProps> = ({
  onShowToast = () => {},
  onSendToTTS,
}) => {
  // Input Form & Studio Settings State
  const [articleUrl, setArticleUrl] = useState<string>('');
  const [rawArticleText, setRawArticleText] = useState<string>('');
  const [targetDuration, setTargetDuration] = useState<number>(60);
  const [selectedTheme, setSelectedTheme] = useState<VideoTheme>('tin-tuc');
  const [broadcastStyle, setBroadcastStyle] = useState<BroadcastStyle>('vtv');
  const [brandName, setBrandName] = useState<string>('BẢN TIN 24H');
  const [brandLogoUrl, setBrandLogoUrl] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState<boolean>(false);

  // Subtitles State
  const [showSubtitles, setShowSubtitles] = useState<boolean>(true);
  const [subtitleStyle, setSubtitleStyle] = useState<SubtitleStyle>('broadcast');

  // Data Sync State (Neon PostgreSQL)
  const [isSyncingSettings, setIsSyncingSettings] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const [savedProjects, setSavedProjects] = useState<SavedVideoProject[]>([]);

  // Studio Voice Integration State (voice.vemaybaynhauyen.com)
  const [allStudioVoices, setAllStudioVoices] = useState<EverAiVoice[]>(() => getAllEverAiVoices());
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(() => getSelectedStudioVoiceId());
  const [voiceSpeed, setVoiceSpeed] = useState<number>(1.0);
  const [sceneAudios, setSceneAudios] = useState<Record<number, string>>({});
  const [isBatchSynthesizing, setIsBatchSynthesizing] = useState<boolean>(false);
  const [batchProgress, setBatchProgress] = useState<number>(0);
  const [batchStatus, setBatchStatus] = useState<string>('');
  const [isAutoPipelineRunning, setIsAutoPipelineRunning] = useState<boolean>(false);
  const [autoPipelineStep, setAutoPipelineStep] = useState<string>('');
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastPlayedPreviewSceneRef = useRef<number>(-1);

  // Sensitive & Blur controls
  const [enableBlur, setEnableBlur] = useState<boolean>(true);
  const [blurRadius, setBlurRadius] = useState<number>(12);

  // Active Video Data & Playback State
  const [videoData, setVideoData] = useState<ArticleVideoData>(DEFAULT_VIDEO_DATA);
  const [currentSceneIdx, setCurrentSceneIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playProgress, setPlayProgress] = useState<number>(0); // 0 to 1
  const [isSpeakingVoice, setIsSpeakingVoice] = useState<boolean>(false);

  // Video Exporting State
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportStatusLabel, setExportStatusLabel] = useState<string>('');

  // Active Graphic Tab View in Editor
  const [previewGraphicType, setPreviewGraphicType] = useState<GraphicType>('big_number');

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  // Image Element Cache for smooth Canvas rendering & CORS-safe video recording
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [imagesVersion, setImagesVersion] = useState<number>(0);

  // Save/Sync settings helper to Neon PostgreSQL + LocalStorage
  const persistSettingsToData = async (
    overrides?: Partial<{
      brandName: string;
      brandLogoUrl: string | null;
      broadcastStyle: BroadcastStyle;
      selectedTheme: VideoTheme;
      targetDuration: number;
      selectedVoiceId: string;
      voiceSpeed: number;
      showSubtitles: boolean;
      subtitleStyle: SubtitleStyle;
      enableBlur: boolean;
      blurRadius: number;
      savedProjects: SavedVideoProject[];
    }>,
    silent = false
  ) => {
    const payload = {
      brandName: overrides?.brandName ?? brandName,
      brandLogoUrl: overrides?.brandLogoUrl !== undefined ? overrides.brandLogoUrl : brandLogoUrl,
      broadcastStyle: overrides?.broadcastStyle ?? broadcastStyle,
      selectedTheme: overrides?.selectedTheme ?? selectedTheme,
      targetDuration: overrides?.targetDuration ?? targetDuration,
      selectedVoiceId: overrides?.selectedVoiceId ?? selectedVoiceId,
      voiceSpeed: overrides?.voiceSpeed ?? voiceSpeed,
      showSubtitles: overrides?.showSubtitles ?? showSubtitles,
      subtitleStyle: overrides?.subtitleStyle ?? subtitleStyle,
      enableBlur: overrides?.enableBlur ?? enableBlur,
      blurRadius: overrides?.blurRadius ?? blurRadius,
      savedProjects: overrides?.savedProjects ?? savedProjects,
    };

    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_CONFIG, JSON.stringify(payload));
    } catch {}

    setIsSyncingSettings(true);
    try {
      const res = await fetchApiWithFallback(resolveApiEndpoint('article-to-video/settings'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data?.success) {
        const nowStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
        setLastSyncedAt(nowStr);
        if (!silent) {
          onShowToast('☁️ Đã lưu logo, thương hiệu & cài đặt lên Neon Data!');
        }
      } else if (!silent) {
        onShowToast(data?.message || 'Đã lưu cục bộ (chưa đồng bộ được Neon Data)');
      }
    } catch {
      if (!silent) {
        onShowToast('Đã lưu cài đặt vào trình duyệt.');
      }
    } finally {
      setIsSyncingSettings(false);
    }
  };

  // Load live Studio voices + hydrate saved settings from Neon DB on mount
  useEffect(() => {
    // 1. Live Voice Catalog
    fetchStudioVoices()
      .then((voices) => {
        if (voices.length > 0) setAllStudioVoices(voices);
      })
      .catch(() => {});

    const handleVoicesEvent = (ev: any) => {
      if (Array.isArray(ev?.detail?.voices)) {
        setAllStudioVoices(ev.detail.voices);
      }
    };
    window.addEventListener(STUDIO_VOICES_UPDATED_EVENT, handleVoicesEvent);

    // 2. Hydrate from localStorage first for instant UI
    try {
      const localRaw = localStorage.getItem(LOCAL_STORAGE_KEY_CONFIG);
      if (localRaw) {
        const c = JSON.parse(localRaw);
        if (c.brandName) setBrandName(c.brandName);
        if (c.brandLogoUrl) setBrandLogoUrl(c.brandLogoUrl);
        if (c.broadcastStyle) setBroadcastStyle(c.broadcastStyle);
        if (c.selectedTheme) setSelectedTheme(c.selectedTheme);
        if (c.targetDuration) setTargetDuration(c.targetDuration);
        if (c.selectedVoiceId) setSelectedVoiceId(c.selectedVoiceId);
        if (c.voiceSpeed) setVoiceSpeed(c.voiceSpeed);
        if (typeof c.showSubtitles === 'boolean') setShowSubtitles(c.showSubtitles);
        if (c.subtitleStyle) setSubtitleStyle(c.subtitleStyle);
        if (typeof c.enableBlur === 'boolean') setEnableBlur(c.enableBlur);
        if (c.blurRadius) setBlurRadius(c.blurRadius);
        if (Array.isArray(c.savedProjects)) setSavedProjects(c.savedProjects);
      }
    } catch {}

    // 3. Hydrate from Neon PostgreSQL Data
    fetchApiWithFallback(resolveApiEndpoint('article-to-video/settings'))
      .then((r) => r.json())
      .then((res) => {
        const c = res?.config;
        if (res?.success && c) {
          if (c.brandName) setBrandName(c.brandName);
          if (c.brandLogoUrl) setBrandLogoUrl(c.brandLogoUrl);
          if (c.broadcastStyle) setBroadcastStyle(c.broadcastStyle);
          if (c.selectedTheme) setSelectedTheme(c.selectedTheme);
          if (c.targetDuration) setTargetDuration(c.targetDuration);
          if (c.selectedVoiceId) setSelectedVoiceId(c.selectedVoiceId);
          if (c.voiceSpeed) setVoiceSpeed(c.voiceSpeed);
          if (typeof c.showSubtitles === 'boolean') setShowSubtitles(c.showSubtitles);
          if (c.subtitleStyle) setSubtitleStyle(c.subtitleStyle);
          if (typeof c.enableBlur === 'boolean') setEnableBlur(c.enableBlur);
          if (c.blurRadius) setBlurRadius(c.blurRadius);
          if (Array.isArray(c.savedProjects)) {
            setSavedProjects(c.savedProjects);
          }
          setLastSyncedAt(
            new Date(c.updatedAt || Date.now()).toLocaleTimeString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
            })
          );
        }
      })
      .catch(() => {});

    return () => {
      window.removeEventListener(STUDIO_VOICES_UPDATED_EVENT, handleVoicesEvent);
    };
  }, []);

  // Sync voice changes with global Studio Giọng Nói selection
  const handleSelectVoice = (id: string) => {
    setSelectedVoiceId(id);
    setSelectedStudioVoiceId(id);
    persistSettingsToData({ selectedVoiceId: id }, true);
    onShowToast(`🎙️ Đã chọn giọng đọc: ${allStudioVoices.find((v) => v.id === id)?.name || id}`);
  };

  // Preload helper returning a Promise so A->Z pipeline & Export wait for crisp images
  const preloadImageUrl = (rawUrl: string): Promise<HTMLImageElement | null> => {
    const safeUrl = toProxiedCanvasUrl(rawUrl);
    if (!safeUrl) return Promise.resolve(null);
    const existing = imageCacheRef.current.get(safeUrl) || imageCacheRef.current.get(rawUrl);
    if (existing && existing.complete && existing.naturalWidth > 0) {
      return Promise.resolve(existing);
    }
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        imageCacheRef.current.set(safeUrl, img);
        if (rawUrl !== safeUrl) imageCacheRef.current.set(rawUrl, img);
        setImagesVersion((v) => v + 1);
        resolve(img);
      };
      img.onerror = () => {
        resolve(null);
      };
      img.src = safeUrl;
    });
  };

  // Preload all scene images and brand logo automatically
  useEffect(() => {
    const urlsToPreload: string[] = [];
    if (brandLogoUrl) urlsToPreload.push(brandLogoUrl);
    videoData.scenes.forEach((sc) => {
      if (sc.bgImageUrl) urlsToPreload.push(sc.bgImageUrl);
    });
    if (videoData.articleImages) {
      videoData.articleImages.forEach((img) => urlsToPreload.push(img));
    }
    urlsToPreload.forEach((u) => {
      preloadImageUrl(u);
    });
  }, [videoData.scenes, videoData.articleImages, brandLogoUrl]);

  // Set image for current scene (automatically routed through CORS proxy if external URL)
  const handleSetCurrentSceneImage = (imgUrl: string) => {
    const proxied = toProxiedCanvasUrl(imgUrl);
    setVideoData((prev) => {
      const updatedScenes = [...prev.scenes];
      if (updatedScenes[currentSceneIdx]) {
        updatedScenes[currentSceneIdx] = {
          ...updatedScenes[currentSceneIdx],
          bgImageUrl: proxied,
        };
      }
      return { ...prev, scenes: updatedScenes };
    });
    preloadImageUrl(proxied);
    onShowToast(`🖼️ Đã cập nhật ảnh minh họa cho Phân cảnh ${currentSceneIdx + 1}!`);
  };

  // Upload custom image for current scene
  const handleSceneImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          handleSetCurrentSceneImage(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Upload & compress brand logo PNG/JPG and immediately sync to Neon Data
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      if (!rawDataUrl) return;

      const tmpImg = new Image();
      tmpImg.onload = () => {
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(tmpImg.width, tmpImg.height));
        const w = Math.max(32, Math.round(tmpImg.width * scale));
        const h = Math.max(32, Math.round(tmpImg.height * scale));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const cctx = c.getContext('2d');
        let finalLogo = rawDataUrl;
        if (cctx) {
          cctx.drawImage(tmpImg, 0, 0, w, h);
          finalLogo = c.toDataURL('image/png');
        }
        setBrandLogoUrl(finalLogo);
        preloadImageUrl(finalLogo);
        persistSettingsToData({ brandLogoUrl: finalLogo }, false);
      };
      tmpImg.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Toggle blur for current scene
  const handleToggleSceneBlur = () => {
    setVideoData((prev) => {
      const updatedScenes = [...prev.scenes];
      if (updatedScenes[currentSceneIdx]) {
        const nextBlur = !updatedScenes[currentSceneIdx].needsBlur;
        updatedScenes[currentSceneIdx] = {
          ...updatedScenes[currentSceneIdx],
          needsBlur: nextBlur,
          blurReason: nextBlur
            ? 'Làm mờ chủ động theo tiêu chuẩn cộng đồng để bảo vệ người xem'
            : '',
        };
      }
      return { ...prev, scenes: updatedScenes };
    });
    onShowToast('🛡️ Đã cập nhật trạng thái làm mờ tiêu chuẩn cộng đồng!');
  };

  // Extract article via API (returns null on failure, or extracted ArticleVideoData)
  const runExtractArticle = async (): Promise<ArticleVideoData | null> => {
    if (!articleUrl.trim() && !rawArticleText.trim()) {
      onShowToast('Vui lòng dán link bài báo hoặc nội dung bài báo.');
      return null;
    }

    setIsExtracting(true);
    try {
      const res = await fetchApiWithFallback(resolveApiEndpoint('article-to-video/extract-article'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: articleUrl.trim(),
          rawContent: rawArticleText.trim(),
          durationSeconds: targetDuration,
          theme: selectedTheme,
        }),
      });

      const resData = await res.json();
      if (resData.success && resData.data) {
        const extracted: ArticleVideoData = resData.data;
        setVideoData(extracted);
        setSceneAudios({});
        setCurrentSceneIdx(0);
        setPlayProgress(0);
        setIsPlaying(false);
        setPreviewGraphicType(extracted.scenes[0]?.graphicType || 'big_number');

        // Save into savedProjects & sync to Neon Data
        const newProject: SavedVideoProject = {
          id: `proj_${Date.now()}`,
          title: extracted.title,
          source: extracted.source,
          publishDate: extracted.publishDate || new Date().toLocaleDateString('vi-VN'),
          savedAt: new Date().toLocaleString('vi-VN'),
          data: extracted,
        };
        const nextProjects = [newProject, ...savedProjects.filter((p) => p.title !== extracted.title)].slice(0, 6);
        setSavedProjects(nextProjects);
        persistSettingsToData({ savedProjects: nextProjects }, true);

        // Preload images in parallel
        await Promise.all([
          ...(extracted.articleImages || []).slice(0, 8).map((u) => preloadImageUrl(u)),
          ...extracted.scenes.map((sc) => (sc.bgImageUrl ? preloadImageUrl(sc.bgImageUrl) : Promise.resolve(null))),
        ]);

        onShowToast('✅ Đã trích xuất bài báo, viết lại kịch bản mới & tải ảnh báo chí!');
        return extracted;
      } else {
        onShowToast(resData.message || 'Không thể trích xuất bài báo.');
        return null;
      }
    } catch (err: any) {
      console.error(err);
      onShowToast('Lỗi kết nối máy chủ khi phân tích bài báo.');
      return null;
    } finally {
      setIsExtracting(false);
    }
  };

  const handleExtractArticle = () => {
    runExtractArticle();
  };

  // Synthesize all scenes' voiceover & align scene durations to exact audio durations
  const runBatchSynthesizeAllAudio = async (
    targetData: ArticleVideoData
  ): Promise<{ audios: Record<number, string>; updatedData: ArticleVideoData }> => {
    if (targetData.scenes.length === 0) {
      return { audios: {}, updatedData: targetData };
    }
    setIsBatchSynthesizing(true);
    setBatchProgress(5);
    setBatchStatus('Đang kết nối API Studio Giọng Nói (voice.vemaybaynhauyen.com)...');

    const newAudios: Record<number, string> = {};
    const updatedScenes = [...targetData.scenes];
    let successCount = 0;

    for (let i = 0; i < updatedScenes.length; i++) {
      const sc = updatedScenes[i];
      setBatchStatus(`Đang tạo giọng đọc cảnh ${i + 1}/${updatedScenes.length}: ${sc.headline}...`);
      try {
        const audioUrl = await synthesizeWithMinhHieuVoice(
          sc.script,
          (prog) => setBatchProgress(Math.round(((i + prog / 100) / updatedScenes.length) * 100)),
          selectedVoiceId,
          voiceSpeed
        );
        if (audioUrl) {
          newAudios[i] = audioUrl;
          successCount++;
          // Measure real MP3 duration so video & subtitles align 100% with speech
          try {
            const audioEl = new Audio(audioUrl);
            const dur = await new Promise<number>((resolve) => {
              const timer = setTimeout(() => resolve(0), 3500);
              audioEl.onloadedmetadata = () => {
                clearTimeout(timer);
                resolve(Number.isFinite(audioEl.duration) ? audioEl.duration : 0);
              };
              audioEl.onerror = () => {
                clearTimeout(timer);
                resolve(0);
              };
            });
            if (dur > 1.2) {
              updatedScenes[i] = {
                ...sc,
                durationSec: Math.max(4, Math.ceil(dur / voiceSpeed) + 1),
              };
            }
          } catch {}
        }
      } catch (err: any) {
        console.warn(`Error synthesizing scene ${i + 1}:`, err);
      }
    }

    const updatedData = { ...targetData, scenes: updatedScenes };
    setVideoData(updatedData);
    setSceneAudios(newAudios);
    setIsBatchSynthesizing(false);
    setBatchProgress(100);
    setBatchStatus(`✅ Đã tạo giọng đọc & khớp thời lượng cho ${successCount}/${updatedScenes.length} phân cảnh!`);
    onShowToast(`🎙️ Đã tạo xong ${successCount} phân cảnh giọng đọc AI!`);
    return { audios: newAudios, updatedData };
  };

  const handleSynthesizeAllAudio = () => {
    runBatchSynthesizeAllAudio(videoData);
  };

  // Calculate current scene based on progress
  const totalDuration = videoData.scenes.reduce((acc, s) => acc + s.durationSec, 0) || 60;
  const currentElapsedSec = playProgress * totalDuration;

  const getActiveSceneInfo = (elapsedSec: number, scenes: SceneItem[]) => {
    let acc = 0;
    for (let i = 0; i < scenes.length; i++) {
      const start = acc;
      const dur = scenes[i].durationSec || 8;
      acc += dur;
      if (elapsedSec <= acc || i === scenes.length - 1) {
        const localFrac = Math.max(0, Math.min(1, (elapsedSec - start) / dur));
        return { index: i, scene: scenes[i], sceneFraction: localFrac };
      }
    }
    return { index: 0, scene: scenes[0], sceneFraction: 0 };
  };

  const activeSceneInfo = getActiveSceneInfo(currentElapsedSec, videoData.scenes);

  useEffect(() => {
    if (activeSceneInfo.index !== currentSceneIdx) {
      setCurrentSceneIdx(activeSceneInfo.index);
      if (activeSceneInfo.scene) {
        setPreviewGraphicType(activeSceneInfo.scene.graphicType);
      }
    }
  }, [activeSceneInfo.index]);

  // Synchronized preview voice playback when isPlaying changes scene
  useEffect(() => {
    if (!isPlaying) {
      lastPlayedPreviewSceneRef.current = -1;
      return;
    }
    if (lastPlayedPreviewSceneRef.current !== currentSceneIdx) {
      lastPlayedPreviewSceneRef.current = currentSceneIdx;
      const url = sceneAudios[currentSceneIdx];
      if (url) {
        if (activeAudioRef.current) {
          activeAudioRef.current.pause();
        }
        const audio = new Audio(url);
        audio.playbackRate = voiceSpeed;
        activeAudioRef.current = audio;
        audio.play().catch(() => {});
      }
    }
  }, [isPlaying, currentSceneIdx, sceneAudios, voiceSpeed]);

  // Video playback loop
  useEffect(() => {
    if (!isPlaying) {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      return;
    }

    startTimeRef.current = performance.now() - playProgress * totalDuration * 1000;

    const tick = (now: number) => {
      const elapsed = (now - startTimeRef.current) / 1000;
      const nextProgress = Math.min(1, elapsed / totalDuration);
      setPlayProgress(nextProgress);

      if (nextProgress >= 1) {
        setIsPlaying(false);
        setPlayProgress(0);
        if (activeAudioRef.current) {
          activeAudioRef.current.pause();
        }
      } else {
        animationFrameRef.current = requestAnimationFrame(tick);
      }
    };

    animationFrameRef.current = requestAnimationFrame(tick);
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [isPlaying, totalDuration]);

  const togglePlay = () => {
    if (isPlaying && activeAudioRef.current) {
      activeAudioRef.current.pause();
    }
    if (playProgress >= 1) {
      setPlayProgress(0);
    }
    setIsPlaying(!isPlaying);
  };

  const stopAllAudio = () => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.currentTime = 0;
      activeAudioRef.current = null;
    }
    stopSpeaking();
    setIsSpeakingVoice(false);
  };

  // Audio Voiceover reading for current scene
  const handleSpeakCurrentScene = async () => {
    if (isSpeakingVoice) {
      stopAllAudio();
      return;
    }

    const currentScene = videoData.scenes[currentSceneIdx];
    if (!currentScene) return;

    setIsSpeakingVoice(true);

    const cachedUrl = sceneAudios[currentSceneIdx];
    if (cachedUrl) {
      try {
        const audio = new Audio(cachedUrl);
        activeAudioRef.current = audio;
        audio.playbackRate = voiceSpeed;
        audio.onended = () => {
          setIsSpeakingVoice(false);
          activeAudioRef.current = null;
        };
        audio.onerror = () => {
          setIsSpeakingVoice(false);
          activeAudioRef.current = null;
        };
        await audio.play();
        return;
      } catch (err) {
        console.warn('Cached audio playback error:', err);
      }
    }

    try {
      const url = await synthesizeWithMinhHieuVoice(
        currentScene.script,
        undefined,
        selectedVoiceId,
        voiceSpeed
      );
      if (url) {
        setSceneAudios((prev) => ({ ...prev, [currentSceneIdx]: url }));
        const audio = new Audio(url);
        activeAudioRef.current = audio;
        audio.playbackRate = voiceSpeed;
        audio.onended = () => {
          setIsSpeakingVoice(false);
          activeAudioRef.current = null;
        };
        audio.onerror = () => {
          setIsSpeakingVoice(false);
          activeAudioRef.current = null;
        };
        await audio.play();
      }
    } catch {
      await speakViaStudioVoiceApi(currentScene.script, {
        voiceId: selectedVoiceId,
        speedRate: voiceSpeed,
        onEnd: () => setIsSpeakingVoice(false),
        onError: () => setIsSpeakingVoice(false),
      });
    }
  };

  // Export .SRT subtitle file synced to scenes
  const handleDownloadSrt = () => {
    let cursor = 0;
    const blocks = videoData.scenes.map((sc, idx) => {
      const start = cursor;
      const end = cursor + sc.durationSec;
      cursor = end;
      return `${idx + 1}\n${formatSrtTime(start)} --> ${formatSrtTime(end)}\n${sc.script || sc.captionText}\n`;
    });
    const blob = new Blob([blocks.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `phu_de_916_${Date.now()}.srt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onShowToast('📄 Đã tải file phụ đề (.SRT) đồng bộ phân cảnh!');
  };

  // Draw 9:16 Video Frame onto HTML5 Canvas with VTV/TikTok/Editorial Broadcast Presets, Logo, Credits, Date & Subtitles
  const drawFrameOnCanvas = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    scene: SceneItem,
    globalFraction: number,
    sceneFraction: number,
    activeData: ArticleVideoData = videoData
  ) => {
    const isVtv = broadcastStyle === 'vtv';
    const isTiktok = broadcastStyle === 'tiktok';

    // 1. Background Fill according to Theme & Broadcast Style
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    if (isVtv) {
      bgGrad.addColorStop(0, '#0b1630');
      bgGrad.addColorStop(0.45, '#111d3a');
      bgGrad.addColorStop(1, '#060a17');
    } else if (selectedTheme === 'tin-tuc') {
      bgGrad.addColorStop(0, '#220606');
      bgGrad.addColorStop(0.4, '#18080b');
      bgGrad.addColorStop(1, '#050508');
    } else if (selectedTheme === 'doi-song') {
      bgGrad.addColorStop(0, '#04221b');
      bgGrad.addColorStop(0.45, '#072a23');
      bgGrad.addColorStop(1, '#050f0d');
    } else if (selectedTheme === 'cong-nghe') {
      bgGrad.addColorStop(0, '#090d28');
      bgGrad.addColorStop(0.5, '#130e34');
      bgGrad.addColorStop(1, '#050711');
    } else {
      bgGrad.addColorStop(0, '#261204');
      bgGrad.addColorStop(0.45, '#351705');
      bgGrad.addColorStop(1, '#0c0704');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Ambient Blurred Backdrop Image for Broadcast Depth
    const cachedBg =
      (scene.bgImageUrl &&
        (imageCacheRef.current.get(scene.bgImageUrl) ||
          imageCacheRef.current.get(toProxiedCanvasUrl(scene.bgImageUrl)))) ||
      null;

    if (cachedBg && cachedBg.complete && cachedBg.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = isTiktok ? 0.42 : 0.25;
      ctx.filter = 'blur(18px)';
      ctx.drawImage(cachedBg, -30, -30, width + 60, height + 60);
      ctx.restore();

      ctx.fillStyle = isVtv ? 'rgba(8, 15, 36, 0.72)' : 'rgba(5, 7, 15, 0.68)';
      ctx.fillRect(0, 0, width, height);
    }

    // Subtle broadcast grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 1;
    for (let y = 0; y < height; y += 72) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // 2. TOP BROADCAST HEADER BAR & LOGO (Y: 0 to 105px)
    const themeBadges: Record<VideoTheme, { label: string; color: string }> = {
      'tin-tuc': { label: 'TRỰC TIẾP · TIN TỨC', color: '#dc2626' },
      'doi-song': { label: 'ĐỜI SỐNG · XÃ HỘI', color: '#059669' },
      'cong-nghe': { label: 'CÔNG NGHỆ · ĐỔI MỚI', color: '#7c3aed' },
      'the-thao': { label: 'THỂ THAO 24/7', color: '#ea580c' },
    };
    const tBadge = themeBadges[selectedTheme];

    if (isVtv) {
      // VTV-style Crimson & Navy Top Studio Strip
      const topStrip = ctx.createLinearGradient(0, 0, width, 0);
      topStrip.addColorStop(0, '#991b1b');
      topStrip.addColorStop(0.55, '#dc2626');
      topStrip.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = topStrip;
      ctx.fillRect(0, 0, width, 86);

      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(0, 86, width, 4);
    } else if (isTiktok) {
      // TikTok Viral Top Hook Strip
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(0, 0, width, 88);
    }

    // Draw Brand Logo inside top-left broadcast bug if uploaded
    const cachedLogo = brandLogoUrl ? imageCacheRef.current.get(brandLogoUrl) : null;
    let badgeStartX = width * 0.055;
    if (cachedLogo && cachedLogo.complete && cachedLogo.naturalWidth > 0) {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(width * 0.05, 16, 56, 56, 12);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(width * 0.05 + 3, 19, 50, 50, 10);
      ctx.clip();
      ctx.drawImage(cachedLogo, width * 0.05 + 3, 19, 50, 50);
      ctx.restore();
      badgeStartX = width * 0.05 + 68;
    }

    // Channel Brand Name + Live Pill
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px sans-serif';
    ctx.fillText(brandName.slice(0, 22), badgeStartX, 42);

    ctx.fillStyle = isVtv ? '#fde68a' : '#f87171';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`● ${tBadge.label}`, badgeStartX, 66);

    // Date & Source Chip on Top Right
    const pubDateStr = activeData.publishDate || new Date().toLocaleDateString('vi-VN');
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.roundRect(width - 205, 20, 175, 46, 10);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`📅 ${pubDateStr}`, width - 42, 41);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '12px sans-serif';
    ctx.fillText(activeData.source.slice(0, 22), width - 42, 58);

    // Optional Bold Viral Hook Header for TikTok Reels
    let photoTopY = 104;
    if (isTiktok) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.roundRect(width * 0.05, 98, width * 0.9, 68, 14);
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.font = '900 23px sans-serif';
      ctx.textAlign = 'center';
      const hookLines = wrapCanvasTextLines(ctx, activeData.title.toUpperCase(), width * 0.84, 2);
      hookLines.forEach((ln, idx) => {
        ctx.fillText(ln, width / 2, hookLines.length === 1 ? 140 : 126 + idx * 28);
      });
      photoTopY = 178;
    }

    // 3. HERO NEWS PHOTO BOX WITH EXPLICIT PHOTO CREDIT & PUBLISH DATE BAR
    const imgBoxX = width * 0.055;
    const imgBoxY = photoTopY;
    const imgBoxW = width * 0.89;
    const imgBoxH = isTiktok ? 335 : 375;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH, 18);
    ctx.clip();

    if (cachedBg && cachedBg.complete && cachedBg.naturalWidth > 0) {
      const zoom = 1.0 + sceneFraction * 0.06;
      // Cover-crop aspect ratio cleanly
      const imgAspect = cachedBg.naturalWidth / cachedBg.naturalHeight;
      const boxAspect = imgBoxW / imgBoxH;
      let drawW = imgBoxW * zoom;
      let drawH = imgBoxH * zoom;
      if (imgAspect > boxAspect) {
        drawH = imgBoxH * zoom;
        drawW = drawH * imgAspect;
      } else {
        drawW = imgBoxW * zoom;
        drawH = drawW / imgAspect;
      }
      const drawX = imgBoxX - (drawW - imgBoxW) / 2;
      const drawY = imgBoxY - (drawH - imgBoxH) / 2;

      if (enableBlur && scene.needsBlur) {
        ctx.filter = `blur(${blurRadius}px)`;
      }
      ctx.drawImage(cachedBg, drawX, drawY, drawW, drawH);
      ctx.filter = 'none';

      if (enableBlur && scene.needsBlur) {
        ctx.fillStyle = 'rgba(185, 28, 28, 0.48)';
        ctx.fillRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚠️ HÌNH ẢNH NHẠY CẢM ĐƯỢC LÀM MỜ', imgBoxX + imgBoxW / 2, imgBoxY + imgBoxH / 2 - 8);
        ctx.font = 'bold 15px sans-serif';
        ctx.fillStyle = '#fee2e2';
        ctx.fillText('Tuân thủ tiêu chuẩn cộng đồng TikTok · Shorts · Facebook', imgBoxX + imgBoxW / 2, imgBoxY + imgBoxH / 2 + 22);
      }
    } else {
      const grad = ctx.createLinearGradient(imgBoxX, imgBoxY, imgBoxX + imgBoxW, imgBoxY + imgBoxH);
      grad.addColorStop(0, '#1e293b');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 19px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('📸 ĐANG TẢI ẢNH TƯ LIỆU BÀI BÁO...', imgBoxX + imgBoxW / 2, imgBoxY + imgBoxH / 2);
    }

    // Bottom Gradient Overlay inside Photo Box for Credit & Date Readability
    const creditGrad = ctx.createLinearGradient(0, imgBoxY + imgBoxH - 64, 0, imgBoxY + imgBoxH);
    creditGrad.addColorStop(0, 'rgba(0,0,0,0)');
    creditGrad.addColorStop(1, 'rgba(0,0,0,0.88)');
    ctx.fillStyle = creditGrad;
    ctx.fillRect(imgBoxX, imgBoxY + imgBoxH - 64, imgBoxW, 64);

    const creditText = scene.photoCredit || activeData.photoCredit || activeData.source;
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`📸 Nguồn ảnh: ${creditText.slice(0, 36)}`, imgBoxX + 16, imgBoxY + imgBoxH - 16);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`📅 ${pubDateStr}`, imgBoxX + imgBoxW - 16, imgBoxY + imgBoxH - 16);
    ctx.restore();

    // Photo border
    ctx.strokeStyle = enableBlur && scene.needsBlur ? '#ef4444' : isVtv ? '#fbbf24' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = isVtv ? 2.5 : 2;
    ctx.beginPath();
    ctx.roundRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH, 18);
    ctx.stroke();

    // 4. DATA GRAPHIC BOX (6 Graphic Types)
    const gType = scene.graphicType || previewGraphicType;
    const boxX = width * 0.055;
    const boxY = imgBoxY + imgBoxH + 16;
    const boxW = width * 0.89;
    const boxH = isTiktok ? 295 : 315;

    ctx.fillStyle = isVtv ? 'rgba(12, 22, 52, 0.94)' : 'rgba(15, 23, 42, 0.92)';
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 18);
    ctx.fill();
    ctx.strokeStyle = isVtv ? 'rgba(251, 191, 36, 0.55)' : 'rgba(245, 158, 11, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (gType === 'chart') {
      const chart = activeData.graphics.chart;
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 22px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`📊 ${chart.title.toUpperCase().slice(0, 36)}`, boxX + 22, boxY + 40);

      chart.items.slice(0, 3).forEach((item, idx) => {
        const y = boxY + 86 + idx * 66;
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(item.label.slice(0, 28), boxX + 22, y);

        const trackW = boxW - 140;
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.roundRect(boxX + 22, y + 10, trackW, 20, 8);
        ctx.fill();

        const animFactor = Math.min(1, 0.35 + sceneFraction * 1.4);
        const fillW = Math.max(18, Math.min(trackW, (item.value / 100) * trackW * animFactor));
        const grad = ctx.createLinearGradient(boxX + 22, 0, boxX + 22 + fillW, 0);
        grad.addColorStop(0, '#f59e0b');
        grad.addColorStop(1, '#ef4444');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(boxX + 22, y + 10, fillW, 20, 8);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 20px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`${item.value}%`, boxX + boxW - 22, y + 26);
      });
    } else if (gType === 'list') {
      const listData = activeData.graphics.list;
      ctx.fillStyle = '#38bdf8';
      ctx.font = '900 22px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`📋 ${listData.title.toUpperCase().slice(0, 36)}`, boxX + 22, boxY + 40);

      listData.items.slice(0, 3).forEach((item, idx) => {
        const itemY = boxY + 62 + idx * 76;
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.roundRect(boxX + 20, itemY, boxW - 40, 62, 14);
        ctx.fill();

        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(item.icon || '📌', boxX + 52, itemY + 41);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'left';
        const lines = wrapCanvasTextLines(ctx, item.text, boxW - 115, 2);
        lines.forEach((ln, lIdx) => {
          ctx.fillText(ln, boxX + 86, lines.length === 1 ? itemY + 37 : itemY + 26 + lIdx * 22);
        });
      });
    } else if (gType === 'timeline') {
      const tl = activeData.graphics.timeline;
      ctx.fillStyle = '#c084fc';
      ctx.font = '900 22px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`⏱️ ${tl.title.toUpperCase().slice(0, 36)}`, boxX + 22, boxY + 40);

      const milestones = tl.milestones.slice(0, 3);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(boxX + 54, boxY + 76);
      ctx.lineTo(boxX + 54, boxY + 255);
      ctx.stroke();

      milestones.forEach((m, idx) => {
        const my = boxY + 86 + idx * 78;
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(boxX + 54, my, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(boxX + 54, my, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f3e8ff';
        ctx.font = '900 18px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(m.time, boxX + 82, my - 4);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '16px sans-serif';
        ctx.fillText(m.event.slice(0, 44), boxX + 82, my + 20);
      });
    } else if (gType === 'diagram') {
      const dia = activeData.graphics.diagram;
      ctx.fillStyle = '#34d399';
      ctx.font = '900 22px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`🔀 ${dia.title.toUpperCase().slice(0, 36)}`, boxX + 22, boxY + 40);

      dia.steps.slice(0, 3).forEach((st, idx) => {
        const sy = boxY + 62 + idx * 76;
        ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
        ctx.beginPath();
        ctx.roundRect(boxX + 22, sy, boxW - 44, 64, 14);
        ctx.fill();
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#6ee7b7';
        ctx.font = '900 18px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(st.step, boxX + 38, sy + 26);

        ctx.fillStyle = '#ffffff';
        ctx.font = '16px sans-serif';
        ctx.fillText(st.desc.slice(0, 46), boxX + 38, sy + 50);
      });
    } else if (gType === 'comparison') {
      const comp = activeData.graphics.comparison;
      ctx.fillStyle = '#fb923c';
      ctx.font = '900 22px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`⚖️ ${comp.title.toUpperCase().slice(0, 36)}`, boxX + 22, boxY + 40);

      const colW = (boxW - 56) / 2;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
      ctx.beginPath();
      ctx.roundRect(boxX + 20, boxY + 60, colW, boxH - 78, 14);
      ctx.fill();
      ctx.fillStyle = '#fca5a5';
      ctx.font = '900 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(comp.leftTitle.slice(0, 20), boxX + 20 + colW / 2, boxY + 90);
      comp.leftItems.slice(0, 3).forEach((item, idx) => {
        ctx.fillStyle = '#ffffff';
        ctx.font = '15px sans-serif';
        ctx.fillText(`• ${item.slice(0, 22)}`, boxX + 20 + colW / 2, boxY + 126 + idx * 34);
      });

      ctx.fillStyle = 'rgba(34, 197, 94, 0.16)';
      ctx.beginPath();
      ctx.roundRect(boxX + 36 + colW, boxY + 60, colW, boxH - 78, 14);
      ctx.fill();
      ctx.fillStyle = '#86efac';
      ctx.font = '900 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(comp.rightTitle.slice(0, 20), boxX + 36 + colW + colW / 2, boxY + 90);
      comp.rightItems.slice(0, 3).forEach((item, idx) => {
        ctx.fillStyle = '#ffffff';
        ctx.font = '15px sans-serif';
        ctx.fillText(`✓ ${item.slice(0, 22)}`, boxX + 36 + colW + colW / 2, boxY + 126 + idx * 34);
      });
    } else {
      const bn = activeData.graphics.big_number;
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 21px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CON SỐ TRỌNG TÂM TỪ BÀI BÁO', width / 2, boxY + 46);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 94px sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(245, 158, 11, 0.8)';
      ctx.shadowBlur = 22;
      ctx.fillText(bn.number.slice(0, 12), width / 2, boxY + 175);
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 21px sans-serif';
      const bnLines = wrapCanvasTextLines(ctx, bn.label, boxW - 50, 2);
      bnLines.forEach((ln, idx) => {
        ctx.fillText(ln, width / 2, boxY + 230 + idx * 28);
      });
    }

    // 5. LOWER-THIRD SCENE HEADLINE BANNER
    const hlY = boxY + boxH + 16;
    const hlGrad = ctx.createLinearGradient(width * 0.055, hlY, width * 0.945, hlY);
    if (isVtv) {
      hlGrad.addColorStop(0, '#dc2626');
      hlGrad.addColorStop(1, '#991b1b');
    } else if (isTiktok) {
      hlGrad.addColorStop(0, '#f59e0b');
      hlGrad.addColorStop(1, '#ef4444');
    } else {
      hlGrad.addColorStop(0, '#1d4ed8');
      hlGrad.addColorStop(1, '#312e81');
    }
    ctx.fillStyle = hlGrad;
    ctx.beginPath();
    ctx.roundRect(width * 0.055, hlY, width * 0.89, 52, 12);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 20px sans-serif';
    ctx.textAlign = 'center';
    const hlLines = wrapCanvasTextLines(ctx, scene.headline.toUpperCase(), width * 0.84, 1);
    ctx.fillText(hlLines[0] || scene.headline.toUpperCase(), width / 2, hlY + 33);

    // 6. SYNCHRONIZED KARAOKE / BROADCAST SUBTITLES (PHỤ ĐỀ ĐỘNG)
    if (showSubtitles) {
      const capY = hlY + 64;
      const capH = 148;
      const activeText = (scene.script || scene.captionText || '').trim();
      const words = activeText.split(/\s+/).filter(Boolean);
      // Slice into readable subtitle chunks synced to sceneFraction
      const chunkSize = 14;
      const totalChunks = Math.max(1, Math.ceil(words.length / chunkSize));
      const activeChunkIdx = Math.min(totalChunks - 1, Math.floor(sceneFraction * totalChunks));
      const chunkWords = words.slice(activeChunkIdx * chunkSize, (activeChunkIdx + 1) * chunkSize);
      const localProgressInChunk = (sceneFraction * totalChunks) - activeChunkIdx;
      const spokenWordIdxInChunk = Math.floor(localProgressInChunk * chunkWords.length);

      if (subtitleStyle === 'broadcast') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
        ctx.beginPath();
        ctx.roundRect(width * 0.055, capY, width * 0.89, capH, 16);
        ctx.fill();
        ctx.strokeStyle = isVtv ? '#fbbf24' : '#f59e0b';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.font = subtitleStyle === 'tiktok' ? '900 25px sans-serif' : 'bold 22px sans-serif';
      const chunkText = chunkWords.join(' ');
      const subLines = wrapCanvasTextLines(ctx, chunkText, width * 0.82, 3);

      // Draw progressive highlighted words line by line
      let runningWordIndex = 0;
      const lineHeight = 36;
      const startTextY = capY + (capH - subLines.length * lineHeight) / 2 + 26;

      subLines.forEach((line, lIdx) => {
        const lineWords = line.split(' ');
        const totalLineWidth = ctx.measureText(line).width;
        let curX = width / 2 - totalLineWidth / 2;
        const y = startTextY + lIdx * lineHeight;

        lineWords.forEach((lw) => {
          const isSpoken = runningWordIndex <= spokenWordIdxInChunk;
          const wordWithSpace = lw + ' ';
          const ww = ctx.measureText(wordWithSpace).width;

          ctx.textAlign = 'left';
          if (subtitleStyle === 'tiktok') {
            ctx.lineWidth = 6;
            ctx.strokeStyle = '#000000';
            ctx.strokeText(lw, curX, y);
          }
          ctx.fillStyle = isSpoken ? '#fde047' : '#f8fafc';
          ctx.fillText(lw, curX, y);

          curX += ww;
          runningWordIndex++;
        });
      });
    }

    // 7. BOTTOM TV BROADCAST ROLLING NEWS TICKER (Y: height - 64 to height)
    const tickerY = height - 64;
    ctx.fillStyle = '#090f24';
    ctx.fillRect(0, tickerY, width, 64);

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, tickerY, 155, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isVtv ? 'BẢN TIN 24H' : 'TIN NÓNG', 77, tickerY + 38);

    // Smooth scrolling ticker text
    const tickerFull = `• ${activeData.title}   •   Nguồn: ${activeData.source} (${pubDateStr})   •   ${activeData.summary}`;
    ctx.save();
    ctx.beginPath();
    ctx.rect(162, tickerY, width - 170, 64);
    ctx.clip();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'left';
    const textW = ctx.measureText(tickerFull).width;
    const offset = ((globalFraction * 1600) % Math.max(width, textW + 120));
    ctx.fillText(tickerFull, width - offset, tickerY + 38);
    ctx.restore();

    // Subtle overall progress bar along top of ticker
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(0, tickerY - 3, width * globalFraction, 3);
  };

  // Re-draw preview canvas whenever progress or scene or style changes
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const currentScene = activeSceneInfo.scene || videoData.scenes[0];
    if (currentScene) {
      drawFrameOnCanvas(
        ctx,
        canvas.width,
        canvas.height,
        currentScene,
        playProgress,
        activeSceneInfo.sceneFraction,
        videoData
      );
    }
  }, [
    currentSceneIdx,
    playProgress,
    videoData,
    selectedTheme,
    broadcastStyle,
    brandName,
    brandLogoUrl,
    enableBlur,
    blurRadius,
    previewGraphicType,
    showSubtitles,
    subtitleStyle,
    imagesVersion,
  ]);

  // Synchronized Real-Time Audio + Video Export (MP4 / WebM)
  const runExportVideo = async (
    targetData: ArticleVideoData = videoData,
    audiosMap: Record<number, string> = sceneAudios
  ) => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    stopAllAudio();
    setIsExporting(true);
    setExportProgress(2);
    setExportStatusLabel('Đang nạp ảnh & âm thanh giọng đọc...');
    setIsPlaying(false);

    try {
      // 1. Preload all images & brand logo before recording starts
      await Promise.all([
        brandLogoUrl ? preloadImageUrl(brandLogoUrl) : Promise.resolve(null),
        ...targetData.scenes.map((sc) => (sc.bgImageUrl ? preloadImageUrl(sc.bgImageUrl) : Promise.resolve(null))),
      ]);

      // 2. Decode real MP3 voiceovers into Web Audio API buffers
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx: AudioContext | null = AudioContextClass ? new AudioContextClass() : null;
      if (audioCtx && audioCtx.state === 'suspended') {
        await audioCtx.resume().catch(() => {});
      }
      const audioDest = audioCtx ? audioCtx.createMediaStreamDestination() : null;

      const decodedBuffers: Array<AudioBuffer | null> = [];
      if (audioCtx) {
        for (let i = 0; i < targetData.scenes.length; i++) {
          const url = audiosMap[i];
          if (url) {
            try {
              const resp = await fetch(url);
              if (resp.ok) {
                const arr = await resp.arrayBuffer();
                const decoded = await audioCtx.decodeAudioData(arr);
                decodedBuffers.push(decoded);
                continue;
              }
            } catch (decodeErr) {
              console.warn(`Could not decode scene ${i + 1} audio:`, decodeErr);
            }
          }
          decodedBuffers.push(null);
        }
      }

      // Compute exact scene timeline (aligned to audio duration if present)
      const effectiveScenes = targetData.scenes.map((sc, idx) => {
        const buf = decodedBuffers[idx];
        const audioDur = buf ? buf.duration / voiceSpeed : 0;
        return {
          scene: sc,
          duration: audioDur > 1 ? Math.max(audioDur + 0.35, 3) : sc.durationSec,
          buffer: buf,
        };
      });
      const exportTotalDuration = effectiveScenes.reduce((acc, s) => acc + s.duration, 0) || 30;

      // 3. Combine Canvas video stream (30fps) + real Voiceover Audio stream
      const videoStream = canvas.captureStream(30);
      const tracks = [
        ...videoStream.getVideoTracks(),
        ...(audioDest ? audioDest.stream.getAudioTracks() : []),
      ];
      const combinedStream = new MediaStream(tracks);

      const mimeTypes = [
        'video/mp4; codecs="avc1.42E01E, mp4a.40.2"',
        'video/mp4; codecs=avc1',
        'video/mp4',
        'video/webm; codecs=vp9,opus',
        'video/webm; codecs=vp8,opus',
        'video/webm',
      ];
      const selectedMime = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

      const mediaRecorder = new MediaRecorder(combinedStream, {
        mimeType: selectedMime,
        videoBitsPerSecond: 4500000,
      });

      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      const recordingDone = new Promise<void>((resolve) => {
        mediaRecorder.onstop = () => {
          if (audioCtx) {
            try {
              audioCtx.close();
            } catch {}
          }
          const blob = new Blob(chunks, { type: selectedMime });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          const ext = selectedMime.includes('mp4') ? 'mp4' : 'webm';
          a.download = `ban_tin_916_${Date.now()}.${ext}`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          resolve();
        };
      });

      // 4. Schedule all decoded voiceover tracks into MediaStreamDestination
      mediaRecorder.start(250);
      const ctx = canvas.getContext('2d');
      const startTimestamp = performance.now();

      if (audioCtx && audioDest) {
        let audioCursor = audioCtx.currentTime + 0.08;
        effectiveScenes.forEach((item) => {
          if (item.buffer) {
            const src = audioCtx.createBufferSource();
            src.buffer = item.buffer;
            src.playbackRate.value = voiceSpeed;
            src.connect(audioDest);
            // Quiet monitor so user can optionally hear progress or keep silent
            src.start(audioCursor);
          }
          audioCursor += item.duration;
        });
      }

      // 5. Real-time frame loop synchronized to wall-clock elapsed time
      setExportStatusLabel(`Đang ghi hình 9:16 thời gian thực (${Math.round(exportTotalDuration)}s)...`);
      await new Promise<void>((resolveLoop) => {
        const renderStep = () => {
          const elapsedSec = (performance.now() - startTimestamp) / 1000;
          const prog = Math.min(1, elapsedSec / exportTotalDuration);

          let acc = 0;
          let active = effectiveScenes[0];
          let sceneFrac = 0;
          for (const item of effectiveScenes) {
            const start = acc;
            acc += item.duration;
            if (elapsedSec <= acc || item === effectiveScenes[effectiveScenes.length - 1]) {
              active = item;
              sceneFrac = Math.max(0, Math.min(1, (elapsedSec - start) / item.duration));
              break;
            }
          }

          if (ctx && active) {
            drawFrameOnCanvas(ctx, canvas.width, canvas.height, active.scene, prog, sceneFrac, targetData);
          }

          setExportProgress(Math.min(99, Math.round(prog * 100)));

          if (elapsedSec >= exportTotalDuration) {
            resolveLoop();
          } else {
            requestAnimationFrame(renderStep);
          }
        };
        requestAnimationFrame(renderStep);
      });

      mediaRecorder.stop();
      await recordingDone;

      setIsExporting(false);
      setExportProgress(100);
      setExportStatusLabel('');
      onShowToast('🎬 Đã xuất xong video 9:16 kèm giọng đọc & phụ đề!');
    } catch (err: any) {
      console.error('Export error:', err);
      setIsExporting(false);
      setExportStatusLabel('');
      onShowToast('Lỗi khi xuất video: ' + (err?.message || 'Không hỗ trợ codec'));
    }
  };

  const handleExportVideo = () => {
    runExportVideo(videoData, sceneAudios);
  };

  // COMPLETE A-TO-Z AUTOMATED PIPELINE
  const handleRunAutoPipelineAtoZ = async () => {
    if (!articleUrl.trim() && !rawArticleText.trim()) {
      onShowToast('⚠️ Vui lòng dán link bài báo hoặc văn bản trước khi chạy Tự Động A → Z!');
      return;
    }

    setIsAutoPipelineRunning(true);
    try {
      // Step 1: Extract & rewrite article + scrape images
      setAutoPipelineStep('Bước 1/3: Đang đọc bài báo, viết lại kịch bản & lấy ảnh báo chí...');
      const extracted = await runExtractArticle();
      const targetData = extracted || videoData;

      // Step 2: Synthesize all scene voiceovers
      setAutoPipelineStep('Bước 2/3: Đang tạo giọng đọc AI cho toàn bộ phân cảnh...');
      const { audios, updatedData } = await runBatchSynthesizeAllAudio(targetData);

      // Step 3: Export synchronized 9:16 video with audio & subtitles
      setAutoPipelineStep('Bước 3/3: Đang ghép hình ảnh + đồ họa + phụ đề + giọng đọc thành Video 9:16...');
      await runExportVideo(updatedData, audios);

      setAutoPipelineStep('✅ Hoàn tất quy trình dựng video từ A → Z!');
      onShowToast('🎉 Quy trình Tự Động A → Z đã hoàn thành và tải video về máy!');
    } catch (err: any) {
      onShowToast('⚠️ Quy trình A → Z gặp lỗi: ' + (err?.message || 'Vui lòng thử lại'));
    } finally {
      setIsAutoPipelineRunning(false);
    }
  };

  const currentScene = videoData.scenes[currentSceneIdx] || videoData.scenes[0];

  return (
    <div className="w-full bg-slate-950 text-white rounded-3xl border border-slate-800 shadow-2xl p-4 sm:p-6 lg:p-8 space-y-6">
      {/* 1. Header Banner + A-to-Z & Sync Actions */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="px-2.5 py-1 rounded-lg bg-red-600/20 text-red-400 border border-red-500/40 text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" />
              Studio Dựng Video Báo Chí 9:16
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 text-[11px] font-bold">
              Nhà Đài VTV · TikTok · Facebook Reels
            </span>
            {lastSyncedAt && (
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Đồng bộ Neon Data ({lastSyncedAt})
              </span>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-amber-300">
            Dựng Video Tin Tức 9:16 Tự Động Từ Link Bài Báo
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Tổng hợp &amp; viết lại kịch bản mới từ bài báo, tự động lấy ảnh kèm nguồn &amp; ngày đăng, chèn logo nhà đài, phụ đề karaoke và xuất video kèm giọng đọc A → Z.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isAutoPipelineRunning || isExtracting || isBatchSynthesizing || isExporting}
            onClick={handleRunAutoPipelineAtoZ}
            className="px-4 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-black text-xs sm:text-sm flex items-center gap-2 shadow-xl shadow-emerald-950/60 transition-all disabled:opacity-50 active:scale-95"
          >
            {isAutoPipelineRunning ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Wand2 className="w-4 h-4" />
            )}
            <span>{isAutoPipelineRunning ? 'Đang Chạy A → Z...' : '⚡ Tự Động Làm Video A → Z'}</span>
          </button>

          <button
            type="button"
            disabled={isExporting || isExtracting}
            onClick={handleExportVideo}
            className="px-4 py-3 rounded-2xl bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-black text-xs sm:text-sm flex items-center gap-2 shadow-xl shadow-red-950/60 transition-all disabled:opacity-50 active:scale-95"
          >
            <Download className="w-4 h-4" />
            <span>{isExporting ? `Đang Xuất (${exportProgress}%)...` : 'Xuất Video 9:16'}</span>
          </button>
        </div>
      </div>

      {/* Auto Pipeline Status Banner */}
      {(isAutoPipelineRunning || isExporting) && (
        <div className="p-4 rounded-2xl bg-slate-900 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-amber-300">
            <Loader2 className="w-4 h-4 animate-spin text-amber-400 shrink-0" />
            <span>{isExporting ? exportStatusLabel || `Đang xuất video (${exportProgress}%)...` : autoPipelineStep}</span>
          </div>
          {isExporting && (
            <div className="w-full sm:w-56 h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-500 to-amber-400 transition-all duration-200"
                style={{ width: `${exportProgress}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* 2. Main Studio Grid: Left 7 Cols & Right 5 Cols */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-6">
          {/* Card 1: Link Bài Báo, Theme, Nền Thương Hiệu Nhà Đài & Đồng Bộ Neon Data */}
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-bold text-amber-300 flex items-center gap-2">
                <Link className="w-4 h-4 text-amber-400" />
                <span>1. Bài Báo, Phong Cách Nhà Đài &amp; Thương Hiệu</span>
              </h3>
              <button
                type="button"
                disabled={isSyncingSettings}
                onClick={() => persistSettingsToData(undefined, false)}
                className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                {isSyncingSettings ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudUpload className="w-3.5 h-3.5" />}
                <span>Lưu &amp; Đồng Bộ Data</span>
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Dán Link URL Bài Báo (VnExpress, Tuổi Trẻ, Dân Trí, Thanh Niên...):
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={articleUrl}
                    onChange={(e) => setArticleUrl(e.target.value)}
                    placeholder="https://vnexpress.net/..."
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono"
                  />
                  <button
                    type="button"
                    disabled={isExtracting}
                    onClick={handleExtractArticle}
                    className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shrink-0 disabled:opacity-50"
                  >
                    {isExtracting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>{isExtracting ? 'Đang Tổng Hợp...' : 'Trích Xuất & Viết Mới'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">
                  Hoặc dán trực tiếp nội dung bài báo (nếu trang báo chặn truy cập):
                </label>
                <textarea
                  rows={3}
                  value={rawArticleText}
                  onChange={(e) => setRawArticleText(e.target.value)}
                  placeholder="Dán nội dung bài báo vào đây để AI tổng hợp viết lại kịch bản bản tin mới..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-amber-500 placeholder-slate-600 resize-none"
                />
              </div>
            </div>

            {/* Editable Source, Photo Credit & Publish Date */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-2xl bg-slate-950/80 border border-slate-800">
              <div>
                <label className="text-[11px] text-slate-400 font-semibold flex items-center gap-1 mb-1">
                  <Radio className="w-3 h-3 text-amber-400" />
                  <span>Nguồn Bài Báo:</span>
                </label>
                <input
                  type="text"
                  value={videoData.source}
                  onChange={(e) => setVideoData((prev) => ({ ...prev, source: e.target.value }))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 font-semibold flex items-center gap-1 mb-1">
                  <Camera className="w-3 h-3 text-sky-400" />
                  <span>Nguồn Ảnh Bài Báo:</span>
                </label>
                <input
                  type="text"
                  value={videoData.photoCredit || ''}
                  onChange={(e) => setVideoData((prev) => ({ ...prev, photoCredit: e.target.value }))}
                  placeholder="VD: VnExpress / TTXVN"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-amber-200 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 font-semibold flex items-center gap-1 mb-1">
                  <Calendar className="w-3 h-3 text-emerald-400" />
                  <span>Ngày Đăng Báo:</span>
                </label>
                <input
                  type="text"
                  value={videoData.publishDate || ''}
                  onChange={(e) => setVideoData((prev) => ({ ...prev, publishDate: e.target.value }))}
                  placeholder="DD/MM/YYYY"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-emerald-300 font-mono focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Broadcast Style Selector (VTV / TikTok / Editorial) */}
            <div>
              <label className="text-xs text-slate-300 font-semibold block mb-1.5 flex items-center gap-1.5">
                <Tv className="w-3.5 h-3.5 text-red-400" />
                <span>Khung Nền Thương Hiệu &amp; Nhà Đài:</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  {
                    id: 'vtv',
                    title: '📺 Nhà Đài VTV / Thời Sự',
                    desc: 'Khung đỏ vàng trực tiếp + chạy chữ bản tin',
                  },
                  {
                    id: 'tiktok',
                    title: '📱 TikTok / Reels Viral',
                    desc: 'Tiêu đề Hook vàng đậm + phụ đề nổi bật',
                  },
                  {
                    id: 'editorial',
                    title: '📰 Báo Điện Tử Hiện Đại',
                    desc: 'Giao diện tòa soạn tối giản sang trọng',
                  },
                ].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      const next = preset.id as BroadcastStyle;
                      setBroadcastStyle(next);
                      persistSettingsToData({ broadcastStyle: next }, true);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      broadcastStyle === preset.id
                        ? 'bg-red-950/40 border-amber-500 text-amber-200 shadow-md'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <span className="text-xs font-bold block">{preset.title}</span>
                    <span className="text-[10px] opacity-80 block mt-0.5">{preset.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Duration & Theme */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Thời Lượng Video (30s - 120s):</span>
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[30, 60, 90, 120].map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setTargetDuration(dur)}
                      className={`py-2 rounded-xl text-xs font-bold transition-all ${
                        targetDuration === dur
                          ? 'bg-amber-500 text-slate-950 shadow-md'
                          : 'bg-slate-950 text-slate-300 hover:bg-slate-800 border border-slate-800'
                      }`}
                    >
                      {dur}s
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1.5 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-amber-400" />
                  <span>Theme Mặc Định:</span>
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'tin-tuc', label: '🔴 Tin Tức' },
                    { id: 'doi-song', label: '🟢 Đời Sống' },
                    { id: 'cong-nghe', label: '🟣 Công Nghệ' },
                    { id: 'the-thao', label: '🟠 Thể Thao' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTheme(t.id as VideoTheme)}
                      className={`py-2 px-2.5 rounded-xl text-xs font-bold text-left transition-all ${
                        selectedTheme === t.id
                          ? 'bg-slate-800 text-amber-300 border border-amber-500/60 shadow-md'
                          : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Branding & Logo Upload + Subtitle Toggle */}
            <div className="pt-3 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Tên Đài / Thương Hiệu Kênh:
                </label>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  onBlur={() => persistSettingsToData(undefined, true)}
                  placeholder="BẢN TIN 24H / @TenKenh"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-amber-200 font-bold focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Logo Thương Hiệu (Hiện trên Video &amp; Lưu Data):
                </label>
                <div className="flex items-center gap-2">
                  {brandLogoUrl && (
                    <img
                      src={brandLogoUrl}
                      alt="Brand logo"
                      className="w-9 h-9 rounded-lg object-contain bg-white p-0.5 border border-amber-400 shrink-0"
                    />
                  )}
                  <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-700 rounded-xl cursor-pointer text-xs text-slate-200 transition-colors">
                    <Upload className="w-3.5 h-3.5 text-amber-400" />
                    <span>{brandLogoUrl ? 'Đổi Logo Khác' : 'Upload Logo PNG/JPG'}</span>
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                  </label>
                  {brandLogoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setBrandLogoUrl(null);
                        persistSettingsToData({ brandLogoUrl: null }, false);
                      }}
                      className="p-2 rounded-xl bg-slate-950 border border-slate-700 text-rose-400 hover:bg-rose-950/50"
                      title="Xóa Logo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Subtitles Settings Row */}
            <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowSubtitles(!showSubtitles)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                    showSubtitles
                      ? 'bg-amber-500 text-slate-950 shadow-md'
                      : 'bg-slate-950 text-slate-400 border border-slate-800'
                  }`}
                >
                  <Subtitles className="w-3.5 h-3.5" />
                  <span>{showSubtitles ? 'Đang Bật Phụ Đề Karaoke' : 'Đang Tắt Phụ Đề'}</span>
                </button>

                {showSubtitles && (
                  <select
                    value={subtitleStyle}
                    onChange={(e) => setSubtitleStyle(e.target.value as SubtitleStyle)}
                    className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="broadcast">Phụ đề Khung Đài</option>
                    <option value="tiktok">Phụ đề TikTok Viền Đen</option>
                    <option value="minimal">Phụ đề Tối Giản</option>
                  </select>
                )}
              </div>

              <button
                type="button"
                onClick={handleDownloadSrt}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải Phụ Đề (.SRT)</span>
              </button>
            </div>
          </div>

          {/* Card 2: Studio Giọng Đọc AI */}
          <div className="rounded-3xl bg-slate-900 border border-rose-500/40 p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center text-white shadow-md">
                  <Mic className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-amber-300">
                    2. Kết Nối Studio Giọng Nói AI (Thuyết Minh Video)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Mặc định giọng Giảng Đạo hoặc chọn giọng Thời Sự / Tin Tức ({allStudioVoices.length} giọng API)
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 self-start sm:self-auto">
                <Radio className="w-3 h-3 text-rose-400 animate-pulse" />
                <span>Voice API Sẵn Sàng</span>
              </span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-slate-300 font-semibold flex items-center justify-between">
                <span>Chọn Giọng Đọc Thuyết Minh:</span>
                <span className="text-[11px] text-amber-400 font-bold">
                  {allStudioVoices.find((v) => v.id === selectedVoiceId)?.name || selectedVoiceId || DEFAULT_STUDIO_VOICE_ID}
                </span>
              </label>
              <select
                value={selectedVoiceId}
                onChange={(e) => handleSelectVoice(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 hover:border-slate-600 rounded-xl px-3.5 py-2.5 text-xs text-amber-200 font-bold focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                {allStudioVoices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name === 'Giảng Đạo' ? '🙏 ' : v.region.toLowerCase().includes('tin tức') ? '📰 ' : '🎙️ '}
                    {v.name} ({v.gender} · {v.region})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 items-center">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Tốc Độ Đọc:</label>
                <div className="flex items-center gap-1.5">
                  {[0.9, 1.0, 1.05, 1.15, 1.25].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setVoiceSpeed(sp)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        voiceSpeed === sp
                          ? 'bg-rose-600 text-white shadow-md'
                          : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800 text-[11px] space-y-1">
                <span className="text-slate-400 block font-semibold">Âm Thanh Phân Cảnh:</span>
                <span className="text-emerald-400 font-bold block">
                  {Object.keys(sceneAudios).length === videoData.scenes.length
                    ? `✓ Sẵn sàng ${videoData.scenes.length}/${videoData.scenes.length} phân cảnh`
                    : `• Đã tạo ${Object.keys(sceneAudios).length}/${videoData.scenes.length} phân cảnh`}
                </span>
              </div>
            </div>

            {isBatchSynthesizing && (
              <div className="p-3 bg-slate-950 rounded-2xl border border-rose-500/40 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-rose-300 flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-400" />
                    <span>{batchStatus}</span>
                  </span>
                  <span className="font-mono text-amber-400">{batchProgress}%</span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-rose-500 to-amber-500 transition-all duration-300"
                    style={{ width: `${batchProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                disabled={isBatchSynthesizing}
                onClick={handleSynthesizeAllAudio}
                className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isBatchSynthesizing ? 'Đang Tạo Audio...' : '⚡ Tạo Toàn Bộ Audio'}</span>
              </button>

              <button
                type="button"
                onClick={handleSpeakCurrentScene}
                className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors border border-slate-700"
              >
                {isSpeakingVoice ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{isSpeakingVoice ? 'Dừng Đọc' : '▶ Nghe Cảnh Này'}</span>
              </button>

              {onSendToTTS && (
                <button
                  type="button"
                  onClick={() => {
                    const fullScript = videoData.scenes.map((s) => s.script).join('\n\n');
                    onSendToTTS(fullScript);
                  }}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors border border-rose-500/30"
                >
                  <Mic className="w-3.5 h-3.5 text-rose-400" />
                  <span>Mở Studio Giọng Nói</span>
                </button>
              )}
            </div>
          </div>

          {/* Card 3: Quản Lý Ảnh Bài Báo & Minh Họa Phân Cảnh */}
          <div className="rounded-3xl bg-slate-900 border border-sky-500/40 p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-sky-600 to-indigo-600 flex items-center justify-center text-white shadow-md">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-sky-300">
                    3. Ảnh Bài Báo &amp; Minh Họa Phân Cảnh (Đã Vượt CORS)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Ảnh bài báo được tải qua Proxy riêng để hiển thị 100% sắc nét khi xuất MP4
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40 text-[10px] font-black uppercase self-start sm:self-auto">
                Cảnh {currentSceneIdx + 1} / {videoData.scenes.length}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
              <div className="relative w-36 h-24 rounded-xl overflow-hidden border border-slate-700 bg-slate-900 shrink-0">
                {currentScene.bgImageUrl ? (
                  <img
                    src={toProxiedCanvasUrl(currentScene.bgImageUrl)}
                    alt={currentScene.headline}
                    className={`w-full h-full object-cover transition-all ${
                      enableBlur && currentScene.needsBlur ? 'blur-md scale-110' : ''
                    }`}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs font-bold">
                    Chưa có ảnh
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-2 min-w-0 w-full">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-200 truncate">
                    Cảnh {currentSceneIdx + 1}: {currentScene.headline}
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleSceneBlur}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 shrink-0 ${
                      currentScene.needsBlur
                        ? 'bg-red-600 text-white'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                    }`}
                  >
                    {currentScene.needsBlur ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{currentScene.needsBlur ? 'Đang Làm Mờ' : 'Làm Mờ Ảnh'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <label className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Tải Ảnh Từ Máy</span>
                    <input type="file" accept="image/*" onChange={handleSceneImageUpload} className="hidden" />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      const url = window.prompt('Dán URL ảnh minh họa (HTTPS) cho phân cảnh này:');
                      if (url && url.trim().startsWith('http')) {
                        handleSetCurrentSceneImage(url.trim());
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center gap-1 border border-slate-700"
                  >
                    <Link className="w-3.5 h-3.5 text-sky-400" />
                    <span>Dán Link Ảnh</span>
                  </button>
                </div>
              </div>
            </div>

            {videoData.articleImages && videoData.articleImages.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <label className="text-xs text-slate-300 font-semibold flex items-center justify-between">
                  <span>📸 Ảnh Lấy Từ Bài Báo ({videoData.articleImages.length} ảnh):</span>
                  <span className="text-[10px] text-slate-400">Nhấp chọn cho cảnh {currentSceneIdx + 1}</span>
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {videoData.articleImages.map((imgUrl, i) => {
                    const proxied = toProxiedCanvasUrl(imgUrl);
                    const credit = videoData.imageDetails?.[i]?.credit;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          handleSetCurrentSceneImage(proxied);
                          if (credit) {
                            setVideoData((prev) => {
                              const nextScenes = [...prev.scenes];
                              if (nextScenes[currentSceneIdx]) {
                                nextScenes[currentSceneIdx] = {
                                  ...nextScenes[currentSceneIdx],
                                  photoCredit: credit,
                                };
                              }
                              return { ...prev, scenes: nextScenes };
                            });
                          }
                        }}
                        className={`relative aspect-video rounded-xl overflow-hidden border transition-all hover:scale-105 ${
                          currentScene.bgImageUrl === proxied
                            ? 'border-sky-400 ring-2 ring-sky-400/50 shadow-lg'
                            : 'border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <img src={proxied} alt={`Ảnh bài báo ${i + 1}`} className="w-full h-full object-cover" />
                        <span className="absolute bottom-1 right-1 px-1 rounded bg-slate-950/80 text-[9px] font-mono font-bold text-sky-300">
                          #{i + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Card 4: Tiêu Chuẩn Cộng Đồng & 6 Mẫu Đồ Họa */}
          <div className="rounded-3xl bg-slate-900 border border-amber-500/40 p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-bold text-amber-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>4. An Toàn Cộng Đồng &amp; 6 Đồ Họa Trực Quan</span>
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold">
                {videoData.communitySafetyReport.rating}
              </span>
            </div>

            <div className="space-y-2">
              {videoData.communitySafetyReport.warnings.map((w, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 text-xs text-amber-200/90 bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>

            {videoData.communitySafetyReport.recommendedSubstitutions.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {videoData.communitySafetyReport.recommendedSubstitutions.map((sub, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800"
                  >
                    <span className="text-red-400 line-through">{sub.original}</span>
                    <ChevronRight className="w-3 h-3 text-slate-500" />
                    <span className="text-emerald-400 font-bold">{sub.safe}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { id: 'chart', title: 'Biểu đồ', icon: <BarChart3 className="w-4 h-4 text-amber-400" /> },
                { id: 'list', title: 'Danh sách', icon: <List className="w-4 h-4 text-sky-400" /> },
                { id: 'timeline', title: 'Dòng thời gian', icon: <GitCommit className="w-4 h-4 text-purple-400" /> },
                { id: 'diagram', title: 'Sơ đồ', icon: <GitBranch className="w-4 h-4 text-emerald-400" /> },
                { id: 'comparison', title: 'So sánh', icon: <Split className="w-4 h-4 text-orange-400" /> },
                { id: 'big_number', title: 'Con số nổi bật', icon: <Hash className="w-4 h-4 text-yellow-400" /> },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setPreviewGraphicType(g.id as GraphicType);
                    setVideoData((prev) => {
                      const next = [...prev.scenes];
                      if (next[currentSceneIdx]) {
                        next[currentSceneIdx] = {
                          ...next[currentSceneIdx],
                          graphicType: g.id as GraphicType,
                        };
                      }
                      return { ...prev, scenes: next };
                    });
                  }}
                  className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all ${
                    currentScene.graphicType === g.id
                      ? 'bg-slate-800 border-amber-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {g.icon}
                  <span className="text-xs font-bold">{g.title}</span>
                </button>
              ))}
            </div>

            {/* Saved Projects Quick Switcher */}
            {savedProjects.length > 0 && (
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <span className="text-xs font-bold text-slate-300 block">
                  📚 Bản Tin Đã Lưu Trên Data ({savedProjects.length}):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {savedProjects.map((proj) => (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => {
                        setVideoData(proj.data);
                        setSceneAudios({});
                        setCurrentSceneIdx(0);
                        setPlayProgress(0);
                        onShowToast(`Đã mở lại bản tin: ${proj.title}`);
                      }}
                      className="p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left transition-colors"
                    >
                      <span className="text-xs font-bold text-amber-200 line-clamp-1 block">{proj.title}</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        {proj.source} · {proj.publishDate}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: 9:16 Live Broadcast Player & Scene Script Editor */}
        <div className="lg:col-span-5 flex flex-col items-center space-y-4">
          <div className="flex items-center justify-between w-full max-w-[340px] px-2 text-xs text-slate-400">
            <span className="font-bold text-amber-300">Khung Hình 9:16 Trực Tiếp</span>
            <span>
              {Math.round(currentElapsedSec)}s / {totalDuration}s
            </span>
          </div>

          <div className="relative w-[310px] sm:w-[340px] aspect-[9/16] bg-slate-950 rounded-[36px] p-2 border-4 border-slate-800 shadow-2xl shadow-black overflow-hidden flex flex-col items-center justify-center">
            <div className="absolute top-3 w-24 h-3.5 bg-slate-900 rounded-full z-20" />
            <canvas
              ref={previewCanvasRef}
              width={720}
              height={1280}
              className="w-full h-full rounded-[28px] object-cover bg-black"
            />
          </div>

          {/* Player Controls */}
          <div className="w-full max-w-[340px] bg-slate-900 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-2 shadow-xl">
            <button
              type="button"
              onClick={togglePlay}
              className="w-10 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center font-bold shadow-md transition-transform active:scale-95 shrink-0"
              title={isPlaying ? 'Tạm dừng' : 'Phát video'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setPlayProgress(0);
                setIsPlaying(false);
                stopAllAudio();
              }}
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center shrink-0"
              title="Phát lại từ đầu"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <input
              type="range"
              min={0}
              max={1}
              step={0.005}
              value={playProgress}
              onChange={(e) => {
                setPlayProgress(Number(e.target.value));
                setIsPlaying(false);
              }}
              className="flex-1 accent-amber-500 cursor-pointer"
            />

            <button
              type="button"
              onClick={handleSpeakCurrentScene}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold flex items-center gap-1 shrink-0"
            >
              {isSpeakingVoice ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">Đọc</span>
            </button>
          </div>

          {/* Scene Selector & Quick Script Editor */}
          <div className="w-full max-w-[340px] bg-slate-900/90 border border-slate-800 rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-amber-400">
              <span>
                Phân cảnh {currentSceneIdx + 1} / {videoData.scenes.length} ({currentScene.durationSec}s)
              </span>
              <span className="text-slate-400 font-mono">{currentScene.graphicType}</span>
            </div>

            <input
              type="text"
              value={currentScene.headline}
              onChange={(e) => {
                const val = e.target.value;
                setVideoData((prev) => {
                  const next = [...prev.scenes];
                  if (next[currentSceneIdx]) next[currentSceneIdx] = { ...next[currentSceneIdx], headline: val };
                  return { ...prev, scenes: next };
                });
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-amber-500"
            />

            <textarea
              rows={3}
              value={currentScene.script}
              onChange={(e) => {
                const val = e.target.value;
                setVideoData((prev) => {
                  const next = [...prev.scenes];
                  if (next[currentSceneIdx]) next[currentSceneIdx] = { ...next[currentSceneIdx], script: val };
                  return { ...prev, scenes: next };
                });
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500 resize-none"
            />

            <div className="flex items-center gap-1 pt-1 overflow-x-auto scrollbar-none">
              {videoData.scenes.map((sc, i) => (
                <button
                  key={sc.sceneNumber}
                  type="button"
                  onClick={() => {
                    let acc = 0;
                    for (let j = 0; j < i; j++) acc += videoData.scenes[j].durationSec;
                    setPlayProgress(acc / totalDuration);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all shrink-0 ${
                    currentSceneIdx === i
                      ? 'bg-amber-500 text-slate-950 font-black'
                      : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  Cảnh {i + 1}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
