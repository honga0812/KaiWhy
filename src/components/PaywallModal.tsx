import React, { useMemo, useState } from 'react';
import {
  Bell,
  BookHeart,
  CalendarCheck,
  Check,
  Crown,
  Gift,
  Globe2,
  Moon,
  Share2,
  ShieldCheck,
  Sparkles,
  Tag,
  Users,
  X,
} from 'lucide-react';
import type { UserProfile } from '../types/kaiwhy';

export interface PaywallModalProps {
  isOpen: boolean;
  profile: UserProfile;
  remainingFreeAsks: number;
  highlightFeature?: string | null;
  onClose: () => void;
  onTogglePro: (nextPro: boolean) => void;
  onClaimShareBonus: () => void;
}

type PlanId = 'monthly' | 'yearly' | 'family';
type Currency = 'TWD' | 'USD';

interface PromoConfig {
  code: string;
  discountRate: number; // e.g. 0.7 means 30% off (7折)
  labelTw: string;
  labelCn: string;
}

const PROMO_CODES: Record<string, PromoConfig> = {
  KAIFOUNDER: {
    code: 'KAIFOUNDER',
    discountRate: 0.7,
    labelTw: '創始會員專屬 7 折優惠已套用！',
    labelCn: '创始会员专属 7 折优惠已生效！',
  },
  KAI48HR: {
    code: 'KAI48HR',
    discountRate: 0.8,
    labelTw: '48 小時限時早鳥 8 折優惠已套用！',
    labelCn: '48 小时限时早鸟 8 折优惠已生效！',
  },
  MAMAAMY: {
    code: 'MAMAAMY',
    discountRate: 0.85,
    labelTw: 'MAMAAMY 親子團購 85 折優惠已套用！',
    labelCn: 'MAMAAMY 亲子团购 85 折优惠已生效！',
  },
};

function formatPrice(amount: number, currency: Currency): string {
  if (currency === 'TWD') {
    return `NT$${Math.round(amount).toLocaleString('en-US')}`;
  }
  return `$${amount.toFixed(2)}`;
}

export const PaywallModal: React.FC<PaywallModalProps> = ({
  isOpen,
  profile,
  remainingFreeAsks,
  highlightFeature,
  onClose,
  onTogglePro,
  onClaimShareBonus,
}) => {
  const isTw = profile.locale === 'zh-TW';
  const [currency, setCurrency] = useState<Currency>('TWD');
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('family');
  const [shareClaimed, setShareClaimed] = useState(false);

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoConfig | null>(null);
  const [promoHint, setPromoHint] = useState<string | null>(null);

  const plans = useMemo(() => {
    const isTwd = currency === 'TWD';
    const discount = appliedPromo?.discountRate ?? 1;

    const monthlyBase = isTwd ? 320 : 9.99;
    const yearlyBase = isTwd ? 1590 : 49.99;
    const familyBase = isTwd ? 2190 : 69.99;

    return [
      {
        id: 'monthly' as PlanId,
        badge: isTw ? '彈性單月' : '弹性单月',
        badgeStyle: 'bg-[#EFF8FF] text-[#0284C7]',
        title: isTw ? '單品月費 VIP' : '单品月费 VIP',
        basePrice: monthlyBase,
        finalPrice: monthlyBase * discount,
        period: isTw ? '/ 月' : '/ 月',
        subHighlight: isTw
          ? '無 7 天試用 · 立即訂閱計費'
          : '无 7 天试用 · 立即订阅计费',
        bullets: [
          isTw ? 'KaiWhy 單一 App 全功能解鎖' : 'KaiWhy 单一 App 全功能解锁',
          isTw ? '隨時可取消，無長約壓力' : '随时可取消，无长约压力',
        ],
        hasTrial: false,
      },
      {
        id: 'yearly' as PlanId,
        badge: isTw
          ? isTwd
            ? '🔥 省 59%'
            : '🔥 省 58%'
          : isTwd
            ? '🔥 省 59%'
            : '🔥 省 58%',
        badgeStyle: 'bg-[#ECFDF5] text-[#169C8F]',
        title: isTw ? '單品年費 VIP' : '单品年费 VIP',
        basePrice: yearlyBase,
        finalPrice: yearlyBase * discount,
        period: isTw ? '/ 年' : '/ 年',
        subHighlight: isTwd
          ? isTw
            ? '折合 NT$133/月 · 省 59%'
            : '折合 NT$133/月 · 省 59%'
          : isTw
            ? '折合 $4.16/月 · 省 58%'
            : '折合 $4.16/月 · 省 58%',
        bullets: [
          isTw ? '含 7 天免費試用（第 5 天主動提醒）' : '含 7 天免费试用（第 5 天主动提醒）',
          isTw ? '最多 5 位孩子專屬成長檔案' : '最多 5 位孩子专属成长档案',
        ],
        hasTrial: true,
      },
      {
        id: 'family' as PlanId,
        badge: isTw
          ? '★ 最推薦 · 全家桶'
          : '★ 最推荐 · 全家桶',
        badgeStyle: 'bg-gradient-to-r from-[#FFB703] to-[#FB8500] text-[#1E293B]',
        title: isTw
          ? 'KaiQuest Family Pass 全家桶'
          : 'KaiQuest Family Pass 全家桶',
        basePrice: familyBase,
        finalPrice: familyBase * discount,
        period: isTw ? '/ 年' : '/ 年',
        subHighlight: isTwd
          ? isTw
            ? '平均 NT$6/天 · 含 7 天免費試用'
            : '平均 NT$6/天 · 含 7 天免费试用'
          : isTw
            ? '平均 $5.83/月 · 含 7 天免費試用'
            : '平均 $5.83/月 · 含 7 天免费试用',
        bullets: [
          isTw
            ? '一次解鎖 KaiSpeak + KaiDance + KaiDraw + KaiPiano + KaiWhy 及後續全系列'
            : '一次解锁 KaiSpeak + KaiDance + KaiDraw + KaiPiano + KaiWhy 及后续全系列',
          isTw
            ? '最多 5 位孩子檔案 · KaiQuest ID 跨 iOS & Android 同步'
            : '最多 5 位孩子档案 · KaiQuest ID 跨 iOS & Android 同步',
        ],
        hasTrial: true,
      },
    ];
  }, [currency, appliedPromo, isTw]);

  if (!isOpen) return null;

  const activePlanObj = plans.find((p) => p.id === selectedPlan) ?? plans[2];

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setAppliedPromo(null);
      setPromoHint(null);
      return;
    }
    const found = PROMO_CODES[code];
    if (found) {
      setAppliedPromo(found);
      setPromoHint(null);
    } else {
      setAppliedPromo(null);
      setPromoHint(
        isTw
          ? '試試看優惠碼：KAIFOUNDER、KAI48HR 或 MAMAAMY 喔！'
          : '试试看优惠码：KAIFOUNDER、KAI48HR 或 MAMAAMY 哦！',
      );
    }
  };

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
      feature: isTw ? '魔法神圖卡（AI 典藏插畫）' : '魔法神图卡（AI 典藏插画）',
      free: isTw ? '每日免費領 2 張' : '每日免费领 2 张',
      pro: isTw ? '每日領 20 張 + 全網共創圖鑑 + 相簿下載' : '每日领 20 张 + 全网共创图鉴 + 相册下载',
    },
    {
      icon: Users,
      feature: isTw ? '多孩專屬檔案與同步' : '多孩专属档案与同步',
      free: isTw ? '1 位孩子檔案' : '1 位孩子档案',
      pro: isTw ? '最多 5 位孩子 · 跨裝置同步' : '最多 5 位孩子 · 跨设备同步',
    },
    {
      icon: Moon,
      feature: isTw ? '睡前晚安電台 & 成長週報' : '睡前晚安电台 & 成长周报',
      free: isTw ? '基礎試聽' : '基础试听',
      pro: isTw ? '每日定制晚安電台 + 完整週報' : '每日定制晚安电台 + 完整周报',
    },
  ];

  const trialSteps = [
    {
      day: 'Day 0',
      icon: Sparkles,
      title: isTw ? '今日免費開始' : '今日免费开始',
      desc: isTw ? '立即解鎖全部雙語探索與圖鑑' : '立即解锁全部双语探索与图鉴',
      bg: 'bg-[#EFF8FF] border-[#BAE6FD]',
      color: 'text-[#0284C7]',
    },
    {
      day: 'Day 5',
      icon: Bell,
      title: isTw ? '到期前主動提醒' : '到期前主动提醒',
      desc: isTw ? '試用結束前 2 天貼心通知' : '试用结束前 2 天贴心通知',
      bg: 'bg-[#FFF7E6] border-[#FFE08A]',
      color: 'text-[#B45309]',
    },
    {
      day: 'Day 7',
      icon: ShieldCheck,
      title: isTw ? '滿意再續費' : '满意再续费',
      desc: isTw ? '絕不偷偷扣款，隨時一鍵取消' : '绝不偷偷扣款，随时一键取消',
      bg: 'bg-[#ECFDF5] border-[#A7F3D0]',
      color: 'text-[#169C8F]',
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
        className="storybook-card relative w-full max-w-3xl max-h-[94dvh] rounded-t-[32px] rounded-b-none sm:rounded-[28px] overflow-y-auto bg-[#FFFDF7] p-5 sm:p-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-5 my-0 sm:my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header + Currency Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FFB703] to-[#FFD166] px-3 py-1 text-xs font-black text-[#1E293B]">
              <Crown className="h-3.5 w-3.5" />
              <span>
                {profile.isPro
                  ? isTw
                    ? '已啟用 KaiWhy Pro / Family Pass 會員'
                    : '已启用 KaiWhy Pro / Family Pass 会员'
                  : isTw
                    ? 'KaiQuest 官方透明方案 · 家長專區'
                    : 'KaiQuest 官方透明方案 · 家长专区'}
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

          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            {/* Currency Pill Toggle */}
            <div
              className="inline-flex items-center rounded-2xl border-2 border-[#E8DFC8] bg-[#FFF7E6] p-1"
              role="group"
              aria-label={isTw ? '切換幣別' : '切换币别'}
            >
              <button
                type="button"
                onClick={() => setCurrency('TWD')}
                data-testid="currency-twd-btn"
                className={`rounded-xl px-3 py-1.5 text-xs font-black transition cursor-pointer ${
                  currency === 'TWD'
                    ? 'bg-[#1E293B] text-[#FFFDF7] shadow-sm'
                    : 'text-[#526277] hover:text-[#1E293B]'
                }`}
              >
                台灣 (NT$)
              </button>
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                data-testid="currency-usd-btn"
                className={`rounded-xl px-3 py-1.5 text-xs font-black transition cursor-pointer ${
                  currency === 'USD'
                    ? 'bg-[#1E293B] text-[#FFFDF7] shadow-sm'
                    : 'text-[#526277] hover:text-[#1E293B]'
                }`}
              >
                北美 / 全球 (USD $)
              </button>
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
        </div>

        {/* Free Permanent Experience Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#D7EFE8] bg-[#ECFDF5] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center rounded-full bg-[#2EC4B6] px-2.5 py-0.5 text-xs font-black text-white">
              Free
            </span>
            <span className="text-sm font-black text-[#1E293B]">
              {isTw
                ? `免費永久體驗版 (${currency === 'TWD' ? 'NT$0' : '$0'})`
                : `免费永久体验版 (${currency === 'TWD' ? 'NT$0' : '$0'})`}
            </span>
          </div>
          <span className="text-xs font-bold text-[#169C8F]">
            {isTw
              ? '每日 5 次 AI 提問 · 每日 2 張魔法神圖卡 · 全站圖鑑免費瀏覽'
              : '每日 5 次 AI 提问 · 每日 2 张魔法神图卡 · 全站图鉴免费浏览'}
          </span>
        </div>

        {/* Official 3-Tier Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {plans.map((plan) => {
            const active = selectedPlan === plan.id;
            const isFamily = plan.id === 'family';
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => setSelectedPlan(plan.id)}
                data-testid={`plan-card-${plan.id}`}
                className={`relative flex flex-col justify-between rounded-[24px] border-2 p-4 text-left transition-all cursor-pointer ${
                  active
                    ? isFamily
                      ? 'border-[#FFB703] bg-gradient-to-b from-[#FFF7E6] to-[#FFFDF7] shadow-[0_5px_0_#D98A00] ring-2 ring-[#FFB703]/40'
                      : 'border-[#38BDF8] bg-[#EFF8FF]/70 shadow-[0_5px_0_#0284C7]'
                    : 'border-[#E8DFC8] bg-white hover:border-[#FFB703]/60'
                }`}
              >
                <div>
                  <span
                    className={`inline-block mb-2 rounded-full px-2.5 py-0.5 text-[11px] font-black ${plan.badgeStyle}`}
                  >
                    {plan.badge}
                  </span>

                  <div className="text-base font-black text-[#1E293B] leading-snug">
                    {plan.title}
                  </div>

                  <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-2xl font-black text-[#0284C7]">
                      {formatPrice(plan.finalPrice, currency)}
                    </span>
                    <span className="text-xs font-extrabold text-[#526277]">
                      {plan.period}
                    </span>
                    {appliedPromo && (
                      <span className="text-xs font-bold text-[#94A3B8] line-through">
                        {formatPrice(plan.basePrice, currency)}
                      </span>
                    )}
                  </div>

                  <div className="mt-1 text-xs font-extrabold text-[#B45309]">
                    {plan.subHighlight}
                  </div>

                  <ul className="mt-3 space-y-1.5 border-t border-[#F0E6CE] pt-2.5">
                    {plan.bullets.map((b) => (
                      <li
                        key={b}
                        className="flex items-start gap-1.5 text-xs font-bold text-[#526277] leading-snug"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#169C8F]" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-3 flex items-center justify-end">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                      active
                        ? 'border-[#FFB703] bg-[#FFB703] text-[#1E293B]'
                        : 'border-[#D9CEB4] bg-white text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* 3-Step Transparent Trial Timeline */}
        <div className="rounded-[24px] border-2 border-[#EFE4CA] bg-white p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-sm font-black text-[#1E293B]">
              <CalendarCheck className="h-4 w-4 text-[#169C8F]" />
              <span>
                {isTw
                  ? '透明 7 天免費試用承諾（年費 VIP & Family Pass 適用）'
                  : '透明 7 天免费试用承诺（年费 VIP & Family Pass 适用）'}
              </span>
            </div>
            {!activePlanObj.hasTrial && (
              <span className="rounded-full bg-[#FFF7E6] px-2.5 py-0.5 text-[11px] font-extrabold text-[#B45309]">
                {isTw
                  ? '註：月費 VIP 採立即計費，不含試用期'
                  : '注：月费 VIP 采立即计费，不含试用期'}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {trialSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.day}
                  className={`rounded-2xl border p-3 ${step.bg}`}
                >
                  <div className="flex items-center gap-1.5">
                    <Icon className={`h-4 w-4 ${step.color}`} />
                    <span className={`text-xs font-black ${step.color}`}>
                      {step.day}
                    </span>
                    <span className="text-xs font-black text-[#1E293B]">
                      {step.title}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-[#526277]">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Promo Code Input */}
        <form
          onSubmit={handleApplyPromo}
          className="rounded-2xl border-2 border-[#EFE4CA] bg-[#FFF7E6]/60 p-3.5"
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="flex items-center gap-2 flex-1 rounded-xl border-2 border-[#E8DFC8] bg-white px-3 py-2">
              <Tag className="h-4 w-4 text-[#D98A00] shrink-0" />
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder={
                  isTw
                    ? '輸入優惠碼（如 KAIFOUNDER、KAI48HR、MAMAAMY）'
                    : '输入优惠码（如 KAIFOUNDER、KAI48HR、MAMAAMY）'
                }
                data-testid="promo-code-input"
                className="w-full bg-transparent text-sm font-bold text-[#1E293B] placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              data-testid="promo-code-apply-btn"
              className="btn-squishy btn-squishy-paper min-h-[44px] px-5 text-sm shrink-0"
            >
              {isTw ? '套用優惠碼' : '应用优惠码'}
            </button>
          </div>
          {appliedPromo && (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-black text-[#169C8F]">
              <Check className="h-3.5 w-3.5" />
              <span>
                {appliedPromo.code} · {isTw ? appliedPromo.labelTw : appliedPromo.labelCn}
              </span>
            </p>
          )}
          {promoHint && (
            <p className="mt-2 text-xs font-bold text-[#B45309]">
              💡 {promoHint}
            </p>
          )}
        </form>

        {/* Free vs Pro Comparison Table */}
        <div className="rounded-[22px] border-2 border-[#EFE4CA] bg-white overflow-hidden">
          <div className="grid grid-cols-12 bg-[#FFF7E6] px-3.5 py-2.5 text-xs font-black text-[#526277] border-b border-[#EFE4CA]">
            <div className="col-span-5">{isTw ? '功能權益' : '功能权益'}</div>
            <div className="col-span-3 text-center">{isTw ? '免費版' : '免费版'}</div>
            <div className="col-span-4 text-center text-[#B45309]">👑 VIP / 全家桶</div>
          </div>
          <div className="divide-y divide-[#F5ECD8]">
            {comparisonRows.map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.feature}
                  className="grid grid-cols-12 items-center px-3.5 py-2.5 text-xs sm:text-sm gap-2"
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

        {/* Primary CTA (Interactive Demo Pro Unlock / Switch Back) */}
        <div className="space-y-2.5">
          {!profile.isPro ? (
            <button
              type="button"
              onClick={() => {
                onTogglePro(true);
                onClose();
              }}
              className="btn-squishy btn-squishy-amber w-full min-h-[60px] text-base sm:text-lg"
              data-testid="paywall-unlock-pro-btn"
            >
              <Crown className="w-5 h-5" />
              <span>
                {activePlanObj.hasTrial
                  ? isTw
                    ? `開始 7 天免費試用 · ${formatPrice(activePlanObj.finalPrice, currency)}${activePlanObj.period}（Demo 一鍵啟用）`
                    : `开始 7 天免费试用 · ${formatPrice(activePlanObj.finalPrice, currency)}${activePlanObj.period}（Demo 一键启用）`
                  : isTw
                    ? `立即訂閱月費 VIP · ${formatPrice(activePlanObj.finalPrice, currency)}/月（Demo 一鍵啟用）`
                    : `立即订阅月费 VIP · ${formatPrice(activePlanObj.finalPrice, currency)}/月（Demo 一键启用）`}
              </span>
            </button>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl bg-[#ECFDF5] border-2 border-[#2EC4B6] p-4">
              <div className="text-sm font-black text-[#169C8F]">
                🎉 {isTw ? '你目前已是 VIP / Family Pass 會員，全功能已解鎖！' : '你目前已是 VIP / Family Pass 会员，全功能已解锁！'}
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

export default PaywallModal;
