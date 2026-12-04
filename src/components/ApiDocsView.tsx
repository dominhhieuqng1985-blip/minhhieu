import React, { useEffect, useState } from "react";
import {
  Copy,
  Check,
  Code2,
  BookOpen,
  Search,
  CheckCircle2,
  Clock,
  Volume2,
  KeyRound,
} from "lucide-react";
import { ALL_VOICES } from "../data/voices";
import { fetchStudioVoices, GiongNoiAiVoice } from "../utils/everai";

export const ApiDocsView: React.FC = () => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [voiceSearch, setVoiceSearch] = useState("");
  const [voiceFilterGender, setVoiceFilterGender] = useState<string>("all");
  const [liveVoices, setLiveVoices] = useState<GiongNoiAiVoice[]>([]);

  useEffect(() => {
    fetchStudioVoices()
      .then((list) => {
        if (list.length > 0) setLiveVoices(list);
      })
      .catch(() => {});
  }, []);

  const copyToClipboard = (text: string, id: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedCode(id);
      setTimeout(() => setCopiedCode(null), 2000);
    }
  };

  const sampleVoicesCurl = `curl --location 'https://voice.vemaybaynhauyen.com/api/v1/voices'`;

  const sampleVoicesResponse = `{
  "default_voice": "Giảng Đạo",
  "voices": [
    {
      "name": "Giảng Đạo",
      "description": "Nam · Nam · Giọng cộng đồng",
      "gender": "male"
    },
    {
      "name": "Minh Hiếu",
      "description": "Nam · Truyền cảm",
      "gender": "male"
    }
  ]
}`;

  const sampleMeCurl = `curl --location 'https://voice.vemaybaynhauyen.com/member-api/me' \\
--header 'X-API-Key: gnai_YOUR_API_KEY'`;

  const sampleMeResponse = `{
  "member": {
    "logged_in": true,
    "username": "member",
    "plan_label": "Pro",
    "credits": 100000,
    "limit_chars": 10000
  }
}`;

  const sampleCurlPost = `curl --location 'https://voice.vemaybaynhauyen.com/member-api/tts' \\
--header 'Content-Type: application/json' \\
--header 'X-API-Key: gnai_YOUR_API_KEY' \\
--data '{
  "text": "Xin chào, đây là nội dung cần đọc bằng giọng Giảng Đạo.",
  "voice": "Giảng Đạo"
}'`;

  const samplePostResponse = `{
  "ok": true,
  "job_id": "job_0e7ee26534ff4807",
  "status": "queued",
  "voice": "Giảng Đạo",
  "chars": 57,
  "limit_chars": 10000
}`;

  const sampleGetJobCurl = `curl --location 'https://voice.vemaybaynhauyen.com/member-api/tts/{job_id}' \\
--header 'X-API-Key: gnai_YOUR_API_KEY'`;

  const sampleGetAudioCurl = `curl --location 'https://voice.vemaybaynhauyen.com/member-api/tts/{job_id}/audio' \\
--header 'X-API-Key: gnai_YOUR_API_KEY' \\
--output giong-noi.mp3`;

  const tableRows =
    liveVoices.length > 0
      ? liveVoices.map((v) => ({
          code: v.id,
          name: v.name,
          gender: v.gender,
          region: v.region,
          language: v.language || "Việt Nam",
          description: v.description,
        }))
      : ALL_VOICES.map((v) => ({
          code: v.code,
          name: v.name,
          gender: v.gender,
          region: v.region,
          language: v.language,
          description: v.description,
        }));

  const filteredVoices = tableRows.filter((v) => {
    if (voiceFilterGender !== "all" && v.gender !== voiceFilterGender) return false;
    if (voiceSearch.trim()) {
      const q = voiceSearch.toLowerCase();
      return (
        v.name.toLowerCase().includes(q) ||
        v.code.toLowerCase().includes(q) ||
        v.region.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-neutral-900 border border-neutral-800">
        <h2 className="text-xl font-bold text-neutral-100 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-amber-400" />
          <span>Tài Liệu Kỹ Thuật Giọng Nói AI API (voice.vemaybaynhauyen.com)</span>
        </h2>
        <p className="text-xs sm:text-sm text-neutral-400 mt-1 max-w-3xl leading-relaxed">
          Tài liệu tích hợp chuẩn cho dịch vụ Giọng Nói AI: lấy danh sách giọng công khai, kiểm tra tài khoản, khởi tạo tác vụ TTS với header <code className="text-amber-300">X-API-Key</code>, thăm dò tiến trình và tải tệp MP3 hoàn chỉnh (giọng ưu tiên mặc định: <strong className="text-amber-300">Giảng Đạo</strong>).
        </p>
      </div>

      {/* Voice Catalog Table */}
      <div className="p-6 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-neutral-200">
              Danh Sách Giọng Đọc Giọng Nói AI ({tableRows.length} giọng)
            </h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              Lấy trực tiếp từ <code className="text-amber-300">GET /api/v1/voices</code> — dùng đúng tên giọng (<code className="text-amber-300">Giảng Đạo</code>, <code className="text-amber-300">Minh Hiếu</code>...) khi gọi API.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={voiceFilterGender}
              onChange={(e) => setVoiceFilterGender(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-neutral-200 focus:outline-none focus:border-amber-500"
            >
              <option value="all">Tất cả giới tính</option>
              <option value="Nam">Giọng Nam</option>
              <option value="Nữ">Giọng Nữ</option>
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input
                type="text"
                placeholder="Tìm tên giọng..."
                value={voiceSearch}
                onChange={(e) => setVoiceSearch(e.target.value)}
                className="pl-7 pr-3 py-1.5 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-neutral-200 focus:outline-none focus:border-amber-500 w-44 sm:w-56"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[420px] rounded-xl border border-neutral-800/80">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-neutral-950 sticky top-0 z-10 border-b border-neutral-800">
              <tr className="text-neutral-400">
                <th className="py-2.5 px-3 font-semibold">Ngôn ngữ</th>
                <th className="py-2.5 px-3 font-semibold">Tên giọng (voice)</th>
                <th className="py-2.5 px-3 font-semibold">Giới tính</th>
                <th className="py-2.5 px-3 font-semibold">Mô tả</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60 bg-neutral-900/50">
              {filteredVoices.map((voice) => (
                <tr key={voice.code} className="hover:bg-neutral-800/40 transition-colors">
                  <td className="py-2.5 px-3 text-neutral-300 font-medium">
                    {voice.language}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-amber-400 select-all font-semibold">
                    {voice.name}
                    {voice.name === "Giảng Đạo" && (
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-sans">
                        Mặc định
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-neutral-300">
                    {voice.gender}
                  </td>
                  <td className="py-2.5 px-3 text-neutral-400">
                    {voice.description || voice.region}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 1. GET /api/v1/voices */}
      <div className="p-6 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
        <h3 className="text-sm font-semibold text-neutral-200 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-amber-400" />
            <span>1. Danh Sách Giọng Đọc (GET /api/v1/voices — Công Khai)</span>
          </span>
          <span className="text-xs text-emerald-400 font-mono">Không cần API Key</span>
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-neutral-400">Request cURL:</span>
              <button
                onClick={() => copyToClipboard(sampleVoicesCurl, "curl_voices")}
                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1"
              >
                {copiedCode === "curl_voices" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCode === "curl_voices" ? "Đã sao chép" : "Sao chép"}</span>
              </button>
            </div>
            <pre className="text-[11px] font-mono text-neutral-300 overflow-x-auto leading-relaxed">
              {sampleVoicesCurl}
            </pre>
          </div>

          <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-neutral-400">Response mẫu:</span>
              <button
                onClick={() => copyToClipboard(sampleVoicesResponse, "res_voices")}
                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1"
              >
                {copiedCode === "res_voices" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCode === "res_voices" ? "Đã sao chép" : "Sao chép"}</span>
              </button>
            </div>
            <pre className="text-[11px] font-mono text-neutral-300 overflow-x-auto leading-relaxed">
              {sampleVoicesResponse}
            </pre>
          </div>
        </div>
      </div>

      {/* 2. GET /member-api/me */}
      <div className="p-6 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
        <h3 className="text-sm font-semibold text-neutral-200 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-sky-400" />
            <span>2. Kiểm Tra Tài Khoản &amp; Số Dư (GET /member-api/me)</span>
          </span>
          <span className="text-xs text-amber-400 font-mono">Header: X-API-Key</span>
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-neutral-400">Request cURL:</span>
              <button
                onClick={() => copyToClipboard(sampleMeCurl, "curl_me")}
                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1"
              >
                {copiedCode === "curl_me" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCode === "curl_me" ? "Đã sao chép" : "Sao chép"}</span>
              </button>
            </div>
            <pre className="text-[11px] font-mono text-neutral-300 overflow-x-auto leading-relaxed">
              {sampleMeCurl}
            </pre>
          </div>

          <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-neutral-400">Response mẫu:</span>
              <button
                onClick={() => copyToClipboard(sampleMeResponse, "res_me")}
                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1"
              >
                {copiedCode === "res_me" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCode === "res_me" ? "Đã sao chép" : "Sao chép"}</span>
              </button>
            </div>
            <pre className="text-[11px] font-mono text-neutral-300 overflow-x-auto leading-relaxed">
              {sampleMeResponse}
            </pre>
          </div>
        </div>
      </div>

      {/* 3. POST /member-api/tts */}
      <div className="p-6 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
        <h3 className="text-sm font-semibold text-neutral-200 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-amber-400" />
            <span>3. Tạo Tác Vụ Chuyển Văn Bản Thành Giọng Nói (POST /member-api/tts)</span>
          </span>
          <span className="text-xs text-emerald-400 font-mono">status: queued</span>
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-neutral-400">Request cURL:</span>
              <button
                onClick={() => copyToClipboard(sampleCurlPost, "curl_post")}
                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1"
              >
                {copiedCode === "curl_post" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCode === "curl_post" ? "Đã sao chép" : "Sao chép"}</span>
              </button>
            </div>
            <pre className="text-[11px] font-mono text-neutral-300 overflow-x-auto leading-relaxed">
              {sampleCurlPost}
            </pre>
          </div>

          <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-neutral-400">Response (ok: true):</span>
              <button
                onClick={() => copyToClipboard(samplePostResponse, "res_post")}
                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1"
              >
                {copiedCode === "res_post" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCode === "res_post" ? "Đã sao chép" : "Sao chép"}</span>
              </button>
            </div>
            <pre className="text-[11px] font-mono text-neutral-300 overflow-x-auto leading-relaxed">
              {samplePostResponse}
            </pre>
          </div>
        </div>
      </div>

      {/* 4. GET /member-api/tts/{job_id} & /audio */}
      <div className="p-6 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-neutral-200 flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-400" />
            <span>4. Kiểm Tra Tiến Trình &amp; Tải File MP3 (GET /member-api/tts/&#123;job_id&#125;)</span>
          </h3>
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800/40">
            GET Method
          </span>
        </div>

        <p className="text-xs text-neutral-400 leading-relaxed">
          Thăm dò trạng thái cho tới khi <code className="text-amber-300">status === "completed"</code> (hoặc <code className="text-rose-300">"failed"</code>), sau đó tải tệp MP3 tại <code className="text-amber-300">/member-api/tts/&#123;job_id&#125;/audio</code> (trả về HTTP 409 nếu chưa hoàn tất).
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-neutral-400">Poll Trạng Thái:</span>
              <button
                onClick={() => copyToClipboard(sampleGetJobCurl, "curl_get_req")}
                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1"
              >
                {copiedCode === "curl_get_req" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCode === "curl_get_req" ? "Đã sao chép" : "Sao chép"}</span>
              </button>
            </div>
            <pre className="text-[11px] font-mono text-neutral-300 overflow-x-auto leading-relaxed">
              {sampleGetJobCurl}
            </pre>
          </div>

          <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-neutral-400">Tải MP3 Khi Hoàn Tất:</span>
              <button
                onClick={() => copyToClipboard(sampleGetAudioCurl, "res_get_req")}
                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1"
              >
                {copiedCode === "res_get_req" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCode === "res_get_req" ? "Đã sao chép" : "Sao chép"}</span>
              </button>
            </div>
            <pre className="text-[11px] font-mono text-neutral-300 overflow-x-auto leading-relaxed">
              {sampleGetAudioCurl}
            </pre>
          </div>
        </div>
      </div>

      {/* Note */}
      <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center gap-2 text-xs text-neutral-300">
        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>
          Ứng dụng đã tích hợp sẵn máy chủ trung gian <code className="text-amber-300">/api/tts/*</code> để giữ bí mật <code className="text-amber-300">X-API-Key</code> hoàn toàn phía server.
        </span>
      </div>
    </div>
  );
};
