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

// Tiny 1-sample silent WAV used to synchronously unlock an HTMLAudioElement on user gesture
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

class SpeechService {
  private sharedAudio: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private isUnlocked = false;
  private speakingState = false;
  private speakRequestId = 0;

  private ensureSharedAudio(): HTMLAudioElement {
    if (!this.sharedAudio) {
      this.sharedAudio = new Audio();
      this.sharedAudio.preload = 'auto';
    }
    return this.sharedAudio;
  }

  /**
   * Call synchronously inside a user gesture (click / touch / mic-stop) so Safari & Chrome
   * bless our reusable HTMLAudioElement and AudioContext for subsequent async MP3 playback.
   */
  unlockAudio(): void {
    if (typeof window === 'undefined') return;

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        if (!this.audioCtx) {
          this.audioCtx = new AudioCtx();
        }
        if (this.audioCtx.state === 'suspended') {
          void this.audioCtx.resume().catch(() => {});
        }
      }
    } catch {
      // Ignore AudioContext errors on restricted environments
    }

    try {
      const audio = this.ensureSharedAudio();
      // Only prime with silent WAV if nothing real is currently playing.
      // CRITICAL: MUST be unmuted (muted = false, volume = 1) so Safari/iOS/Chrome
      // genuinely grant unmuted autoplay permission for subsequent async WAV playback!
      if (!this.speakingState) {
        audio.muted = false;
        audio.volume = 1;
        audio.src = SILENT_WAV_DATA_URI;
        const p = audio.play();
        if (p && typeof p.then === 'function') {
          void p
            .then(() => {
              this.isUnlocked = true;
            })
            .catch(() => {
              // Ignore if called outside a real user gesture
            });
        } else {
          this.isUnlocked = true;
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

    this.speakingState = true;
    options.onStart?.();

    void fetchNeuralTtsUrl(cleaned, locale, voiceMode)
      .then((audioUrl) => {
        if (this.speakRequestId !== requestId) return;
        const audio = this.ensureSharedAudio();
        audio.muted = false;
        audio.volume = options.volume ?? 1;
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
          console.warn('[KaiWhy TTS] audio.play() blocked or failed:', errName, err);
          // NEVER fall back to robotic speechSynthesis when Cloud TTS succeeded
          this.speakingState = false;
          options.onError?.(errName || 'play-blocked');
          options.onEnd?.();
        });
      })
      .catch((err: unknown) => {
        console.warn('[KaiWhy TTS] Cloud TTS failed, falling back to browser speech:', err);
        // Only fall back to browser speechSynthesis when Cloud TTS actually network-fails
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
    if (this.sharedAudio && !this.sharedAudio.paused) {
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
    if (this.sharedAudio && this.sharedAudio.src && this.sharedAudio.paused) {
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
   * then sends the returned Blob to local Whisper (/api/asr).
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
