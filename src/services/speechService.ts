import type { Locale } from '../types/kaiwhy';
import {
  fetchCloudAzureTtsUrl,
  fetchNeuralTtsUrl,
  getCachedNeuralTtsUrl,
  isCloudAzureTtsAvailable,
} from './aiBackendClient';

export interface SpeechOptions {
  lang?: 'zh-TW' | 'zh-CN' | 'en-US';
  rate?: number;
  pitch?: number;
  volume?: number;
  voiceMode?: 'zh' | 'en' | 'bedtime';
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (error: string) => void;
}

export interface ListenCallbacks {
  onResult: (transcript: string, isFinal: boolean) => void;
  onEnd?: () => void;
  onError?: (error: string) => void;
}

export interface AudioRecorderHandle {
  stop: () => Promise<Blob | null>;
  cancel: () => void;
}

// Tiny 1-sample silent WAV used to unlock HTMLAudioElement fallback on user gesture
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

function isLocalhostHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

function pickWarmVoice(
  voices: SpeechSynthesisVoice[],
  lang: 'zh-TW' | 'zh-CN' | 'en-US',
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const preferredPatterns: Record<'zh-TW' | 'zh-CN' | 'en-US', string[]> = {
    'zh-TW': [
      'Meijia',
      'Mei-Jia',
      'HsiaoChen',
      'Google 國語（臺灣）',
      'Google 國語',
      'Yating',
      'zh-TW',
      'zh_TW',
    ],
    'zh-CN': [
      'Tingting',
      'Ting-Ting',
      'Xiaoxiao',
      'Google 普通话',
      'Sinji',
      'zh-CN',
      'zh_CN',
    ],
    'en-US': [
      'Samantha',
      'Ava',
      'Allison',
      'Aria',
      'Jenny',
      'Google US English',
      'en-US',
      'en_US',
    ],
  };

  for (const pattern of preferredPatterns[lang]) {
    const found = voices.find(
      (v) =>
        v.name.toLowerCase().includes(pattern.toLowerCase()) ||
        v.lang.toLowerCase().replace('_', '-') === pattern.toLowerCase().replace('_', '-'),
    );
    if (found) return found;
  }

  const prefix = lang.split('-')[0].toLowerCase();
  return voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ?? null;
}

class SpeechService {
  private sharedAudio: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private currentSourceNode: AudioBufferSourceNode | null = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private synthKeepAliveTimer: ReturnType<typeof setInterval> | null = null;
  private audioCtxPrimed = false;
  private htmlAudioUnlocked = false;
  private synthUnlocked = false;
  private speakingState = false;
  private speakRequestId = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      // Preload browser speechSynthesis voices immediately + on voiceschanged
      if ('speechSynthesis' in window) {
        const refreshVoices = () => {
          try {
            const list = window.speechSynthesis.getVoices();
            if (list && list.length > 0) {
              this.cachedVoices = list;
            }
          } catch {
            // Ignore
          }
        };
        refreshVoices();
        try {
          window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
        } catch {
          window.speechSynthesis.onvoiceschanged = refreshVoices;
        }
      }

      const handleGestureUnlock = () => {
        if (
          !this.audioCtx ||
          this.audioCtx.state !== 'running' ||
          !this.audioCtxPrimed ||
          !this.synthUnlocked
        ) {
          this.unlockAudio();
        }
      };
      // Capture-phase global gesture listeners unlock Web Audio + SpeechSynthesis on first tap anywhere
      window.addEventListener('pointerdown', handleGestureUnlock, { capture: true, passive: true });
      window.addEventListener('touchstart', handleGestureUnlock, { capture: true, passive: true });
      window.addEventListener('click', handleGestureUnlock, { capture: true, passive: true });
    }
  }

  private ensureSharedAudio(): HTMLAudioElement {
    if (!this.sharedAudio) {
      this.sharedAudio = new Audio();
      this.sharedAudio.preload = 'auto';
    }
    return this.sharedAudio;
  }

  private ensureAudioContext(): AudioContext | null {
    const AudioCtx = getAudioContextCtor();
    if (!AudioCtx) return null;
    if (!this.audioCtx) {
      try {
        this.audioCtx = new AudioCtx();
      } catch {
        return null;
      }
    }
    return this.audioCtx;
  }

  /**
   * Call synchronously inside any user gesture (or triggered automatically on first tap)
   * to unlock Web Audio API AudioContext, HTMLAudioElement, AND window.speechSynthesis
   * so subsequent audio playback is NEVER blocked by Safari/iOS/Chrome autoplay policies.
   */
  unlockAudio(): void {
    if (typeof window === 'undefined') return;

    // 1. Unlock Web Audio API AudioContext
    try {
      const ctx = this.ensureAudioContext();
      if (ctx) {
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => {});
        }
        if (!this.audioCtxPrimed) {
          const silentBuf = ctx.createBuffer(1, 1, 22050);
          const src = ctx.createBufferSource();
          src.buffer = silentBuf;
          src.connect(ctx.destination);
          src.start(0);
          this.audioCtxPrimed = true;
        }
      }
    } catch {
      // Ignore
    }

    // 2. Prime window.speechSynthesis on first gesture (critical for iOS Safari / Chrome)
    if (!this.synthUnlocked && 'speechSynthesis' in window) {
      try {
        const list = window.speechSynthesis.getVoices();
        if (list.length > 0) this.cachedVoices = list;
        if (!this.speakingState && !window.speechSynthesis.speaking) {
          const prime = new SpeechSynthesisUtterance('');
          prime.volume = 0;
          prime.rate = 10;
          window.speechSynthesis.speak(prime);
        }
        this.synthUnlocked = true;
      } catch {
        // Ignore
      }
    }

    // 3. Also unlock HTMLAudioElement as secondary fallback
    if (this.htmlAudioUnlocked && this.sharedAudio) return;
    try {
      const audio = this.ensureSharedAudio();
      if (!this.speakingState) {
        audio.muted = false;
        audio.volume = 0.001;
        audio.src = SILENT_WAV_DATA_URI;
        const p = audio.play();
        if (p && typeof p.then === 'function') {
          void p
            .then(() => {
              if (!this.speakingState) {
                audio.pause();
                try {
                  audio.currentTime = 0;
                } catch {
                  // Ignore
                }
              }
              audio.volume = 1;
              this.htmlAudioUnlocked = true;
            })
            .catch(() => {
              audio.volume = 1;
            });
        } else {
          audio.volume = 1;
          this.htmlAudioUnlocked = true;
        }
      }
    } catch {
      // Ignore
    }
  }

  isTtsSupported(): boolean {
    return typeof window !== 'undefined';
  }

  isMicRecordingSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined'
    );
  }

  isSpeaking(): boolean {
    return this.speakingState;
  }

  private clearSynthKeepAlive(): void {
    if (this.synthKeepAliveTimer) {
      clearInterval(this.synthKeepAliveTimer);
      this.synthKeepAliveTimer = null;
    }
  }

  private stopCurrentSourceNode(): void {
    if (this.currentSourceNode) {
      try {
        this.currentSourceNode.onended = null;
        this.currentSourceNode.stop();
      } catch {
        // Already stopped
      }
      try {
        this.currentSourceNode.disconnect();
      } catch {
        // Ignore
      }
      this.currentSourceNode = null;
    }
  }

  private async playViaAudioContext(
    audioUrl: string,
    volume: number,
    requestId: number,
    options: SpeechOptions,
  ): Promise<boolean> {
    const ctx = this.ensureAudioContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      try {
        await Promise.race([
          ctx.resume(),
          new Promise<void>((resolve) => globalThis.setTimeout(resolve, 300)),
        ]);
      } catch {
        return false;
      }
    }

    if (ctx.state !== 'running') {
      return false;
    }

    const res = await fetch(audioUrl);
    const arrayBuf = await res.arrayBuffer();
    if (this.speakRequestId !== requestId) return true;

    const audioBuffer = await ctx.decodeAudioData(arrayBuf.slice(0));
    if (this.speakRequestId !== requestId) return true;

    this.stopCurrentSourceNode();

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;

    const gainNode = ctx.createGain();
    gainNode.gain.value = volume;

    source.connect(gainNode);
    gainNode.connect(ctx.destination);

    source.onended = () => {
      if (this.speakRequestId !== requestId) return;
      if (this.currentSourceNode === source) {
        this.currentSourceNode = null;
      }
      this.speakingState = false;
      options.onEnd?.();
    };

    this.currentSourceNode = source;
    this.speakingState = true;
    options.onStart?.();
    source.start(0);
    return true;
  }

  private async playAudioUrl(
    audioUrl: string,
    volume: number,
    requestId: number,
    options: SpeechOptions,
  ): Promise<boolean> {
    // Primary: Web Audio API AudioContext
    try {
      const played = await this.playViaAudioContext(audioUrl, volume, requestId, options);
      if (played) return true;
    } catch {
      // Fall through to HTMLAudioElement
    }

    if (this.speakRequestId !== requestId) return true;

    // Secondary: HTMLAudioElement
    const audio = this.ensureSharedAudio();
    audio.muted = false;
    audio.volume = volume;
    audio.src = audioUrl;
    try {
      audio.currentTime = 0;
    } catch {
      // Safari/iOS resets automatically on src assignment
    }

    audio.onended = () => {
      if (this.speakRequestId !== requestId) return;
      this.speakingState = false;
      options.onEnd?.();
    };

    audio.onerror = () => {
      if (this.speakRequestId !== requestId) return;
      this.speakingState = false;
      options.onError?.('audio-decode-error');
      options.onEnd?.();
    };

    try {
      await audio.play();
      if (this.speakRequestId !== requestId) {
        audio.pause();
        return true;
      }
      this.speakingState = true;
      options.onStart?.();
      return true;
    } catch {
      return false;
    }
  }

  private speakViaBrowserSynthesis(text: string, options: SpeechOptions, requestId: number): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.speakingState = true;
      options.onStart?.();
      globalThis.setTimeout(() => {
        if (this.speakRequestId === requestId) {
          this.speakingState = false;
          options.onEnd?.();
        }
      }, 600);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      this.clearSynthKeepAlive();

      const lang = options.lang ?? 'zh-TW';
      const isBedtime = options.voiceMode === 'bedtime';
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate =
        options.rate ?? (isBedtime ? 0.8 : lang === 'en-US' ? 0.9 : 0.95);
      utterance.pitch = options.pitch ?? (isBedtime ? 0.96 : 1.04);
      utterance.volume = options.volume ?? 1;

      const liveVoices = window.speechSynthesis.getVoices();
      const voices = liveVoices.length > 0 ? liveVoices : this.cachedVoices;
      const voice = pickWarmVoice(voices, lang);
      if (voice) utterance.voice = voice;

      let started = false;
      const markStarted = () => {
        if (started || this.speakRequestId !== requestId) return;
        started = true;
        this.speakingState = true;
        options.onStart?.();
      };

      utterance.onstart = () => {
        markStarted();
      };

      utterance.onend = () => {
        this.clearSynthKeepAlive();
        if (this.speakRequestId !== requestId) return;
        this.speakingState = false;
        options.onEnd?.();
      };

      utterance.onerror = (evt) => {
        this.clearSynthKeepAlive();
        if (this.speakRequestId !== requestId) return;
        const errCode = (evt as { error?: string }).error ?? '';
        this.speakingState = false;
        if (errCode && errCode !== 'interrupted' && errCode !== 'canceled') {
          options.onError?.(errCode);
        }
        options.onEnd?.();
      };

      // Chrome long-utterance stall safeguard
      this.synthKeepAliveTimer = setInterval(() => {
        if (this.speakRequestId !== requestId || !window.speechSynthesis.speaking) {
          this.clearSynthKeepAlive();
          return;
        }
        try {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        } catch {
          // Ignore
        }
      }, 10000);

      // Fire onStart immediately when speaking begins (with safety tick for browsers that delay onstart)
      this.speakingState = true;
      window.speechSynthesis.speak(utterance);
      globalThis.setTimeout(() => markStarted(), 80);
    } catch {
      this.clearSynthKeepAlive();
      this.speakingState = false;
      options.onEnd?.();
    }
  }

  /**
   * Plays an already-loaded WAV/MP3 ObjectURL immediately via AudioContext (or sharedAudio).
   * Returns `true` if playback started, or `false` if browser blocked autoplay so the UI
   * can show a clean 1-tap "Start Listening" button instead of falling back to robotic voice.
   */
  async playPreparedAudioUrl(
    audioUrl: string,
    options: {
      volume?: number;
      onStart?: () => void;
      onEnd?: () => void;
      onError?: (err: string) => void;
    } = {},
  ): Promise<boolean> {
    if (!audioUrl) {
      options.onEnd?.();
      return false;
    }
    this.stop();
    const requestId = ++this.speakRequestId;
    const volume = options.volume ?? 1;
    const ok = await this.playAudioUrl(audioUrl, volume, requestId, options);
    if (!ok && this.speakRequestId === requestId) {
      this.speakingState = false;
    }
    return ok;
  }

  speak(text: string, options: SpeechOptions = {}): void {
    const cleaned = text.trim();
    if (!cleaned) {
      options.onEnd?.();
      return;
    }

    this.stop();
    const requestId = ++this.speakRequestId;
    const lang = options.lang ?? 'zh-TW';
    const locale: Locale = lang === 'zh-CN' ? 'zh-CN' : 'zh-TW';
    const voiceMode: 'zh' | 'en' | 'bedtime' =
      options.voiceMode ?? (lang === 'en-US' ? 'en' : 'zh');
    const volume = options.volume ?? 1;

    // 1. Instant 0ms playback if neural WAV/MP3 is already cached
    const cachedUrl = getCachedNeuralTtsUrl(cleaned, locale, voiceMode);
    if (cachedUrl) {
      void this.playAudioUrl(cachedUrl, volume, requestId, options).then((ok) => {
        if (!ok && this.speakRequestId === requestId) {
          this.speakViaBrowserSynthesis(cleaned, options, requestId);
        }
      });
      return;
    }

    // 2. On localhost, try fast local /api/tts (Edge Neural TTS ~300-600ms, strict 3.5s cap)
    if (isLocalhostHost()) {
      void fetchNeuralTtsUrl(cleaned, locale, voiceMode, { timeoutMs: 3500 })
        .then(async (audioUrl) => {
          if (this.speakRequestId !== requestId) return;
          const ok = await this.playAudioUrl(audioUrl, volume, requestId, options);
          if (!ok && this.speakRequestId === requestId) {
            this.speakViaBrowserSynthesis(cleaned, options, requestId);
          }
        })
        .catch(() => {
          if (this.speakRequestId !== requestId) return;
          this.speakViaBrowserSynthesis(cleaned, options, requestId);
        });
      return;
    }

    // 3. On static GitHub Pages / mobile web:
    // If Cloudflare Azure Neural TTS hasn't been ruled out yet, try it (~0.3s, 2.5s cap).
    // Once deployed, EVERY card automatically upgrades to 0.3s Microsoft Neural Voice!
    // If Azure isn't configured yet, immediately fall back to instant warm speechSynthesis.
    if (isCloudAzureTtsAvailable()) {
      void fetchCloudAzureTtsUrl(cleaned, locale, voiceMode, 2500).then(async (azureUrl) => {
        if (this.speakRequestId !== requestId) return;
        if (azureUrl) {
          const ok = await this.playAudioUrl(azureUrl, volume, requestId, options);
          if (ok || this.speakRequestId !== requestId) return;
        }
        this.speakViaBrowserSynthesis(cleaned, options, requestId);
      });
      return;
    }

    this.speakViaBrowserSynthesis(cleaned, options, requestId);
  }

  speakBedtime(text: string, options: SpeechOptions = {}): void {
    this.speak(text, {
      ...options,
      voiceMode: 'bedtime',
      rate: options.rate ?? 0.8,
      pitch: options.pitch ?? 0.96,
    });
  }

  stop(): void {
    this.speakRequestId += 1;
    this.speakingState = false;
    this.clearSynthKeepAlive();
    this.stopCurrentSourceNode();

    if (this.sharedAudio) {
      try {
        this.sharedAudio.onended = null;
        this.sharedAudio.onerror = null;
        this.sharedAudio.pause();
        this.sharedAudio.currentTime = 0;
      } catch {
        // Ignore
      }
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  pause(): void {
    if (this.currentSourceNode && this.audioCtx && this.audioCtx.state === 'running') {
      void this.audioCtx.suspend().catch(() => {});
    } else if (this.sharedAudio && !this.sharedAudio.paused) {
      this.sharedAudio.pause();
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.pause();
      } catch {
        // Ignore
      }
    }
  }

  resume(): void {
    if (this.currentSourceNode && this.audioCtx && this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {});
    } else if (this.sharedAudio && this.sharedAudio.src && this.sharedAudio.paused) {
      void this.sharedAudio.play().catch(() => {});
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.resume();
      } catch {
        // Ignore
      }
    }
  }

  /**
   * Starts clean microphone audio recording (zero premature browser auto-cutoff).
   * Caller decides when recording stops (Hold-to-Talk release or Tap-to-Stop),
   * then sends the returned Blob to Cloud Gemini Audio ASR.
   */
  async startAudioRecording(): Promise<AudioRecorderHandle> {
    this.stop();
    this.unlockAudio();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mimeCandidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
    ];
    const mimeType =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

    const recorder = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream);

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (evt) => {
      if (evt.data && evt.data.size > 0) {
        chunks.push(evt.data);
      }
    };

    const cleanupStream = () => {
      stream.getTracks().forEach((track) => track.stop());
    };

    recorder.start(150);

    return {
      stop: () =>
        new Promise<Blob | null>((resolve) => {
          if (recorder.state === 'inactive') {
            cleanupStream();
            resolve(chunks.length ? new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }) : null);
            return;
          }
          recorder.onstop = () => {
            cleanupStream();
            if (!chunks.length) {
              resolve(null);
              return;
            }
            resolve(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }));
          };
          recorder.stop();
        }),
      cancel: () => {
        try {
          if (recorder.state !== 'inactive') {
            recorder.onstop = () => cleanupStream();
            recorder.stop();
          } else {
            cleanupStream();
          }
        } catch {
          cleanupStream();
        }
      },
    };
  }
}

export const speechService = new SpeechService();
