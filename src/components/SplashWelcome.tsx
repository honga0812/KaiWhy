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
 * 1) Book-open warm chord (0.05s)
 * 2) 4 ascending marimba pops for the 4 peeking kids (0.48s - 0.96s)
 * 3) Shimmering harp C-major arpeggio for the center glowing lightbulb-planet (1.10s)
 * 4) Bright bell sparkles for the top "?" speech bubbles & stars (1.62s)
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

    // Phase 1: Soft book-open chime (C4 + G4)
    playTone(261.63, 0.05, 0.42, 'sine', 0.11);
    playTone(392.0, 0.12, 0.38, 'triangle', 0.08);

    // Phase 2: 4 ascending marimba pops for the 4 peeking kids
    const kidNotes = [523.25, 587.33, 659.25, 783.99]; // C5, D5, E5, G5
    kidNotes.forEach((freq, i) => {
      playTone(freq, 0.48 + i * 0.16, 0.22, 'triangle', 0.12);
    });

    // Phase 3: Shimmering harp C-major arpeggio for the spinning lightbulb-planet
    const harpNotes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    harpNotes.forEach((freq, i) => {
      playTone(freq, 1.12 + i * 0.08, 0.45, 'sine', 0.09);
    });

    // Phase 4: Bright bell sparkle for the top "?" marks & stars
    playTone(1318.51, 1.62, 0.45, 'sine', 0.08); // E6
    playTone(1567.98, 1.74, 0.55, 'sine', 0.08); // G6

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
    const doneTimer = window.setTimeout(() => setAnimFinished(true), 2100);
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
        @keyframes kw-book-rise {
          0% { opacity: 0; transform: translateY(34px) scale(0.88); }
          65% { opacity: 1; transform: translateY(-4px) scale(1.02); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes kw-kid-peek {
          0% { opacity: 0; transform: translateY(28px) scale(0.76); }
          62% { opacity: 1; transform: translateY(-6px) scale(1.07); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes kw-bulb-rise {
          0% { opacity: 0; transform: translateY(36px) scale(0.55) rotate(-14deg); }
          65% { opacity: 1; transform: translateY(-6px) scale(1.06) rotate(5deg); }
          100% { opacity: 1; transform: translateY(0) scale(1) rotate(0deg); }
        }
        @keyframes kw-marks-pop {
          0% { opacity: 0; transform: translateY(18px) scale(0.5); }
          65% { opacity: 1; transform: translateY(-5px) scale(1.08); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes kw-unified-in {
          0% { opacity: 0; }
          100% { opacity: 1; }
        }
        @keyframes kw-live-float {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-5px) scale(1.015); }
        }
        @keyframes kw-glow-pulse {
          0%, 100% { opacity: 0.45; transform: scale(0.95); }
          50% { opacity: 0.8; transform: scale(1.06); }
        }
      `}</style>

      {/* Hero 3A Logo Stage — Layered Animation of Actual Logo Elements */}
      <div
        key={runKey}
        className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center"
      >
        {/* Warm sunlit aura behind the center lightbulb-planet */}
        <div
          aria-hidden="true"
          style={{ animation: 'kw-glow-pulse 2.8s ease-in-out 1.05s infinite both' }}
          className="absolute w-44 h-44 sm:w-56 sm:h-56 -translate-y-4 rounded-full bg-radial from-[#FFD166]/45 via-[#FFB703]/18 to-transparent blur-2xl pointer-events-none"
        />

        {/* Phase 1 (0.00s - 0.45s): Open Storybook Base */}
        <img
          src="./logo.png"
          alt=""
          aria-hidden="true"
          style={{
            clipPath: 'polygon(6% 52%, 95% 52%, 95% 90%, 6% 90%)',
            animation: 'kw-book-rise 450ms cubic-bezier(0.34, 1.56, 0.64, 1) 0ms both',
          }}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />

        {/* Phase 2 (0.45s - 1.15s): 4 Kids Peeking Out One By One */}
        {/* Kid 1: Far Left (girl with pigtails & round glasses) */}
        <img
          src="./logo.png"
          alt=""
          aria-hidden="true"
          style={{
            clipPath: 'polygon(4% 37%, 26% 37%, 26% 58%, 4% 58%)',
            animation: 'kw-kid-peek 420ms cubic-bezier(0.34, 1.56, 0.64, 1) 450ms both',
          }}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />
        {/* Kid 2: Inner Left (boy in blue cap) */}
        <img
          src="./logo.png"
          alt=""
          aria-hidden="true"
          style={{
            clipPath: 'polygon(24% 38%, 44% 38%, 44% 56%, 24% 56%)',
            animation: 'kw-kid-peek 420ms cubic-bezier(0.34, 1.56, 0.64, 1) 610ms both',
          }}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />
        {/* Kid 3: Inner Right (boy pointing up) */}
        <img
          src="./logo.png"
          alt=""
          aria-hidden="true"
          style={{
            clipPath: 'polygon(58% 40%, 76% 40%, 76% 56%, 58% 56%)',
            animation: 'kw-kid-peek 420ms cubic-bezier(0.34, 1.56, 0.64, 1) 770ms both',
          }}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />
        {/* Kid 4: Far Right (boy waving) */}
        <img
          src="./logo.png"
          alt=""
          aria-hidden="true"
          style={{
            clipPath: 'polygon(75% 39%, 96% 39%, 96% 57%, 75% 57%)',
            animation: 'kw-kid-peek 420ms cubic-bezier(0.34, 1.56, 0.64, 1) 930ms both',
          }}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />

        {/* Phase 3 (1.05s - 1.65s): Center Glowing Lightbulb-Planet Rising & Rotating */}
        <img
          src="./logo.png"
          alt=""
          aria-hidden="true"
          style={{
            clipPath: 'polygon(33% 29%, 70% 29%, 70% 60%, 33% 60%)',
            transformOrigin: '52% 45%',
            animation: 'kw-bulb-rise 600ms cubic-bezier(0.34, 1.56, 0.64, 1) 1050ms both',
          }}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />

        {/* Phase 4 (1.55s - 2.10s): Top "?" Speech Bubbles & Golden Stars Pop Up */}
        <img
          src="./logo.png"
          alt=""
          aria-hidden="true"
          style={{
            clipPath: 'polygon(28% 12%, 78% 12%, 78% 36%, 28% 36%)',
            transformOrigin: '52% 28%',
            animation: 'kw-marks-pop 520ms cubic-bezier(0.34, 1.56, 0.64, 1) 1550ms both',
          }}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />

        {/* Unified Crisp Full Logo settles seamlessly at 2.02s with gentle live idle float */}
        <img
          src="./logo.png"
          alt="KaiWhy"
          style={{
            animation:
              'kw-unified-in 260ms ease-out 2000ms both, kw-live-float 3.4s ease-in-out 2260ms infinite',
          }}
          className="relative z-10 w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(30,41,59,0.14)]"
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
