import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { speechService } from '../services/speechService';
import type { Locale } from '../types/kaiwhy';
import { KaiWhyWordmark } from './KaiWhyWordmark';

export interface SplashWelcomeProps {
  locale: Locale;
  onComplete: () => void;
}

/**
 * Synthesizes a warm Nintendo/storybook chime sequence via Web Audio API:
 * 1) Book + kids + glowing planet warm chord (0.05s)
 * 2) 3 ascending playful chime pops synced to float-1, float-2, float-3 (0.55s, 0.85s, 1.15s)
 * 3) Bright bell sparkle flourish (1.42s)
 */
function playSplashSfx(ctxRef: React.MutableRefObject<AudioContext | null>): boolean {
  if (typeof window === 'undefined') return false;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return false;

  try {
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (ctx.state === 'suspended') {
      return false;
    }

    const now = ctx.currentTime;
    const playTone = (
      freq: number,
      startOffset: number,
      duration: number,
      type: OscillatorType,
      peakGain: number,
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.03);
    };

    // Phase 1: Soft book-open warm chord (C4 + G4 + E5)
    playTone(261.63, 0.05, 0.5, 'sine', 0.11);
    playTone(392.0, 0.12, 0.46, 'triangle', 0.08);
    playTone(523.25, 0.22, 0.42, 'sine', 0.07);

    // Phase 2: 3 ascending marimba pops synced to float-1, float-2, float-3
    playTone(659.25, 0.56, 0.28, 'triangle', 0.12); // E5 (left star & yellow ?)
    playTone(783.99, 0.86, 0.3, 'triangle', 0.12); // G5 (center coral ?)
    playTone(1046.5, 1.16, 0.36, 'triangle', 0.12); // C6 (right mint ? & star)

    // Phase 3: Shimmering bell sparkle finish
    playTone(1318.51, 1.38, 0.45, 'sine', 0.08); // E6
    playTone(1567.98, 1.5, 0.55, 'sine', 0.08); // G6

    return true;
  } catch {
    return false;
  }
}

function playEnterChime(ctxRef: React.MutableRefObject<AudioContext | null>): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.0001, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.11, now + i * 0.055 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.32);
    });
  } catch {
    // Ignore Web Audio errors
  }
}

export const SplashWelcome: React.FC<SplashWelcomeProps> = ({ locale, onComplete }) => {
  const isTW = locale === 'zh-TW';
  const [runKey, setRunKey] = useState(0);
  const [animFinished, setAnimFinished] = useState(false);
  const [exiting, setExiting] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    setAnimFinished(false);
    playSplashSfx(audioCtxRef);
    const doneTimer = window.setTimeout(() => setAnimFinished(true), 1700);
    return () => {
      window.clearTimeout(doneTimer);
    };
  }, [runKey]);

  const handleReplay = useCallback(() => {
    speechService.unlockAudio();
    if (audioCtxRef.current?.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {});
    }
    setRunKey((k) => k + 1);
  }, []);

  const handleEnter = useCallback(() => {
    speechService.unlockAudio();
    playEnterChime(audioCtxRef);
    setExiting(true);
    window.setTimeout(() => onComplete(), 220);
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center px-6 py-8 select-none bg-gradient-to-b from-[#FFFDF7] via-[#FFF8EC] to-[#EFF8FF] transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      data-testid="splash-welcome"
    >
      <style>{`
        @keyframes kw-base-rise {
          0% { opacity: 0; transform: translateY(34px) scale(0.84); }
          62% { opacity: 1; transform: translateY(-6px) scale(1.03); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes kw-base-breathe {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-4px) scale(1.012); }
        }
        @keyframes kw-float-pop {
          0% { opacity: 0; transform: translateY(24px) scale(0.68); }
          64% { opacity: 1; transform: translateY(-7px) scale(1.06); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes kw-float-idle-a {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-6px) rotate(-1.2deg); }
        }
        @keyframes kw-float-idle-b {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-8px) rotate(1deg); }
        }
        @keyframes kw-float-idle-c {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-6px) rotate(1.4deg); }
        }
        @keyframes kw-glow-pulse {
          0%, 100% { opacity: 0.45; transform: scale(0.94); }
          50% { opacity: 0.82; transform: scale(1.08); }
        }
      `}</style>

      {/* Hero 3A Logo Stage — 4 Pixel-Perfect Intact 1024x1024 Transparent PNG Layers (ZERO clip-path) */}
      <div
        key={runKey}
        className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center"
      >
        {/* Warm sunlit radial halo pulsing behind the center lightbulb-planet */}
        <div
          aria-hidden="true"
          style={{ animation: 'kw-glow-pulse 2.8s ease-in-out 200ms infinite both' }}
          className="absolute w-44 h-44 sm:w-56 sm:h-56 -translate-y-4 rounded-full bg-radial from-[#FFD166]/45 via-[#FFB703]/18 to-transparent blur-2xl pointer-events-none"
        />

        {/* Layer 1 (0.00s - 0.65s): Intact Open Storybook + 4 Kids + Lightbulb-Planet */}
        <img
          src="./logo-layer-base.png"
          alt="KaiWhy"
          style={{
            animation:
              'kw-base-rise 650ms cubic-bezier(0.34, 1.56, 0.64, 1) 0ms both, kw-base-breathe 3.6s ease-in-out 750ms infinite',
          }}
          className="absolute inset-0 w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(30,41,59,0.14)] pointer-events-none"
        />

        {/* Layer 2 (0.55s): Intact Left Golden Star + Yellow "?" Speech Bubble */}
        <img
          src="./logo-layer-float-1.png"
          alt=""
          aria-hidden="true"
          style={{
            transformOrigin: '38% 28%',
            animation:
              'kw-float-pop 520ms cubic-bezier(0.34, 1.56, 0.64, 1) 550ms both, kw-float-idle-a 3.0s ease-in-out 1120ms infinite',
          }}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />

        {/* Layer 3 (0.85s): Intact Center Coral "?" Speech Bubble */}
        <img
          src="./logo-layer-float-2.png"
          alt=""
          aria-hidden="true"
          style={{
            transformOrigin: '52% 22%',
            animation:
              'kw-float-pop 520ms cubic-bezier(0.34, 1.56, 0.64, 1) 850ms both, kw-float-idle-b 3.3s ease-in-out 1420ms infinite',
          }}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />

        {/* Layer 4 (1.15s): Intact Right Mint "?" Speech Bubble + Right Golden Star */}
        <img
          src="./logo-layer-float-3.png"
          alt=""
          aria-hidden="true"
          style={{
            transformOrigin: '66% 28%',
            animation:
              'kw-float-pop 520ms cubic-bezier(0.34, 1.56, 0.64, 1) 1150ms both, kw-float-idle-c 3.1s ease-in-out 1720ms infinite',
          }}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />
      </div>

      {/* Clean Simple Wordmark Directly Underneath the Hero Logo */}
      <div className="mt-2 flex flex-col items-center text-center gap-2">
        <KaiWhyWordmark size="lg" />
        <p className="text-base sm:text-lg font-bold text-[#526277] tracking-wide">
          {isTW
            ? 'KAIquest 探索宇宙 · 一起打造十萬個為什麼'
            : 'KAIquest 探索宇宙 · 一起打造十万个为什么'}
        </p>
      </div>

      {/* Manual Enter & Replay Controls (Stays on Splash until user chooses to enter) */}
      <div
        className={`mt-8 flex flex-col sm:flex-row items-center gap-3 transition-all duration-500 ${
          animFinished
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={handleEnter}
          className="btn-squishy btn-squishy-amber min-h-[60px] px-9 py-3.5 text-xl sm:text-2xl"
          data-testid="splash-enter-btn"
        >
          <Sparkles className="w-6 h-6" />
          <span>{isTW ? '開始探索！' : '开始探索！'}</span>
        </button>

        <button
          type="button"
          onClick={handleReplay}
          className="btn-squishy btn-squishy-paper min-h-[54px] px-5 py-2.5 text-sm sm:text-base text-[#526277]"
          data-testid="splash-replay-btn"
        >
          <Volume2 className="w-4 h-4 text-[#0284C7]" />
          <RotateCcw className="w-4 h-4" />
          <span>{isTW ? '重播動畫與音效' : '重播动画与音效'}</span>
        </button>
      </div>
    </div>
  );
};
