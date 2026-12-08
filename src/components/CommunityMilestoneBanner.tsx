import React, { useMemo, useState } from 'react';
import { Check, Gift, Globe2, Sparkles, Trophy } from 'lucide-react';
import type { Locale } from '../types/kaiwhy';

export interface CommunityMilestoneBannerProps {
  totalQuestions: number;
  locale: Locale;
  compact?: boolean;
}

interface MilestoneTier {
  target: number;
  shortLabel: string;
  emoji: string;
  rewardTw: string;
  rewardCn: string;
}

const MILESTONES: MilestoneTier[] = [
  {
    target: 1000,
    shortLabel: '1,000',
    emoji: '🎨',
    rewardTw: '「🎨 2 張魔法神圖卡」',
    rewardCn: '「🎨 2 张魔法神图卡」',
  },
  {
    target: 2000,
    shortLabel: '2,000',
    emoji: '🌙',
    rewardTw: '「🌙 星空恐龍特別版晚安電台」',
    rewardCn: '「🌙 星空恐龙特别版晚安电台」',
  },
  {
    target: 3000,
    shortLabel: '3,000',
    emoji: '👑',
    rewardTw: '「👑 好奇心先鋒小皇冠頭像框」',
    rewardCn: '「👑 好奇心先锋小皇冠头像框」',
  },
  {
    target: 5000,
    shortLabel: '5,000',
    emoji: '📖',
    rewardTw: '「📖 家庭紀念繪本 PDF 體驗券」',
    rewardCn: '「📖 家庭纪念绘本 PDF 体验券」',
  },
  {
    target: 10000,
    shortLabel: '10,000',
    emoji: '🏆',
    rewardTw: '「🏆 一萬個為什麼全網名人堂勳章」',
    rewardCn: '「🏆 一万个为什么全网名人堂勋章」',
  },
];

export const CommunityMilestoneBanner: React.FC<
  CommunityMilestoneBannerProps
> = ({ totalQuestions, locale, compact = false }) => {
  const isTw = locale === 'zh-TW';

  const { nextMilestone, prevTarget, progressPercent, remaining } =
    useMemo(() => {
      const next =
        MILESTONES.find((m) => totalQuestions < m.target) ??
        MILESTONES[MILESTONES.length - 1];
      const nextIdx = MILESTONES.findIndex((m) => m.target === next.target);
      const prev = nextIdx > 0 ? MILESTONES[nextIdx - 1].target : 0;

      // Smooth visual progress bar toward the current active milestone
      const span = Math.max(1, next.target - prev);
      const progressed = Math.max(0, totalQuestions - prev);
      const pct =
        totalQuestions >= MILESTONES[MILESTONES.length - 1].target
          ? 100
          : Math.min(99, Math.max(8, Math.round((progressed / span) * 100)));

      return {
        nextMilestone: next,
        prevTarget: prev,
        progressPercent: pct,
        remaining: Math.max(0, next.target - totalQuestions),
      };
    }, [totalQuestions]);

  const [selectedTarget, setSelectedTarget] = useState<number>(
    nextMilestone.target,
  );

  const inspectedTier =
    MILESTONES.find((m) => m.target === selectedTarget) ?? nextMilestone;
  const inspectedUnlocked = totalQuestions >= inspectedTier.target;

  return (
    <section
      data-testid="community-milestone-banner"
      aria-label={
        isTw
          ? '全網小朋友一起點亮好奇心大百科'
          : '全网小朋友一起点亮好奇心大百科'
      }
      className={`storybook-card relative overflow-hidden bg-gradient-to-br from-[#FFF7E6] via-[#FFFDF7] to-[#EFF8FF] ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      {/* Subtle Sunbeam & Sky Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#FFB703]/15 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 left-8 h-28 w-28 rounded-full bg-[#38BDF8]/15 blur-2xl"
      />

      {/* Top Header Row */}
      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF8FF] border border-[#BAE6FD] px-3 py-0.5 text-xs font-black text-[#0284C7]">
            <Globe2 className="h-3.5 w-3.5" />
            <span>
              {isTw
                ? '全網共創 · 十萬個為什麼挑戰'
                : '全网共创 · 十万个为什么挑战'}
            </span>
          </div>
          <h2
            className={`${
              compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
            } font-black tracking-tight text-[#1E293B]`}
          >
            {isTw
              ? '🌍 全網小朋友一起點亮好奇心大百科！'
              : '🌍 全网小朋友一起点亮好奇心大百科！'}
          </h2>
        </div>

        {/* Live Counter Pill */}
        <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-2xl border-2 border-[#FFE08A] bg-white px-4 py-2 shadow-sm">
          <Trophy className="h-5 w-5 text-[#D98A00]" />
          <div className="leading-tight">
            <div className="text-[11px] font-extrabold text-[#526277]">
              {isTw ? '已共同點亮' : '已共同点亮'}
            </div>
            <div className="text-lg font-black text-[#0284C7]">
              {totalQuestions.toLocaleString('en-US')}{' '}
              <span className="text-xs font-extrabold text-[#1E293B]">
                {isTw ? '題' : '题'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Progress Bar Toward Next Milestone */}
      <div className="relative mt-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-extrabold">
          <span className="inline-flex items-center gap-1.5 text-[#1E293B]">
            <Gift className="h-4 w-4 text-[#FF6B6B] shrink-0" />
            <span>
              {remaining > 0
                ? isTw
                  ? `距離 ${nextMilestone.target.toLocaleString('en-US')} 題大關還差 ${remaining.toLocaleString('en-US')} 題 · 達成全員送${nextMilestone.rewardTw}！`
                  : `距离 ${nextMilestone.target.toLocaleString('en-US')} 题大关还差 ${remaining.toLocaleString('en-US')} 题 · 达成全员送${nextMilestone.rewardCn}！`
                : isTw
                  ? `🎉 太厲害了！全網已達成 10,000 題大滿貫里程碑！`
                  : `🎉 太厉害了！全网已达成 10,000 题大满贯里程碑！`}
            </span>
          </span>
          <span className="text-xs font-black text-[#0284C7]">
            {prevTarget.toLocaleString('en-US')} →{' '}
            {nextMilestone.target.toLocaleString('en-US')}{' '}
            {isTw ? '題' : '题'}
          </span>
        </div>

        <div className="h-4 w-full overflow-hidden rounded-full bg-[#EFE6D2] p-0.5 shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#2EC4B6] to-[#FFB703] transition-all duration-700"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* 5 Clickable Milestone Reward Chips */}
      <div className="relative mt-4 flex flex-wrap items-center gap-2">
        {MILESTONES.map((tier) => {
          const unlocked = totalQuestions >= tier.target;
          const isNext = tier.target === nextMilestone.target && !unlocked;
          const isSelected = tier.target === inspectedTier.target;

          return (
            <button
              key={tier.target}
              type="button"
              onClick={() => setSelectedTarget(tier.target)}
              data-testid={`milestone-chip-${tier.target}`}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 px-3 py-1.5 text-xs font-black transition cursor-pointer ${
                unlocked
                  ? 'border-[#2EC4B6] bg-[#ECFDF5] text-[#169C8F]'
                  : isSelected
                    ? 'border-[#FFB703] bg-[#FFF7E6] text-[#1E293B] shadow-[0_3px_0_#D98A00]'
                    : isNext
                      ? 'border-[#38BDF8] bg-[#EFF8FF] text-[#0284C7]'
                      : 'border-[#E8DFC8] bg-white/85 text-[#526277] hover:border-[#FFB703]/60'
              }`}
            >
              {unlocked ? (
                <Check className="h-3.5 w-3.5 stroke-[3]" />
              ) : (
                <span aria-hidden="true">{tier.emoji}</span>
              )}
              <span>
                {tier.shortLabel}
                {isTw ? ' 題' : ' 题'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Inspected Milestone Reward Detail Strip */}
      <div className="relative mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#F0E6CE] bg-white/90 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#1E293B]">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#FFB703] shrink-0" />
          <span>
            <strong className="text-[#0284C7]">
              {inspectedTier.target.toLocaleString('en-US')}
              {isTw ? ' 題獎勵：' : ' 题奖励：'}
            </strong>
            {isTw ? inspectedTier.rewardTw : inspectedTier.rewardCn}
          </span>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${
            inspectedUnlocked
              ? 'bg-[#ECFDF5] text-[#169C8F]'
              : 'bg-[#FFF7E6] text-[#B45309]'
          }`}
        >
          {inspectedUnlocked
            ? isTw
              ? '✅ 全員已解鎖'
              : '✅ 全员已解锁'
            : isTw
              ? `還差 ${Math.max(0, inspectedTier.target - totalQuestions).toLocaleString('en-US')} 題`
              : `还差 ${Math.max(0, inspectedTier.target - totalQuestions).toLocaleString('en-US')} 题`}
        </span>
      </div>
    </section>
  );
};

export default CommunityMilestoneBanner;
