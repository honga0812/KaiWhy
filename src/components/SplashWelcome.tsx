import React, { useEffect, useState } from 'react';
import type { Locale } from '../types/kaiwhy';
import { KaiWhyWordmark } from './KaiWhyWordmark';

export interface SplashWelcomeProps {
  locale: Locale;
  onComplete: () => void;
}

const BURST_ITEMS = [
  { label: '?', bg: '#FFB703', color: '#1E293B', tx: '-118px', ty: '-72px', delay: '120ms', rot: '-16deg' },
  { label: '★', bg: '#FF6B6B', color: '#FFFDF7', tx: '122px', ty: '-66px', delay: '160ms', rot: '18deg' },
  { label: '?', bg: '#38BDF8', color: '#FFFDF7', tx: '-132px', ty: '28px', delay: '200ms', rot: '-10deg' },
  { label: '✦', bg: '#2EC4B6', color: '#FFFDF7', tx: '132px', ty: '34px', delay: '240ms', rot: '14deg' },
  { label: '★', bg: '#FFD166', color: '#9A5B00', tx: '-74px', ty: '-118px', delay: '180ms', rot: '-20deg' },
  { label: '?', bg: '#A78BFA', color: '#FFFDF7', tx: '82px', ty: '-112px', delay: '220ms', rot: '12deg' },
];

export const SplashWelcome: React.FC<SplashWelcomeProps> = ({ locale, onComplete }) => {
  const [exiting, setExiting] = useState(false);
  const isTW = locale === 'zh-TW';

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setExiting(true), 1450);
    const doneTimer = window.setTimeout(() => onComplete(), 1700);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  const handleSkip = () => {
    setExiting(true);
    window.setTimeout(() => onComplete(), 140);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleSkip}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') handleSkip();
      }}
      aria-label={isTW ? '輕點任意處進入 KaiWhy' : '轻点任意处进入 KaiWhy'}
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center px-6 select-none cursor-pointer bg-gradient-to-b from-[#FFFDF7] via-[#FFF7E6]/70 to-[#EFF8FF] transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      data-testid="splash-welcome"
    >
      <style>{`
        @keyframes kai-jelly-pop {
          0% { opacity: 0; transform: scale(0.4) translateY(18px); }
          55% { opacity: 1; transform: scale(1.08) translateY(-6px); }
          78% { opacity: 1; transform: scale(0.96) translateY(2px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes kai-burst-out {
          0% { opacity: 0; transform: translate(0px, 0px) scale(0.3) rotate(0deg); }
          55% { opacity: 1; transform: translate(var(--tx), var(--ty)) scale(1.12) rotate(var(--rot)); }
          100% { opacity: 0.95; transform: translate(var(--tx), var(--ty)) scale(1) rotate(var(--rot)); }
        }
        @keyframes kai-wordmark-rise {
          0% { opacity: 0; transform: translateY(16px) scale(0.9); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

      {/* Center Stage: Bouncy Book Cutout + Bursting Pastel Bubbles */}
      <div className="relative flex items-center justify-center w-56 h-56 sm:w-64 sm:h-64">
        {/* Soft sunlit halo */}
        <div
          className="absolute inset-4 rounded-full bg-radial from-[#FFB703]/25 via-[#38BDF8]/12 to-transparent blur-xl"
          aria-hidden="true"
        />

        {/* 6 Bursting Pastel "?" & Golden Star Bubbles */}
        {BURST_ITEMS.map((item, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            style={
              {
                '--tx': item.tx,
                '--ty': item.ty,
                '--rot': item.rot,
                backgroundColor: item.bg,
                color: item.color,
                animation: `kai-burst-out 780ms cubic-bezier(0.34, 1.56, 0.64, 1) ${item.delay} both`,
              } as React.CSSProperties
            }
            className="absolute w-10 h-10 sm:w-11 sm:h-11 rounded-full border-2 border-[#1E293B]/15 shadow-md flex items-center justify-center text-xl font-black"
          >
            {item.label}
          </span>
        ))}

        {/* Option 3A Transparent Logo Cutout with Jelly Spring */}
        <img
          src="./logo.png"
          alt="KaiWhy"
          style={{
            animation: 'kai-jelly-pop 760ms cubic-bezier(0.34, 1.56, 0.64, 1) both',
          }}
          className="relative z-10 w-44 h-44 sm:w-52 sm:h-52 object-contain drop-shadow-[0_14px_24px_rgba(30,41,59,0.16)]"
        />
      </div>

      {/* Bespoke 3D Storybook Wordmark + Subtitle */}
      <div
        style={{
          animation: 'kai-wordmark-rise 540ms cubic-bezier(0.34, 1.56, 0.64, 1) 260ms both',
        }}
        className="mt-4 flex flex-col items-center text-center gap-2.5"
      >
        <KaiWhyWordmark size="lg" />
        <p className="text-base sm:text-lg font-extrabold text-[#526277] tracking-wide">
          {isTW
            ? 'KAIquest 探索宇宙 · 一起打造十萬個為什麼'
            : 'KAIquest 探索宇宙 · 一起打造十万个为什么'}
        </p>
      </div>

      {/* Subtle tap-to-skip hint */}
      <p className="mt-10 text-xs font-bold text-[#8A99AD] tracking-wider">
        {isTW ? '輕點任意處立即開始' : '轻点任意处立即开始'}
      </p>
    </div>
  );
};
