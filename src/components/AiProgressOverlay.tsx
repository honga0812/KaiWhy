import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { Locale } from '../types/kaiwhy';

export interface AiProgressOverlayProps {
  isOpen: boolean;
  question: string;
  locale: Locale;
  modelName?: string | null;
}

export const AiProgressOverlay: React.FC<AiProgressOverlayProps> = ({
  isOpen,
  question,
  locale,
  modelName,
}) => {
  const [percent, setPercent] = useState(8);
  const isTw = locale === 'zh-TW';

  useEffect(() => {
    if (!isOpen) {
      setPercent(8);
      return;
    }

    setPercent(12);
    const start = Date.now();
    const timer = window.setInterval(() => {
      const elapsedSec = (Date.now() - start) / 1000;
      // Smooth asymptotic curve: reaches ~45% in 2.5s, ~75% in 6s, ~92% in 12s, caps at 96%
      const next = Math.min(96, Math.round(12 + 84 * (1 - Math.exp(-elapsedSec / 4.8))));
      setPercent(next);
    }, 180);

    return () => window.clearInterval(timer);
  }, [isOpen, question]);

  if (!isOpen) return null;

  const stageLabel =
    percent < 30
      ? isTw
        ? '🔍 正在檢索雲端知識庫...'
        : '🔍 正在检索云端知识库...'
      : percent < 62
        ? isTw
          ? '🧠 老師正在整理真實科學原理與生活對比...'
          : '🧠 老师正在整理真实科学原理与生活对比...'
        : percent < 86
          ? isTw
            ? '🌍 正在準備中英雙語講解與關鍵單字...'
            : '🌍 正在准备中英双语讲解与关键单词...'
          : isTw
            ? '🎨 馬上就好！正在裝訂你的專屬繪本圖卡...'
            : '🎨 马上就好！正在装订你的专属绘本图卡...';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#1E293B]/55 backdrop-blur-sm select-none"
      role="status"
      aria-live="polite"
      aria-busy="true"
      data-testid="ai-progress-overlay"
    >
      <div className="storybook-card w-full max-w-md bg-[#FFFDF7] p-6 sm:p-7 space-y-5 text-center shadow-2xl">
        {/* Animated Mascot Orb */}
        <div className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-[#FFF7E6] to-[#EFF8FF] border-4 border-[#FFB703] flex items-center justify-center shadow-md animate-kai-float">
          <span className="text-4xl" aria-hidden="true">
            🦉
          </span>
        </div>

        {/* Question being answered */}
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFF8FF] border border-[#38BDF8]/40 text-xs font-black text-[#0369A1]">
            <Sparkles className="w-3.5 h-3.5 text-[#0284C7]" />
            <span>
              {isTw
                ? `老師準備解答中${modelName ? ` · ${modelName}` : ''}`
                : `老师准备解答中${modelName ? ` · ${modelName}` : ''}`}
            </span>
          </div>
          {question && (
            <h3 className="text-lg sm:text-xl font-black text-[#1E293B] leading-snug px-2">
              「{question}」
            </h3>
          )}
        </div>

        {/* Big Percentage + Progress Bar */}
        <div className="space-y-2.5">
          <div className="flex items-end justify-between px-1">
            <span className="text-sm font-extrabold text-[#526277] text-left">
              {stageLabel}
            </span>
            <span
              className="text-2xl font-black text-[#0284C7] tabular-nums shrink-0 ml-2"
              data-testid="ai-progress-percent"
            >
              {percent}%
            </span>
          </div>

          <div className="w-full h-4 rounded-full bg-[#EFE4CA] overflow-hidden p-0.5 border border-[#E2D6B8]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#2EC4B6] to-[#FFB703] transition-all duration-300 ease-out"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        <p className="text-xs font-bold text-[#8A99AD]">
          {isTw
            ? '請稍等一下喔，答案出來前先不要重複點擊 💛'
            : '请稍等一下哦，答案出来前先不要重复点击 💛'}
        </p>
      </div>
    </div>
  );
};
