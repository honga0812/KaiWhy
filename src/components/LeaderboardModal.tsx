import React, { useMemo, useState } from 'react';
import {
  Clock,
  Crown,
  Gift,
  Paintbrush,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type { Friend, UserProfile } from '../types/kaiwhy';

export interface LeaderboardModalProps {
  isOpen: boolean;
  profile: UserProfile;
  friends: Friend[];
  weeklyDiscoveriesCount: number;
  onClose: () => void;
  onClaimWeeklyReward: () => void;
  onOpenFriends?: () => void;
}

interface LeaderboardEntry {
  id: string;
  avatar: string;
  nameTw: string;
  nameCn: string;
  cityTw: string;
  cityCn: string;
  age: number;
  discoveries: number;
  isCurrentUser?: boolean;
  isFriend?: boolean;
}

const COMMUNITY_ENTRIES: LeaderboardEntry[] = [
  { id: 'c1', avatar: '🦁', nameTw: '小宇', nameCn: '小宇', cityTw: '台北市', cityCn: '台北市', age: 6, discoveries: 14 },
  { id: 'c2', avatar: '🦊', nameTw: '朵朵', nameCn: '朵朵', cityTw: '台中市', cityCn: '台中市', age: 5, discoveries: 11 },
  { id: 'c3', avatar: '🐼', nameTw: '樂樂', nameCn: '乐乐', cityTw: '新北市', cityCn: '新北市', age: 7, discoveries: 9 },
  { id: 'c4', avatar: '🐰', nameTw: '米菲', nameCn: '米菲', cityTw: '香港', cityCn: '香港', age: 5, discoveries: 7 },
  { id: 'c5', avatar: '🦖', nameTw: '阿寶', nameCn: '阿宝', cityTw: '高雄市', cityCn: '高雄市', age: 8, discoveries: 6 },
  { id: 'c6', avatar: '🐧', nameTw: '糖糖', nameCn: '糖糖', cityTw: '新加坡', cityCn: '新加坡', age: 4, discoveries: 5 },
  { id: 'c7', avatar: '🐨', nameTw: '豆豆', nameCn: '豆豆', cityTw: '上海市', cityCn: '上海市', age: 6, discoveries: 4 },
  { id: 'c8', avatar: '🦄', nameTw: '晴晴', nameCn: '晴晴', cityTw: '台北市', cityCn: '台北市', age: 5, discoveries: 3 },
  { id: 'c9', avatar: '🐯', nameTw: '軒軒', nameCn: '轩轩', cityTw: '北京市', cityCn: '北京市', age: 7, discoveries: 2 },
  { id: 'c10', avatar: '🐶', nameTw: '球球', nameCn: '球球', cityTw: '台南市', cityCn: '台南市', age: 4, discoveries: 1 },
];

function getCycleCountdown(): { days: number; hours: number } {
  const now = new Date();
  // Weekly cycle resets every Sunday 23:59 local time
  const dayOfWeek = now.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const daysLeft = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
  const hoursLeft = Math.max(1, 23 - now.getHours());
  return { days: daysLeft, hours: hoursLeft };
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  isOpen,
  profile,
  friends,
  weeklyDiscoveriesCount,
  onClose,
  onClaimWeeklyReward,
  onOpenFriends,
}) => {
  const [rewardClaimed, setRewardClaimed] = useState(false);
  const [boardScope, setBoardScope] = useState<'global' | 'friends'>('global');
  const isTw = profile.locale === 'zh-TW';
  const magicCards = profile.magicArtCards ?? 0;

  const { rankedList, friendRankedList, myRank, inTop10, neededForTop10 } = useMemo(() => {
    const friendIds = new Set(friends.map((f) => f.id));
    const userAge = profile.ageTier === '3-5' ? 5 : profile.ageTier === '6-8' ? 7 : 10;
    const me: LeaderboardEntry = {
      id: 'me',
      avatar: '🦉',
      nameTw: profile.childName,
      nameCn: profile.childName,
      cityTw: profile.city || '台北市',
      cityCn: profile.city || '台北市',
      age: userAge,
      discoveries: weeklyDiscoveriesCount,
      isCurrentUser: true,
    };

    const communityMarked = COMMUNITY_ENTRIES.map((c) => ({
      ...c,
      isFriend: friendIds.has(c.id),
    }));

    const extraFriends: LeaderboardEntry[] = friends
      .filter((f) => !COMMUNITY_ENTRIES.some((c) => c.id === f.id))
      .map((f) => ({
        id: f.id,
        avatar: f.avatar,
        nameTw: f.name,
        nameCn: f.name,
        cityTw: f.city,
        cityCn: f.city,
        age: f.age,
        discoveries: f.weeklyDiscoveries,
        isFriend: true,
      }));

    const all = [...communityMarked, ...extraFriends, me].sort((a, b) => {
      if (b.discoveries !== a.discoveries) return b.discoveries - a.discoveries;
      return a.isCurrentUser ? -1 : b.isCurrentUser ? 1 : 0;
    });

    const friendsOnly = all.filter((e) => e.isCurrentUser || e.isFriend);

    const rankIdx = all.findIndex((e) => e.isCurrentUser);
    const rank = rankIdx + 1;
    const tenthScore = all[9]?.discoveries ?? 1;
    const needed = rank <= 10 ? 0 : Math.max(1, tenthScore - weeklyDiscoveriesCount + 1);

    return {
      rankedList: all.slice(0, 10),
      friendRankedList: friendsOnly,
      myRank: rank,
      inTop10: rank <= 10 && weeklyDiscoveriesCount > 0,
      neededForTop10: needed,
    };
  }, [profile.childName, profile.city, profile.ageTier, weeklyDiscoveriesCount, friends]);

  if (!isOpen) return null;

  const countdown = getCycleCountdown();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#1E293B]/60 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isTw ? '7 天首位發現家冠軍榜' : '7 天首位发现家冠军榜'}
      onClick={onClose}
      data-testid="leaderboard-modal"
    >
      <div
        className="storybook-card relative w-full max-w-2xl max-h-[94dvh] rounded-t-[32px] rounded-b-none sm:rounded-[28px] overflow-y-auto bg-[#FFFDF7] p-5 sm:p-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-5 my-0 sm:my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FFB703] to-[#FFD166] px-3 py-1 text-xs font-black text-[#1E293B]">
                <Trophy className="w-3.5 h-3.5" />
                <span>{isTw ? '7 天一循環 · 每週重置' : '7 天一循环 · 每周重置'}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF8FF] border border-[#38BDF8]/40 px-2.5 py-1 text-xs font-extrabold text-[#0369A1]">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {isTw
                    ? `距離結算還有 ${countdown.days} 天 ${countdown.hours} 小時`
                    : `距离结算还有 ${countdown.days} 天 ${countdown.hours} 小时`}
                </span>
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#1E293B]">
              {isTw ? '🏆 首位發現家冠軍榜' : '🏆 首位发现家冠军榜'}
            </h2>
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

        {/* Top 10 Prize Banner + Magic Art Card Wallet */}
        <div className="rounded-[24px] border-2 border-[#FFB703]/70 bg-gradient-to-r from-[#FFF7E6] via-[#FFFDF7] to-[#ECFDF5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FFB703]/25 border-2 border-[#FFB703] flex items-center justify-center shrink-0">
              <Gift className="w-6 h-6 text-[#B45309]" />
            </div>
            <div>
              <div className="text-sm sm:text-base font-black text-[#1E293B]">
                {isTw
                  ? '本週前 10 名贈送「🎨 魔法神圖兌換卡 × 3」！'
                  : '本周前 10 名赠送「🎨 魔法神图兑换卡 × 3」！'}
              </div>
              <p className="text-xs sm:text-sm font-bold text-[#526277] mt-0.5">
                {isTw
                  ? '每張神圖卡可在任意問題裡召喚 AI 畫出獨一無二的典藏繪本插畫！'
                  : '每张神图卡可在任意问题里召唤 AI 画出独一无二的典藏绘本插画！'}
              </p>
            </div>
          </div>

          <div className="shrink-0 rounded-2xl bg-white border-2 border-[#2EC4B6]/50 px-3.5 py-2 text-center">
            <div className="text-[11px] font-extrabold text-[#526277]">
              {isTw ? '我的魔法神圖卡' : '我的魔法神图卡'}
            </div>
            <div className="flex items-center justify-center gap-1 text-xl font-black text-[#169C8F]">
              <Paintbrush className="w-4 h-4" />
              <span>{magicCards}</span>
              <span className="text-xs font-extrabold">{isTw ? '張' : '张'}</span>
            </div>
          </div>
        </div>

        {/* Current User Status Card */}
        <div className="rounded-[22px] border-2 border-[#38BDF8]/50 bg-[#EFF8FF] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white border-2 border-[#38BDF8] flex items-center justify-center text-2xl shrink-0">
              🦉
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-black text-[#1E293B]">
                  {profile.childName}（{isTw ? '你' : '你'}）
                </span>
                <span className="rounded-full bg-[#0284C7] px-2.5 py-0.5 text-xs font-black text-white">
                  {weeklyDiscoveriesCount > 0
                    ? isTw
                      ? `目前第 ${myRank} 名`
                      : `目前第 ${myRank} 名`
                    : isTw
                      ? '尚未上榜'
                      : '尚未上榜'}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-bold text-[#0369A1] mt-0.5">
                {inTop10
                  ? isTw
                    ? `太棒了！本週已首位發現 ${weeklyDiscoveriesCount} 個新問題，穩居前 10 名獎勵圈！`
                    : `太棒了！本周已首位发现 ${weeklyDiscoveriesCount} 个新问题，稳居前 10 名奖励圈！`
                  : isTw
                    ? `本週已發現 ${weeklyDiscoveriesCount} 題，再問出 ${neededForTop10} 個全新問題就能衝進前 10 名！`
                    : `本周已发现 ${weeklyDiscoveriesCount} 题，再问出 ${neededForTop10} 个全新问题就能冲进前 10 名！`}
              </p>
            </div>
          </div>

          {inTop10 && (
            <button
              type="button"
              onClick={() => {
                if (!rewardClaimed) {
                  onClaimWeeklyReward();
                  setRewardClaimed(true);
                }
              }}
              disabled={rewardClaimed}
              className="btn-squishy btn-squishy-amber min-h-[46px] px-4 text-sm shrink-0 disabled:opacity-60"
              data-testid="claim-top10-reward-btn"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {rewardClaimed
                  ? isTw
                    ? '已領取 +3 張神圖卡！'
                    : '已领取 +3 张神图卡！'
                  : isTw
                    ? 'Demo 領取 Top 10 獎勵'
                    : 'Demo 领取 Top 10 奖励'}
              </span>
            </button>
          )}
        </div>

        {/* Scope Switch: Global Top 10 vs My Friends Board */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-2xl bg-[#FFF7E6] border-2 border-[#EFE4CA] p-1">
            <button
              type="button"
              onClick={() => setBoardScope('global')}
              className={`min-h-[40px] px-4 rounded-xl text-sm font-black transition-all cursor-pointer ${
                boardScope === 'global'
                  ? 'bg-[#FFB703] text-[#1E293B] shadow-[0_2px_0_#D98A00]'
                  : 'text-[#526277] hover:text-[#1E293B]'
              }`}
            >
              🌍 {isTw ? '全站 Top 10' : '全站 Top 10'}
            </button>
            <button
              type="button"
              onClick={() => setBoardScope('friends')}
              className={`min-h-[40px] px-4 rounded-xl text-sm font-black transition-all cursor-pointer ${
                boardScope === 'friends'
                  ? 'bg-[#FF6B6B] text-white shadow-[0_2px_0_#D94848]'
                  : 'text-[#526277] hover:text-[#1E293B]'
              }`}
              data-testid="leaderboard-friends-tab"
            >
              👫 {isTw ? `我的好友榜 (${friends.length})` : `我的好友榜 (${friends.length})`}
            </button>
          </div>

          {onOpenFriends && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFriends();
              }}
              className="text-xs sm:text-sm font-extrabold text-[#0284C7] hover:underline cursor-pointer"
            >
              {isTw ? '管理好友與出題考朋友 →' : '管理好友与出题考朋友 →'}
            </button>
          )}
        </div>

        {/* Top 10 / Friends Leaderboard List */}
        <div className="space-y-2">
          {(boardScope === 'global' ? rankedList : friendRankedList).map((entry, idx) => {
            const rank = idx + 1;
            const medal =
              rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
            return (
              <div
                key={entry.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-3.5 py-2.5 transition-all ${
                  entry.isCurrentUser
                    ? 'border-[#FFB703] bg-[#FFF7E6] shadow-sm'
                    : entry.isFriend
                      ? 'border-[#FF6B6B]/45 bg-[#FFF5F7]'
                      : 'border-[#F0E6CE] bg-white'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 text-center text-base font-black text-[#1E293B] shrink-0">
                    {medal}
                  </span>
                  <span className="text-2xl shrink-0">{entry.avatar}</span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm sm:text-base font-black text-[#1E293B] truncate">
                        {isTw ? entry.nameTw : entry.nameCn}
                      </span>
                      {entry.isCurrentUser && (
                        <span className="rounded-full bg-[#FFB703] px-2 py-0.5 text-[10px] font-black text-[#1E293B]">
                          YOU
                        </span>
                      )}
                      {entry.isFriend && (
                        <span className="rounded-full bg-[#FFE4EC] border border-[#FF6B6B]/40 px-2 py-0.5 text-[10px] font-black text-[#BE123C]">
                          👫 {isTw ? '好友' : '好友'}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-[#526277]">
                      {isTw
                        ? `${entry.cityTw} · ${entry.age} 歲探險家`
                        : `${entry.cityCn} · ${entry.age} 岁探险家`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7E6] border border-[#FFB703]/50 px-3 py-1 text-xs sm:text-sm font-black text-[#9A5B00]">
                    <Crown className="w-3.5 h-3.5 text-[#D98A00]" />
                    <span>
                      {entry.discoveries} {isTw ? '次發現' : '次发现'}
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Anti-Spam & Child Privacy Footer */}
        <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3 flex items-start gap-2.5 text-xs font-bold text-[#526277]">
          <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
          <span>
            {isTw
              ? 'AI 品質守護與隱私保護：排行榜僅顯示匿名暱稱與城市，且只計算通過 AI 審查的有效全新科普問題（自動過濾重複與無意義灌水）。第 11 名以後只要本週有發現也會獲得鼓勵星星！'
              : 'AI 质量守护与隐私保护：排行榜仅显示匿名昵称与城市，且只计算通过 AI 审查的有效全新科普问题（自动过滤重复与无意义灌水）。第 11 名以后只要本周有发现也会获得鼓励星星！'}
          </span>
        </div>
      </div>
    </div>
  );
};
