import React from 'react';
import { BookOpen, ChevronRight, Moon, Sparkles, Star } from 'lucide-react';
import { getCopy } from '../data/i18n';
import type { NearbyResult } from '../hooks/useKaiWhyStore';
import type { OralEvalResponse } from '../services/aiBackendClient';
import type { QuestionCard, UserProfile } from '../types/kaiwhy';
import { CommunityMilestoneBanner } from './CommunityMilestoneBanner';
import { DailyQuizCard } from './DailyQuizCard';
import { NearbyRadar } from './NearbyRadar';

export interface HomeViewProps {
  profile: UserProfile;
  dailyQuizCard: QuestionCard;
  nearby: NearbyResult;
  totalQuestions: number;
  aiIllustratedCount?: number;
  collectedCount: number;
  masteredCount: number;
  collectedIds: Set<string>;
  onKnowIt: (card: QuestionCard) => void;
  onTellMe: (card: QuestionCard) => void;
  onNextQuiz: () => void;
  onOralEvaluated?: (card: QuestionCard, evalRes: OralEvalResponse) => void;
  onSelectCard: (card: QuestionCard) => void;
  onOpenMuseum: () => void;
  onOpenBedtimeRadio: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  dailyQuizCard,
  nearby,
  totalQuestions,
  aiIllustratedCount = 0,
  collectedCount,
  masteredCount,
  collectedIds,
  onKnowIt,
  onTellMe,
  onNextQuiz,
  onOralEvaluated,
  onSelectCard,
  onOpenMuseum,
  onOpenBedtimeRadio,
}) => {
  const copy = getCopy(profile.locale);
  const isTW = profile.locale === 'zh-TW';

  return (
    <main className="max-w-5xl mx-auto px-4 pt-5 pb-56 sm:pb-52 space-y-8">
      {/* 1. Hero Focus: 「今日你知道嗎？」 Daily Quiz Card */}
      <DailyQuizCard
        card={dailyQuizCard}
        locale={profile.locale}
        ageTier={profile.ageTier}
        onKnowIt={onKnowIt}
        onTellMe={onTellMe}
        onNextQuestion={onNextQuiz}
        onOralEvaluated={onOralEvaluated}
      />

      {/* 2. Mid-Page Discovery Stream: 「同城好奇心雷達」 */}
      <NearbyRadar
        nearby={nearby}
        locale={profile.locale}
        ageTier={profile.ageTier}
        collectedIds={collectedIds}
        onSelectCard={onSelectCard}
      />

      {/* 2.5 Community Co-Creation Encyclopedia Milestones */}
      <CommunityMilestoneBanner
        totalQuestions={totalQuestions}
        aiIllustratedCount={aiIllustratedCount}
        locale={profile.locale}
      />

      {/* 3. Quick Shortcut Banners: Bedtime Radio & Curiosity Museum */}
      <section
        aria-label={isTW ? '快速探索入口' : '快速探索入口'}
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {/* Bedtime Radio Shortcut */}
        <button
          type="button"
          onClick={onOpenBedtimeRadio}
          className="group text-left rounded-[28px] p-5 sm:p-6 bg-gradient-to-br from-[#312E81] via-[#3B3691] to-[#4F46E5] text-[#FFFDF7] border-2 border-[#6366F1]/50 shadow-[0_10px_24px_-8px_rgba(49,46,129,0.45),0_5px_0_#26236B] hover:-translate-y-0.5 active:translate-y-0.5 transition-all flex items-center justify-between gap-4 cursor-pointer"
          data-testid="home-shortcut-radio"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#FFFDF7]/15 border border-[#FFFDF7]/25 flex items-center justify-center shrink-0">
              <Moon className="w-7 h-7 fill-[#FDE68A] text-[#FDE68A]" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#C7D2FE]">
                <Sparkles className="w-3.5 h-3.5" />
                {isTW ? '護眼不用看螢幕' : '护眼不用看屏幕'}
              </span>
              <h3 className="text-xl font-black leading-snug mt-0.5">
                {copy.radioTitle}
              </h3>
              <p className="text-sm font-semibold text-[#E0E7FF] mt-0.5">
                {isTW ? '10 分鐘溫柔睡前播講，伴寶貝安心入睡' : '10 分钟温柔睡前播讲，伴宝贝安心入睡'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-6 h-6 shrink-0 text-[#C7D2FE] group-hover:translate-x-1 transition-transform" />
        </button>

        {/* Curiosity Museum Shortcut */}
        <button
          type="button"
          onClick={onOpenMuseum}
          className="group text-left rounded-[28px] p-5 sm:p-6 bg-gradient-to-br from-[#ECFDF5] via-[#FFFDF7] to-[#EFF8FF] text-[#1E293B] border-2 border-[#2EC4B6]/45 shadow-[0_10px_24px_-8px_rgba(30,41,59,0.08),0_5px_0_#BCECE4] hover:-translate-y-0.5 active:translate-y-0.5 transition-all flex items-center justify-between gap-4 cursor-pointer"
          data-testid="home-shortcut-museum"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#2EC4B6] text-white shadow-[0_4px_0_#169C8F] flex items-center justify-center shrink-0">
              <BookOpen className="w-7 h-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-black">
                <span className="px-2.5 py-0.5 rounded-full bg-[#2EC4B6]/15 text-[#169C8F]">
                  {copy.museumCollectedCount} {collectedCount}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFB703]/20 text-[#9A5B00]">
                  <Star className="w-3 h-3 fill-[#FFB703] text-[#D98A00]" />
                  {copy.museumMasteredCount} {masteredCount}
                </span>
              </div>
              <h3 className="text-xl font-black leading-snug mt-1">
                {copy.museumTitle}
              </h3>
              <p className="text-sm font-bold text-[#526277] mt-0.5">
                {copy.museumSubtitle}
              </p>
            </div>
          </div>
          <ChevronRight className="w-6 h-6 shrink-0 text-[#2EC4B6] group-hover:translate-x-1 transition-transform" />
        </button>
      </section>
    </main>
  );
};
