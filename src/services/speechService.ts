import type { Locale } from '../types/kaiwhy';
import { fetchNeuralTtsUrl } from './aiBackendClient';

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

function pickWarmVoice(lang: 'zh-TW' | 'zh-CN' | 'en-US'): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferredPatterns: Record<'zh-TW' | 'zh-CN' | 'en-US', string[]> = {
    'zh-TW': ['Meijia', 'Mei-Jia', 'HsiaoChen', 'zh-TW', 'zh_TW'],
    'zh-CN': ['Tingting', 'Ting-Ting', 'Xiaoxiao', 'zh-CN', 'zh_CN'],
    'en-US': ['Samantha', 'Aria', 'Jenny', 'Google US English', 'en-US', 'en_US'],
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

class SpeechService {
  private sharedAudio: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private currentSourceNode: AudioBufferSourceNode | null = null;
  private audioCtxPrimed = false;
  private htmlAudioUnlocked = false;
  private speakingState = false;
  private speakRequestId = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      const handleGestureUnlock = () => {
        if (!this.audioCtx || this.audioCtx.state !== 'running' || !this.audioCtxPrimed) {
          this.unlockAudio();
        }
      };
      // Capture-phase global gesture listeners unlock Web Audio on the very first tap anywhere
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
   * to unlock Web Audio API AudioContext + fallback HTMLAudioElement so subsequent async
   * Gemini Emotional TTS WAV playback is NEVER blocked by Safari/iOS/Chrome autoplay policies.
   */
  unlockAudio(): void {
    if (typeof window === 'undefined') return;

    // 1. Unlock Web Audio API AudioContext (primary playback engine)
    try {
      const ctx = this.ensureAudioContext();
      if (ctx) {
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => {});
        }
        if (!this.audioCtxPrimed) {
          // Play a 1-sample silent buffer synchronously inside gesture for iOS Safari
          const silentBuf = ctx.createBuffer(1, 1, 22050);
          const src = ctx.createBufferSource();
          src.buffer = silentBuf;
          src.connect(ctx.destination);
          src.start(0);
          this.audioCtxPrimed = true;
        }
      }
    } catch {
      // Ignore AudioContext errors on restricted environments
    }

    // 2. Also unlock HTMLAudioElement as secondary fallback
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
      // Ignore unlock quirks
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
        await ctx.resume();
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
    source.start(0);
    return true;
  }

  private fallbackBrowserSpeak(text: string, options: SpeechOptions, requestId: number): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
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
      const lang = options.lang ?? 'zh-TW';
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = options.rate ?? (lang === 'en-US' ? 0.88 : 0.94);
      utterance.pitch = options.pitch ?? 1.04;
      utterance.volume = options.volume ?? 1;

      const voice = pickWarmVoice(lang);
      if (voice) utterance.voice = voice;

      utterance.onstart = () => {
        if (this.speakRequestId !== requestId) return;
        this.speakingState = true;
        options.onStart?.();
      };
      utterance.onend = () => {
        if (this.speakRequestId !== requestId) return;
        this.speakingState = false;
        options.onEnd?.();
      };
      utterance.onerror = () => {
        if (this.speakRequestId !== requestId) return;
        this.speakingState = false;
        options.onEnd?.();
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      this.speakingState = false;
      options.onEnd?.();
    }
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

    this.speakingState = true;
    options.onStart?.();

    void fetchNeuralTtsUrl(cleaned, locale, voiceMode)
      .then(async (audioUrl) => {
        if (this.speakRequestId !== requestId) return;

        // Primary: Web Audio API AudioContext (never blocked after first tap anywhere in app!)
        try {
          const played = await this.playViaAudioContext(audioUrl, volume, requestId, options);
          if (played) return;
        } catch {
          // Fall through to HTMLAudioElement fallback
        }

        if (this.speakRequestId !== requestId) return;

        // Secondary fallback: HTMLAudioElement
        const audio = this.ensureSharedAudio();
        audio.muted = false;
        audio.volume = volume;
        audio.src = audioUrl;
        try {
          audio.currentTime = 0;
        } catch {
          // Safari/iOS resets to 0 automatically when assigning a new WAV blob URL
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

        return audio.play().catch((err: unknown) => {
          if (this.speakRequestId !== requestId) return;
          const errName = (err as { name?: string } | null)?.name ?? '';
          // NEVER fall back to robotic speechSynthesis when TTS succeeded but autoplay was blocked
          this.speakingState = false;
          options.onError?.(errName || 'play-blocked');
          options.onEnd?.();
        });
      })
      .catch(() => {
        // Only fall back to browser speechSynthesis when cloud TTS actually network-fails
        if (this.speakRequestId !== requestId) return;
        this.fallbackBrowserSpeak(cleaned, options, requestId);
      });
  }

  speakBedtime(text: string, options: SpeechOptions = {}): void {
    this.speak(text, {
      ...options,
      voiceMode: 'bedtime',
      rate: options.rate ?? 0.78,
      pitch: options.pitch ?? 0.95,
    });
  }

  stop(): void {
    this.speakRequestId += 1;
    this.speakingState = false;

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
