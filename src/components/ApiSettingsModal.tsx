import React, { useState, useEffect } from "react";
import { X, Key, Check, ShieldCheck, Copy, Terminal, ExternalLink } from "lucide-react";
import { saveAdminSettingsToNeon } from "../utils/adminSettingsSync";

interface ApiSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  customApiKey: string;
  onSaveApiKey: (key: string) => void;
}

export const ApiSettingsModal: React.FC<ApiSettingsModalProps> = ({
  isOpen,
  onClose,
  customApiKey,
  onSaveApiKey,
}) => {
  const [apiKeyInput, setApiKeyInput] = useState(customApiKey);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  useEffect(() => {
    setApiKeyInput(customApiKey);
  }, [customApiKey]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = apiKeyInput.trim();
    onSaveApiKey(trimmed);
    saveAdminSettingsToNeon({ apiKeys: { gnaiApiKey: trimmed, everaiApiKey: trimmed } }).catch(() => {});
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleClear = () => {
    setApiKeyInput("");
    onSaveApiKey("");
    saveAdminSettingsToNeon({ apiKeys: { gnaiApiKey: "", everaiApiKey: "" } }).catch(() => {});
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const sampleCurl = `curl -X POST https://voice.vemaybaynhauyen.com/member-api/tts \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${apiKeyInput || "gnai_YOUR_KEY"}" \\
  -d '{
    "text": "Xin chào, đây là giọng đọc Giảng Đạo từ Giọng Nói AI.",
    "voice": "Giảng Đạo"
  }'`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Key className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-100 flex items-center gap-2">
                <span>Cấu Hình API Key Giọng Nói AI</span>
              </h2>
              <p className="text-xs text-neutral-400">
                Kết nối API Giọng Nói AI (voice.vemaybaynhauyen.com) với giọng mặc định Giảng Đạo.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Key Form */}
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-300 mb-2">
                API Key Cá Nhân (X-API-Key: gnai_...)
              </label>
              <div className="relative">
                <input
                  type="password"
                  placeholder="gnai_... (Để trống để dùng khóa bảo mật mặc định trên máy chủ)"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-neutral-950 border border-neutral-700/80 font-mono text-sm text-amber-300 focus:outline-none focus:border-amber-500 placeholder:text-neutral-600"
                />
              </div>
              <div className="mt-2 text-xs text-neutral-400 flex items-center justify-between">
                <span>
                  Lấy hoặc quản lý khóa tại{" "}
                  <a
                    href="https://voice.vemaybaynhauyen.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-400 hover:underline"
                  >
                    https://voice.vemaybaynhauyen.com
                  </a>
                </span>
                {apiKeyInput && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="text-neutral-400 hover:text-red-400 transition-colors"
                  >
                    Xóa key
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-md shadow-amber-500/20"
              >
                {savedSuccess ? <Check className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
                <span>{savedSuccess ? "Đã lưu thành công!" : "Lưu Cấu Hình Key"}</span>
              </button>

              <a
                href="https://voice.vemaybaynhauyen.com"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-xl border border-neutral-700 hover:border-neutral-600 text-neutral-300 hover:text-white text-xs font-medium transition-colors flex items-center gap-1.5"
              >
                <span>Mở Giọng Nói AI</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </form>

          {/* Technical cURL Guide */}
          <div className="pt-4 border-t border-neutral-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-amber-400" />
                <span>Mẫu cURL gọi API trực tiếp</span>
              </span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(sampleCurl);
                  setCopiedSnippet(true);
                  setTimeout(() => setCopiedSnippet(false), 2000);
                }}
                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1"
              >
                {copiedSnippet ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedSnippet ? "Đã chép" : "Sao chép cURL"}</span>
              </button>
            </div>
            <pre className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800 text-[11px] font-mono text-neutral-300 overflow-x-auto leading-relaxed">
              {sampleCurl}
            </pre>
          </div>

          {/* Async Polling Note */}
          <div className="p-4 rounded-xl bg-neutral-950/60 border border-neutral-800/80 text-xs text-neutral-300 space-y-1.5">
            <div className="font-semibold text-neutral-200">
              Quy trình xử lý tác vụ Giọng Nói AI:
            </div>
            <p className="text-neutral-400 leading-relaxed">
              Khi gửi <code className="text-amber-300">POST /member-api/tts</code> kèm header{" "}
              <code className="text-amber-300">X-API-Key</code>, máy chủ trả về{" "}
              <code className="text-amber-300">job_id</code>. Kiểm tra trạng thái tại{" "}
              <code className="text-amber-300">GET /member-api/tts/:jobId</code> cho đến khi{" "}
              <code className="text-amber-300">status === "completed"</code>, sau đó tải MP3 từ{" "}
              <code className="text-amber-300">GET /member-api/tts/:jobId/audio</code>.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-neutral-800 flex justify-end bg-neutral-950/60">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
