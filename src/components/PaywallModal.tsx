import React, { useState } from 'react';
import {
  BookHeart,
  Check,
  Crown,
  Gift,
  Globe2,
  Moon,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import type { Locale, UserProfile } from '../types/kaiwhy';

export interface PaywallModalProps {
  isOpen: boolean;
  profile: UserProfile;
  remainingFreeAsks: number;
  highlightFeature?: string | null;
  onClose: () => void;
  onTogglePro: (nextPro: boolean) => void;
  onClaimShareBonus: () => void;
}

type PlanId = 'yearly' | 'monthly' | 'family';

export const PaywallModal: React.FC<PaywallModalProps> = ({
  isOpen,
  profile,
  remainingFreeAsks,
  highlightFeature,
  onClose,
  onTogglePro,
  onClaimShareBonus,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('yearly');
  const [shareClaimed, setShareClaimed] = useState(false);
  const isTw = profile.locale === 'zh-TW';

  if (!isOpen) return null;

  const handleShareForBonus = () => {
    const shareText = isTw
      ? `🌟 我家 ${profile.childName} 正在用 KaiWhy 探索十萬個為什麼！AI 老師雙語講解＋專屬繪本圖卡超好玩～`
      : `🌟 我家 ${profile.childName} 正在用 KaiWhy 探索十万个为什么！AI 老师双语讲解＋专属绘本图卡超好玩～`;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(shareText);
    }
    onClaimShareBonus();
    setShareClaimed(true);
  };

  const plans: {
    id: PlanId;
    badge?: string;
    title: string;
    price: string;
    sub: string;
  }[] = [
    {
      id: 'yearly',
      badge: isTw ? '🔥 最多家長選 · 省 44%' : '🔥 最多家长选 · 省 44%',
      title: isTw ? 'KaiWhy Pro 年卡' : 'KaiWhy Pro 年卡',
      price: '$39.99 / 年',
      sub: isTw ? '含 7 天免費試用 · 每天不到 NT$3.5' : '含 7 天免费试用 · 每天不到 ¥0.8',
    },
    {
      id: 'monthly',
      title: isTw ? 'KaiWhy Pro 月卡' : 'KaiWhy Pro 月卡',
      price: '$5.99 / 月',
      sub: isTw ? '隨時可取消 · 彈性訂閱' : '随时可取消 · 弹性订阅',
    },
    {
      id: 'family',
      badge: isTw ? '✨ Kai 系列通用' : '✨ Kai 系列通用',
      title: 'Kai Family Pass',
      price: '$59.99 / 年',
      sub: isTw
        ? '一票解鎖 KaiWhy + Kai_Story + Kai_Drew + Kai_Speak'
        : '一票解锁 KaiWhy + Kai_Story + Kai_Drew + Kai_Speak',
    },
  ];

  const comparisonRows = [
    {
      icon: Sparkles,
      feature: isTw ? '每日 AI 自由提問' : '每日 AI 自由提问',
      free: isTw ? '每日 5 次（瀏覽他人免費）' : '每日 5 次（浏览他人免费）',
      pro: isTw ? '暢問模式（含防刷保護）' : '畅问模式（含防刷保护）',
    },
    {
      icon: Globe2,
      feature: isTw ? '中英雙語外教模式' : '中英双语外教模式',
      free: isTw ? '中文老師 + 1 個英文詞' : '中文老师 + 1 个英文词',
      pro: isTw ? '一鍵切換純英文外教精講' : '一键切换纯英文外教精讲',
    },
    {
      icon: BookHeart,
      feature: isTw ? '專屬 AI 繪本圖卡與圖鑑' : '专属 AI 绘本图卡与图鉴',
      free: isTw ? '回顧最近 30 張圖卡' : '回顾最近 30 张图卡',
      pro: isTw ? '無限永久收藏 + PDF 紀念繪本' : '无限永久收藏 + PDF 纪念绘本',
    },
    {
      icon: Moon,
      feature: isTw ? '睡前晚安電台 & 成長週報' : '睡前晚安电台 & 成长周报',
      free: isTw ? '基礎試聽' : '基础试听',
      pro: isTw ? '每日定制晚安電台 + 完整週報' : '每日定制晚安电台 + 完整周报',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#1E293B]/60 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="KaiWhy Pro"
      onClick={onClose}
      data-testid="paywall-modal"
    >
      <div
        className="storybook-card relative w-full max-w-2xl max-h-[94dvh] rounded-t-[32px] rounded-b-none sm:rounded-[28px] overflow-y-auto bg-[#FFFDF7] p-5 sm:p-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-5 my-0 sm:my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FFB703] to-[#FFD166] px-3 py-1 text-xs font-black text-[#1E293B]">
              <Crown className="h-3.5 w-3.5" />
              <span>
                {profile.isPro
                  ? isTw
                    ? '已啟用 KaiWhy Pro 會員'
                    : '已启用 KaiWhy Pro 会员'
                  : isTw
                    ? '家長專區 · 解鎖完整雙語探索'
                    : '家长专区 · 解锁完整双语探索'}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#1E293B]">
              {isTw
                ? '請一位 24 小時溫柔雙語老師回家'
                : '请一位 24 小时温柔双语老师回家'}
            </h2>
            {highlightFeature && !profile.isPro && (
              <p className="text-sm font-extrabold text-[#0284C7]">
                ✨ {highlightFeature}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-2xl bg-[#FFF7E6] border-2 border-[#E8DFC8] text-[#526277] hover:text-[#1E293B] flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free vs Pro Comparison Table */}
        <div className="rounded-[22px] border-2 border-[#EFE4CA] bg-white overflow-hidden">
          <div className="grid grid-cols-12 bg-[#FFF7E6] px-3.5 py-2.5 text-xs font-black text-[#526277] border-b border-[#EFE4CA]">
            <div className="col-span-5">{isTw ? '功能權益' : '功能权益'}</div>
            <div className="col-span-3 text-center">{isTw ? '免費版' : '免费版'}</div>
            <div className="col-span-4 text-center text-[#B45309]">👑 Pro / 全家桶</div>
          </div>
          <div className="divide-y divide-[#F5ECD8]">
            {comparisonRows.map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.feature}
                  className="grid grid-cols-12 items-center px-3.5 py-3 text-xs sm:text-sm gap-2"
                >
                  <div className="col-span-5 flex items-center gap-2 font-extrabold text-[#1E293B]">
                    <Icon className="w-4 h-4 text-[#0284C7] shrink-0" />
                    <span>{row.feature}</span>
                  </div>
                  <div className="col-span-3 text-center font-semibold text-[#526277]">
                    {row.free}
                  </div>
                  <div className="col-span-4 text-center font-black text-[#169C8F] flex items-center justify-center gap-1">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{row.pro}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Plan Selector Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {plans.map((plan) => {
            const active = selectedPlan === plan.id;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => setSelectedPlan(plan.id)}
                className={`relative rounded-[22px] border-2 p-4 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[#FFB703] bg-[#FFF7E6] shadow-[0_4px_0_#D98A00]'
                    : 'border-[#E8DFC8] bg-white hover:border-[#FFB703]/60'
                }`}
              >
                {plan.badge && (
                  <span className="inline-block mb-1.5 rounded-full bg-[#FFB703] px-2.5 py-0.5 text-[11px] font-black text-[#1E293B]">
                    {plan.badge}
                  </span>
                )}
                <div className="text-sm font-black text-[#1E293B]">{plan.title}</div>
                <div className="mt-1 text-xl font-black text-[#0284C7]">{plan.price}</div>
                <div className="mt-1 text-xs font-bold text-[#526277] leading-snug">
                  {plan.sub}
                </div>
              </button>
            );
          })}
        </div>

        {/* Primary CTA (Interactive Demo Pro Unlock / Switch Back) */}
        <div className="space-y-2.5">
          {!profile.isPro ? (
            <button
              type="button"
              onClick={() => {
                onTogglePro(true);
                onClose();
              }}
              className="btn-squishy btn-squishy-amber w-full min-h-[60px] text-lg"
              data-testid="paywall-unlock-pro-btn"
            >
              <Crown className="w-5 h-5" />
              <span>
                {isTw
                  ? '開始 7 天免費試用（Demo 一鍵啟用 Pro）'
                  : '开始 7 天免费试用（Demo 一键启用 Pro）'}
              </span>
            </button>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl bg-[#ECFDF5] border-2 border-[#2EC4B6] p-4">
              <div className="text-sm font-black text-[#169C8F]">
                🎉 {isTw ? '你目前已是 Pro 會員，全功能已解鎖！' : '你目前已是 Pro 会员，全功能已解锁！'}
              </div>
              <button
                type="button"
                onClick={() => onTogglePro(false)}
                className="btn-squishy btn-squishy-paper min-h-[44px] px-4 text-xs sm:text-sm shrink-0"
              >
                {isTw ? '切回免費版測試' : '切回免费版测试'}
              </button>
            </div>
          )}
        </div>

        {/* Viral Growth Card for Free Users: Share for +3 Free Asks! */}
        {!profile.isPro && (
          <div className="rounded-[22px] border-2 border-dashed border-[#38BDF8]/60 bg-[#EFF8FF] p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white border border-[#CBE7FA] flex items-center justify-center shrink-0">
                <Gift className="w-6 h-6 text-[#0284C7]" />
              </div>
              <div>
                <div className="text-sm font-black text-[#1E293B]">
                  {isTw
                    ? `今日免費提問剩餘 ${remainingFreeAsks} 次 · 分享免費領 +3 次！`
                    : `今日免费提问剩余 ${remainingFreeAsks} 次 · 分享免费领 +3 次！`}
                </div>
                <p className="text-xs font-bold text-[#526277] mt-0.5">
                  {isTw
                    ? '把寶貝的奇思妙想分享給親友，立刻免費多送 3 次 AI 提問額度。'
                    : '把宝贝的奇思妙想分享给亲友，立刻免费多送 3 次 AI 提问额度。'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleShareForBonus}
              disabled={shareClaimed}
              className="btn-squishy btn-squishy-sky min-h-[48px] px-4 text-sm shrink-0 disabled:opacity-60"
              data-testid="paywall-share-bonus-btn"
            >
              <Share2 className="w-4 h-4" />
              <span>
                {shareClaimed
                  ? isTw
                    ? '已領取 +3 次！'
                    : '已领取 +3 次！'
                  : isTw
                    ? '分享領 +3 次'
                    : '分享领 +3 次'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
