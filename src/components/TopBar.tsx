import React from 'react';
import { BookOpen, ChevronDown, Compass, Crown, Lock, Moon, Sparkles, Star, Trophy, Users } from 'lucide-react';
import type { AgeTier, Locale, UserProfile } from '../types/kaiwhy';
import { APP_VERSION } from '../version';
import { KaiWhyWordmark } from './KaiWhyWordmark';

export type ActiveTab = 'home' | 'museum';

export interface TopBarProps {
  profile: UserProfile;
  activeTab: ActiveTab;
  collectedCount: number;
  pendingChallengesCount?: number;
  onChangeTab: (tab: ActiveTab) => void;
  onToggleLocale: () => void;
  onOpenFriends: () => void;
  onOpenLeaderboard: () => void;
  onOpenPaywall: () => void;
  onOpenParentGate: () => void;
  onOpenBedtimeRadio: () => void;
  onOpenProfilePicker: () => void;
  onReplaySplash?: () => void;
}

const AGE_TIER_LABELS: Record<AgeTier, Record<Locale, string>> = {
  '3-5': { 'zh-TW': '3–5 歲 · 萌芽', 'zh-CN': '3–5 岁 · 萌芽' },
  '6-8': { 'zh-TW': '6–8 歲 · 探索', 'zh-CN': '6–8 岁 · 探索' },
  '9+': { 'zh-TW': '9 歲+ · 求知', 'zh-CN': '9 岁+ · 求知' },
};

export const TopBar: React.FC<TopBarProps> = ({
  profile,
  activeTab,
  collectedCount,
  pendingChallengesCount = 0,
  onChangeTab,
  onToggleLocale,
  onOpenFriends,
  onOpenLeaderboard,
  onOpenPaywall,
  onOpenParentGate,
  onOpenBedtimeRadio,
  onOpenProfilePicker,
  onReplaySplash,
}) => {
  const isTW = profile.locale === 'zh-TW';

  return (
    <header className="sticky top-0 z-30 bg-[#FFFDF7]/95 backdrop-blur-md border-b-2 border-[#F0E6CE]">
      <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Brand + Child Greeting */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (activeTab === 'home' && onReplaySplash) {
                onReplaySplash();
              } else {
                onChangeTab('home');
              }
            }}
            className="flex items-center gap-2.5 group focus:outline-none cursor-pointer"
            aria-label="KaiWhy Home"
            title={isTW ? '點一下回到首頁或重播魔法開場' : '点一下回到首页或重播魔法开场'}
          >
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center group-active:scale-95 transition-transform shrink-0">
              <img
                src="./logo.png"
                alt="KaiWhy"
                className="w-14 h-14 sm:w-16 sm:h-16 object-contain drop-shadow-[0_4px_8px_rgba(30,41,59,0.16)]"
              />
            </div>
            <div className="text-left">
              <div className="flex items-center gap-1.5">
                <KaiWhyWordmark size="sm" />
                <span
                  data-testid="app-version-badge"
                  className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide bg-[#FFF7E6] text-[#9A5B00] border border-[#F0E6CE]"
                >
                  {APP_VERSION}
                </span>
                {profile.isPro && (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-extrabold bg-[#FFB703]/25 text-[#B45309] border border-[#FFB703]/60">
                    <Sparkles className="w-3 h-3" />
                    PRO
                  </span>
                )}
              </div>
              <p className="text-sm font-bold text-[#526277] leading-tight">
                {isTW ? `嗨，${profile.childName}！今天想問什麼？` : `嗨，${profile.childName}！今天想问什么？`}
              </p>
            </div>
          </button>
        </div>

        {/* Center Navigation Pills */}
        <nav
          aria-label={isTW ? '主要導覽' : '主要导航'}
          className="flex items-center gap-2 bg-[#FFF7E6] p-1.5 rounded-2xl border-2 border-[#F0E6CE]"
        >
          <button
            type="button"
            onClick={() => onChangeTab('home')}
            className={`min-h-[44px] px-4 py-2 rounded-xl font-extrabold text-base flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'home'
                ? 'bg-[#38BDF8] text-white shadow-[0_3px_0_#0284C7]'
                : 'text-[#526277] hover:bg-[#FFFDF7]'
            }`}
          >
            <Compass className="w-5 h-5" />
            <span>{isTW ? '好奇探索' : '好奇探索'}</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('museum')}
            className={`min-h-[44px] px-4 py-2 rounded-xl font-extrabold text-base flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'museum'
                ? 'bg-[#2EC4B6] text-white shadow-[0_3px_0_#169C8F]'
                : 'text-[#526277] hover:bg-[#FFFDF7]'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span>{isTW ? '我的圖鑑' : '我的图鉴'}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-black ${
                activeTab === 'museum'
                  ? 'bg-white/25 text-white'
                  : 'bg-[#2EC4B6]/15 text-[#169C8F]'
              }`}
            >
              {collectedCount}
            </span>
          </button>
        </nav>

        {/* Right Utility Cluster: Child Switcher, Stars, Age Pill, Bedtime Radio, Locale, Quiet Parent Gate */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Active Child Avatar Chip (Switch among up to 5 kids) */}
          <button
            type="button"
            onClick={onOpenProfilePicker}
            data-testid="topbar-child-picker-btn"
            title={isTW ? '切換或新增小朋友檔案' : '切换或新增小朋友档案'}
            className="min-h-[42px] pl-1.5 pr-3 py-1 rounded-2xl bg-[#FFFDF7] border-2 border-[#38BDF8]/60 hover:bg-[#EFF8FF] flex items-center gap-2 font-extrabold text-sm text-[#1E293B] shadow-[0_2px_0_#BAE6FD] active:translate-y-0.5 transition-all cursor-pointer"
          >
            {profile.photoDataUrl ? (
              <img
                src={profile.photoDataUrl}
                alt={profile.childName}
                className="w-7 h-7 rounded-full object-cover border border-[#38BDF8]/60"
              />
            ) : (
              <span className="w-7 h-7 rounded-full bg-[#EFF8FF] border border-[#38BDF8]/40 flex items-center justify-center text-base leading-none">
                {profile.avatarEmoji || '🦊'}
              </span>
            )}
            <span className="max-w-[72px] truncate">{profile.childName}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#0284C7]" />
          </button>

          {/* Star Counter */}
          <div
            className="min-h-[42px] px-3 py-1.5 rounded-2xl bg-[#FFF7E6] border-2 border-[#FFB703]/60 flex items-center gap-1.5 font-black text-[#B45309]"
            title={isTW ? '好奇心星星' : '好奇心星星'}
          >
            <Star className="w-5 h-5 fill-[#FFB703] text-[#D98A00]" />
            <span className="text-base">{profile.stars}</span>
          </div>

          {/* Age-Tier Pill */}
          <span className="hidden sm:inline-flex min-h-[42px] items-center px-3 py-1.5 rounded-2xl bg-[#EFF8FF] border-2 border-[#38BDF8]/40 text-sm font-extrabold text-[#0369A1]">
            {AGE_TIER_LABELS[profile.ageTier][profile.locale]}
          </span>

          {/* Bedtime Radio quick icon */}
          <button
            type="button"
            onClick={onOpenBedtimeRadio}
            className="min-h-[42px] min-w-[42px] px-3 py-1.5 rounded-2xl bg-[#EEF2FF] border-2 border-[#C7D2FE] text-[#4338CA] font-extrabold text-sm flex items-center gap-1.5 hover:bg-[#E0E7FF] transition-colors cursor-pointer"
            title={isTW ? '睡前晚安電台' : '睡前晚安电台'}
            aria-label={isTW ? '睡前晚安電台' : '睡前晚安电台'}
          >
            <Moon className="w-4 h-4 fill-[#818CF8]" />
            <span className="hidden md:inline">{isTW ? '晚安電台' : '晚安电台'}</span>
          </button>

          {/* 繁 / 简 Toggle */}
          <button
            type="button"
            onClick={onToggleLocale}
            className="min-h-[42px] px-3 py-1.5 rounded-2xl bg-[#FFFDF7] border-2 border-[#E8DFC8] text-[#1E293B] font-extrabold text-sm hover:bg-[#FFF7E6] transition-colors cursor-pointer"
            title={isTW ? '切換簡體中文' : '切换繁体中文'}
          >
            {isTW ? '繁 / 简' : '简 / 繁'}
          </button>

          {/* Friends & Quiz-a-Friend Button */}
          <button
            type="button"
            onClick={onOpenFriends}
            className="relative min-h-[42px] px-3 py-1.5 rounded-2xl bg-[#FFF0F4] border-2 border-[#FF6B6B]/45 text-[#BE123C] font-black text-xs sm:text-sm flex items-center gap-1.5 hover:bg-[#FFE4EC] transition-colors cursor-pointer"
            title={isTW ? '我的好朋友與考考朋友' : '我的好朋友与考考朋友'}
            data-testid="topbar-friends-btn"
          >
            <Users className="w-4 h-4 text-[#FF6B6B]" />
            <span>{isTW ? '好友' : '好友'}</span>
            {pendingChallengesCount > 0 && (
              <span className="ml-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF6B6B] text-white text-[10px] font-black">
                {pendingChallengesCount}
              </span>
            )}
          </button>

          {/* 7-Day First Discoverers Leaderboard */}
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="min-h-[42px] px-3 py-1.5 rounded-2xl bg-[#FFF7E6] border-2 border-[#FFB703]/70 text-[#9A5B00] font-black text-xs sm:text-sm flex items-center gap-1.5 hover:bg-[#FFEFCC] transition-colors cursor-pointer"
            title={isTW ? '7 天首位發現家冠軍榜' : '7 天首位发现家冠军榜'}
            data-testid="topbar-leaderboard-btn"
          >
            <Trophy className="w-4 h-4 text-[#D98A00]" />
            <span>{isTW ? '冠軍榜' : '冠军榜'}</span>
          </button>

          {/* Visible Upgrade Pro / Pro Member Pill */}
          <button
            type="button"
            onClick={onOpenPaywall}
            className={`min-h-[42px] px-3 py-1.5 rounded-2xl border-2 font-black text-xs sm:text-sm flex items-center gap-1.5 transition-all cursor-pointer ${
              profile.isPro
                ? 'bg-[#FFF7E6] border-[#FFB703] text-[#B45309]'
                : 'bg-gradient-to-r from-[#FFB703] to-[#FFD166] border-[#D98A00] text-[#1E293B] shadow-[0_3px_0_#D98A00] active:translate-y-0.5'
            }`}
            data-testid="topbar-pro-btn"
          >
            <Crown className="w-4 h-4" />
            <span>
              {profile.isPro
                ? isTW
                  ? 'Pro 會員'
                  : 'Pro 会员'
                : isTW
                  ? '升級 Pro'
                  : '升级 Pro'}
            </span>
          </button>

          {/* Quiet Parent Gate Button */}
          <button
            type="button"
            onClick={onOpenParentGate}
            className="min-h-[42px] px-3 py-1.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B] hover:border-[#CBD5E1] font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            data-testid="parent-gate-btn"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{isTW ? '家長專區' : '家长专区'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
