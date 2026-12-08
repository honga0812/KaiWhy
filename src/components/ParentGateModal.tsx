import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Crown,
  Lock,
  MapPin,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type { AgeTier, Locale, UserProfile } from '../types/kaiwhy';
import { APP_VERSION } from '../version';

export interface ParentGateModalProps {
  isOpen: boolean;
  profile: UserProfile;
  onClose: () => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onResetQuota: () => void;
  onResetDemo: () => void;
  onOpenReport: () => void;
}

const CITY_OPTIONS: { id: string; 'zh-TW': string; 'zh-CN': string }[] = [
  { id: '台北市', 'zh-TW': '台北市', 'zh-CN': '台北市' },
  { id: '新北市', 'zh-TW': '新北市', 'zh-CN': '新北市' },
  { id: '台中市', 'zh-TW': '台中市', 'zh-CN': '台中市' },
  { id: '高雄市', 'zh-TW': '高雄市', 'zh-CN': '高雄市' },
  { id: '上海市', 'zh-TW': '上海市', 'zh-CN': '上海市' },
  { id: '北京市', 'zh-TW': '北京市', 'zh-CN': '北京市' },
  { id: '深圳市', 'zh-TW': '深圳市', 'zh-CN': '深圳市' },
  { id: '香港', 'zh-TW': '香港', 'zh-CN': '香港' },
  { id: '新加坡', 'zh-TW': '新加坡', 'zh-CN': '新加坡' },
];

const AGE_TIERS: { id: AgeTier; titleTW: string; titleCN: string; descTW: string; descCN: string }[] = [
  {
    id: '3-5',
    titleTW: '3–5 歲 · 萌芽期',
    titleCN: '3–5 岁 · 萌芽期',
    descTW: '擬人比喻、溫柔短答 + 1 個核心英文詞',
    descCN: '拟人比喻、温柔短答 + 1 个核心英文词',
  },
  {
    id: '6-8',
    titleTW: '6–8 歲 · 探索期',
    titleCN: '6–8 岁 · 探索期',
    descTW: '因果邏輯、生活例子 + 雙語短句',
    descCN: '因果逻辑、生活例子 + 双语短句',
  },
  {
    id: '9+',
    titleTW: '9 歲+ · 求知期',
    titleCN: '9 岁+ · 求知期',
    descTW: '科學概念、深度延伸 + 完整雙語對照',
    descCN: '科学概念、深度延伸 + 完整双语对照',
  },
];

function createMathChallenge() {
  const a = Math.floor(Math.random() * 5) + 5; // 5..9
  const b = Math.floor(Math.random() * 5) + 4; // 4..8
  const answer = a + b;
  const distractorSet = new Set<number>([answer]);
  while (distractorSet.size < 4) {
    const delta = Math.floor(Math.random() * 7) - 3;
    const candidate = answer + (delta === 0 ? 2 : delta);
    if (candidate > 0) distractorSet.add(candidate);
  }
  const options = Array.from(distractorSet).sort((x, y) => x - y);
  return { a, b, answer, options };
}

export const ParentGateModal: React.FC<ParentGateModalProps> = ({
  isOpen,
  profile,
  onClose,
  onUpdateProfile,
  onResetQuota,
  onResetDemo,
  onOpenReport,
}) => {
  const isTW = profile.locale === 'zh-TW';
  const [unlocked, setUnlocked] = useState(false);
  const [challenge, setChallenge] = useState(() => createMathChallenge());
  const [wrongHint, setWrongHint] = useState(false);
  const [childNameInput, setChildNameInput] = useState(profile.childName);
  const [quotaResetToast, setQuotaResetToast] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setUnlocked(false);
      setChallenge(createMathChallenge());
      setWrongHint(false);
      setChildNameInput(profile.childName);
      setQuotaResetToast(false);
    }
  }, [isOpen, profile.childName]);

  const remainingFreeAsks = useMemo(
    () => Math.max(0, 5 - profile.dailyAskedCount),
    [profile.dailyAskedCount]
  );

  if (!isOpen) return null;

  const handleSelectAnswer = (val: number) => {
    if (val === challenge.answer) {
      setWrongHint(false);
      setUnlocked(true);
    } else {
      setWrongHint(true);
    }
  };

  const handleSaveName = () => {
    const trimmed = childNameInput.trim();
    if (trimmed) {
      onUpdateProfile({ childName: trimmed });
    }
  };

  const handleResetQuotaClick = () => {
    onResetQuota();
    setQuotaResetToast(true);
    setTimeout(() => setQuotaResetToast(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/50 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isTW ? '家長專區' : '家长专区'}
    >
      <div className="w-full max-w-lg storybook-card bg-[#FFFDF7] p-6 sm:p-7 relative animate-kai-pop my-auto">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-11 h-11 rounded-2xl bg-[#FFF7E6] border-2 border-[#F0E6CE] flex items-center justify-center text-[#526277] hover:text-[#1E293B] cursor-pointer"
          aria-label={isTW ? '關閉' : '关闭'}
        >
          <X className="w-5 h-5" />
        </button>

        {!unlocked ? (
          /* Phase 1: Parental Math Gate */
          <div className="text-center py-2">
            <div className="w-16 h-16 mx-auto mb-4 rounded-3xl bg-[#EFF8FF] border-2 border-[#38BDF8]/50 flex items-center justify-center text-[#0284C7]">
              <Lock className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-black text-[#1E293B] mb-1">
              {isTW ? '家長專區驗證' : '家长专区验证'}
            </h2>
            <p className="text-sm font-semibold text-[#526277] mb-6">
              {isTW
                ? '請爸爸媽媽完成簡單算數，保護小朋友安心探索'
                : '请爸爸妈妈完成简单算数，保护小朋友安心探索'}
            </p>

            <div className="bg-[#FFF7E6] border-2 border-[#F0E6CE] rounded-3xl py-5 px-4 mb-5">
              <div className="text-4xl font-black text-[#1E293B] tracking-wider" data-testid="math-question">
                {challenge.a} + {challenge.b} = ?
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              {challenge.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleSelectAnswer(opt)}
                  data-testid={`math-option-${opt}`}
                  className="btn-squishy btn-squishy-paper min-h-[60px] text-2xl font-black"
                >
                  {opt}
                </button>
              ))}
            </div>

            {wrongHint && (
              <p className="text-sm font-bold text-[#D98A00] mt-2">
                {isTW ? '差一點點喔！再算一次看看～' : '差一点点哦！再算一次看看～'}
              </p>
            )}
          </div>
        ) : (
          /* Phase 2: Unlocked Parent Controls */
          <div className="space-y-5 max-h-[82vh] overflow-y-auto pr-1">
            <div className="flex items-center gap-3 pr-10">
              <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5] border-2 border-[#2EC4B6]/50 flex items-center justify-center text-[#169C8F]">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-black text-[#1E293B]">
                  {isTW ? '家長管理中心' : '家长管理中心'}
                </h2>
                <p className="text-xs font-bold text-[#526277]">
                  {isTW ? '零廣告 · 無精確 GPS · 兒童隱私合規' : '零广告 · 无精确 GPS · 儿童隐私合规'}
                </p>
              </div>
            </div>

            {/* Prominent Weekly Report Entry */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenReport();
              }}
              data-testid="open-weekly-report-btn"
              className="w-full btn-squishy btn-squishy-sky min-h-[60px] px-5 py-3 text-lg justify-between"
            >
              <span className="flex items-center gap-2.5">
                <BarChart3 className="w-6 h-6" />
                <span>{isTW ? '查看《每週好奇心成長週報》' : '查看《每周好奇心成长周报》'}</span>
              </span>
              <Sparkles className="w-5 h-5" />
            </button>

            {/* Child Name */}
            <div className="bg-[#FFF7E6]/70 border-2 border-[#F0E6CE] rounded-2xl p-4">
              <label className="flex items-center gap-1.5 text-sm font-extrabold text-[#1E293B] mb-2">
                <User className="w-4 h-4 text-[#FB8500]" />
                <span>{isTW ? '寶貝暱稱' : '宝贝昵称'}</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={childNameInput}
                  onChange={(e) => setChildNameInput(e.target.value)}
                  onBlur={handleSaveName}
                  maxLength={12}
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white border-2 border-[#E8DFC8] font-bold text-[#1E293B] focus:outline-none focus:border-[#38BDF8]"
                />
                <button
                  type="button"
                  onClick={handleSaveName}
                  className="px-4 rounded-xl bg-[#FFB703] text-[#1E293B] font-extrabold text-sm hover:brightness-105 cursor-pointer"
                >
                  {isTW ? '儲存' : '保存'}
                </button>
              </div>
            </div>

            {/* Age Tier Selector */}
            <div>
              <p className="text-sm font-extrabold text-[#1E293B] mb-2">
                {isTW ? '分齡內容引擎（同一問題，三套講法）' : '分龄内容引擎（同一问题，三套讲法）'}
              </p>
              <div className="grid grid-cols-1 gap-2">
                {AGE_TIERS.map((tier) => {
                  const selected = profile.ageTier === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => onUpdateProfile({ ageTier: tier.id })}
                      className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        selected
                          ? 'bg-[#EFF8FF] border-[#38BDF8] shadow-[0_3px_0_#38BDF8]'
                          : 'bg-white border-[#E8DFC8] hover:bg-[#FFF7E6]'
                      }`}
                    >
                      <div>
                        <div className="font-extrabold text-[#1E293B] text-base">
                          {isTW ? tier.titleTW : tier.titleCN}
                        </div>
                        <div className="text-xs font-semibold text-[#526277]">
                          {isTW ? tier.descTW : tier.descCN}
                        </div>
                      </div>
                      {selected && (
                        <span className="w-7 h-7 rounded-full bg-[#38BDF8] text-white flex items-center justify-center shrink-0">
                          <Check className="w-4 h-4" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* City Selector (Privacy-safe coarse region) */}
            <div>
              <label className="flex items-center gap-1.5 text-sm font-extrabold text-[#1E293B] mb-2">
                <MapPin className="w-4 h-4 text-[#FF6B6B]" />
                <span>
                  {isTW
                    ? '同城好奇心雷達城市（僅模糊區域，無 GPS）'
                    : '同城好奇心雷达城市（仅模糊区域，无 GPS）'}
                </span>
              </label>
              <select
                value={profile.city}
                onChange={(e) => onUpdateProfile({ city: e.target.value })}
                className="w-full min-h-[48px] px-3.5 rounded-2xl bg-white border-2 border-[#E8DFC8] font-bold text-[#1E293B] focus:outline-none focus:border-[#38BDF8]"
              >
                {CITY_OPTIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c[profile.locale]}
                  </option>
                ))}
              </select>
            </div>

            {/* Language Preference */}
            <div className="flex items-center justify-between bg-white border-2 border-[#E8DFC8] rounded-2xl p-3.5">
              <span className="text-sm font-extrabold text-[#1E293B]">
                {isTW ? '介面與語音文字' : '界面与语音文字'}
              </span>
              <div className="flex gap-2">
                {(['zh-TW', 'zh-CN'] as Locale[]).map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => onUpdateProfile({ locale: loc })}
                    className={`px-3.5 py-2 rounded-xl text-sm font-extrabold cursor-pointer ${
                      profile.locale === loc
                        ? 'bg-[#FFB703] text-[#1E293B]'
                        : 'bg-[#FFF7E6] text-[#526277]'
                    }`}
                  >
                    {loc === 'zh-TW' ? '繁體中文' : '简体中文'}
                  </button>
                ))}
              </div>
            </div>

            {/* Free vs Pro Demo Toggle */}
            <div className="bg-gradient-to-br from-[#FFF7E6] to-[#FEF3C7] border-2 border-[#FFB703] rounded-2xl p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Crown className="w-6 h-6 text-[#D98A00]" />
                  <div>
                    <div className="font-black text-[#1E293B] text-base">
                      {profile.isPro
                        ? isTW
                          ? 'KaiWhy Pro（暢問模式已開啟）'
                          : 'KaiWhy Pro（畅问模式已开启）'
                        : isTW
                        ? '免費體驗版（每日 5 問 / 圖鑑 30 張）'
                        : '免费体验版（每日 5 问 / 图鉴 30 张）'}
                    </div>
                    <div className="text-xs font-bold text-[#92400E]">
                      {profile.isPro
                        ? isTW
                          ? '無限提問 · 純英文老師版 · 完整成長週報'
                          : '无限提问 · 纯英文老师版 · 完整成长周报'
                        : isTW
                        ? `今日剩餘免費提問：${remainingFreeAsks} / 5 次`
                        : `今日剩余免费提问：${remainingFreeAsks} / 5 次`}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="pro-toggle-btn"
                  onClick={() => onUpdateProfile({ isPro: !profile.isPro })}
                  className={`px-4 py-2.5 rounded-xl font-black text-sm cursor-pointer transition-colors shrink-0 ${
                    profile.isPro
                      ? 'bg-white text-[#92400E] border-2 border-[#FFB703]'
                      : 'bg-[#FFB703] text-[#1E293B] shadow-[0_3px_0_#D98A00]'
                  }`}
                >
                  {profile.isPro
                    ? isTW
                      ? '切回免費版'
                      : '切回免费版'
                    : isTW
                    ? '體驗 Pro'
                    : '体验 Pro'}
                </button>
              </div>
            </div>

            {/* Utility Actions: Reset Daily Quota & Reset Demo */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleResetQuotaClick}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#ECFDF5] border border-[#2EC4B6]/50 text-[#0F766E] font-extrabold text-xs sm:text-sm cursor-pointer hover:bg-[#D1FAE5]"
              >
                <RefreshCw className="w-4 h-4" />
                <span>
                  {quotaResetToast
                    ? isTW
                      ? '已重置今日次數！'
                      : '已重置今日次数！'
                    : isTW
                    ? '重置今日提問額度'
                    : '重置今日提问额度'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  onClose();
                }}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] font-extrabold text-xs sm:text-sm cursor-pointer hover:bg-[#FEE2E2]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isTW ? '重置示範資料' : '重置示范资料'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Build Version Footer */}
        <div
          data-testid="parent-gate-version"
          className="mt-5 pt-3 border-t border-[#F0E6CE] flex items-center justify-between text-[11px] font-bold text-[#94A3B8]"
        >
          <span>KaiWhy · {isTW ? '好奇心博物館' : '好奇心博物馆'}</span>
          <span className="font-mono text-[#64748B]">{APP_VERSION}</span>
        </div>
      </div>
    </div>
  );
};
