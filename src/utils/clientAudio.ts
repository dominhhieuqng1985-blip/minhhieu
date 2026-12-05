import { resolveApiEndpoint } from "./api";

/**
 * Generates a pleasant synthesized WAV audio buffer for instant preview and demo playback
 * when API keys are being tested or when external network is restricted.
 */
export function createDemoAudioWav(durationSeconds: number = 3.5, sampleRate: number = 22050): Blob {
  const numChannels = 1;
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const bytesPerSample = 2; // 16-bit PCM
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numSamples * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // Write WAV header
  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true); // Subchunk1Size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // 16 bits per sample
  writeString(36, "data");
  view.setUint32(40, dataSize, true);

  // Generate pleasant harmonic chord sound (soft synth chord)
  const notes = [261.63, 329.63, 392.00, 523.25]; // C major chord
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;
    
    // Envelope: quick attack, steady sustain, soft release
    const attack = 0.05;
    const release = 0.6;
    let envelope = 1;
    if (t < attack) {
      envelope = t / attack;
    } else if (t > durationSeconds - release) {
      envelope = (durationSeconds - t) / release;
    }

    notes.forEach((freq, idx) => {
      const vol = 0.25 / (idx + 1);
      sample += Math.sin(2 * Math.PI * freq * t) * vol;
    });

    sample *= envelope;
    // Clamping to 16-bit signed integer
    const pcm = Math.max(-1, Math.min(1, sample)) * 0x7FFF;
    view.setInt16(44 + i * 2, pcm, true);
  }

  return new Blob([buffer], { type: "audio/wav" });
}

let currentAudioInstance: HTMLAudioElement | null = null;

export function stopCurrentAudio() {
  if (currentAudioInstance) {
    currentAudioInstance.pause();
    currentAudioInstance.currentTime = 0;
    currentAudioInstance = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export function playVoicePreview(
  text: string,
  _langCode: string = "vi-VN",
  rate: number = 1.0,
  _pitch: number = 1.0,
  _volume: number = 1.0,
  voiceCode?: string,
  sampleAudioUrl?: string
): Promise<void> {
  return new Promise((resolve) => {
    stopCurrentAudio();

    const targetVoice = (voiceCode || "Giảng Đạo").trim();
    const targetUrl =
      sampleAudioUrl ||
      resolveApiEndpoint(
        `tts/voice-sample?text=${encodeURIComponent(text.slice(0, 180))}&voice_code=${encodeURIComponent(targetVoice)}`
      );

    const audio = new Audio(targetUrl);
    currentAudioInstance = audio;
    audio.playbackRate = Math.max(0.5, Math.min(2.0, rate));
    audio.volume = 1.0;

    audio.onended = () => {
      currentAudioInstance = null;
      resolve();
    };

    audio.onerror = () => {
      console.warn("Giọng Nói AI sample audio unavailable, falling back to browser synthesis preview");
      playTextWithSpeechSynthesis(text.slice(0, 180), "vi-VN", rate, 1.0, 1.0, targetVoice).then(resolve);
    };

    audio.play().catch((playErr) => {
      console.warn("Audio play() blocked:", playErr);
      resolve();
    });
  });
}

export function playTextWithSpeechSynthesis(
  text: string,
  lang: string = "vi-VN",
  rate: number = 1.0,
  pitch: number = 1.0,
  volume: number = 1.0,
  voiceCode?: string
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      resolve();
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = Math.max(0.5, Math.min(2.0, rate));

    const isMale = voiceCode?.includes("_male_");
    const isFemale = voiceCode?.includes("_female_");
    const finalPitch = isMale ? Math.max(0.65, pitch * 0.72) : isFemale ? Math.min(1.4, pitch * 1.18) : pitch;
    utterance.pitch = finalPitch;
    utterance.volume = 1.0; // Maximum browser volume

    // Try finding matching voice by language and gender
    const voices = window.speechSynthesis.getVoices();
    const matchingLang = voices.filter(v => v.lang.startsWith(lang.slice(0, 2)));

    if (isMale) {
      const maleVoice = matchingLang.find(v => /male|nam|an|minh|david|george/i.test(v.name));
      if (maleVoice) utterance.voice = maleVoice;
    } else if (isFemale) {
      const femaleVoice = matchingLang.find(v => /female|nu|linh|hoaimy|trang|zira|samantha/i.test(v.name));
      if (femaleVoice) utterance.voice = femaleVoice;
    } else if (matchingLang.length > 0) {
      utterance.voice = matchingLang[0];
    }

    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}
