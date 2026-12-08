import React, { useState } from 'react';
import {
  Check,
  Copy,
  Heart,
  MailOpen,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { t } from '../data/i18n';
import type {
  Friend,
  FriendChallenge,
  QuestionCard,
  UserProfile,
} from '../types/kaiwhy';

export interface FriendsModalProps {
  isOpen: boolean;
  profile: UserProfile;
  friends: Friend[];
  challenges: FriendChallenge[];
  onClose: () => void;
  onAddFriend: (code: string) => { ok: boolean; friend?: Friend; error?: string };
  onOpenChallengeCard: (challenge: FriendChallenge) => void;
  onQuickQuizFriend: (friend: Friend) => void;
  getCardById: (id: string) => QuestionCard | undefined;
}

function getFriendshipTier(points: number, isTw: boolean) {
  if (points >= 150) {
    return { emoji: '🌳', label: isTw ? '超級博士拍檔' : '超级博士拍档', next: 200 };
  }
  if (points >= 80) {
    return { emoji: '🌸', label: isTw ? '知識好麻吉' : '知识好麻吉', next: 150 };
  }
  if (points >= 30) {
    return { emoji: '🌿', label: isTw ? '探索小搭檔' : '探索小搭档', next: 80 };
  }
  return { emoji: '🌱', label: isTw ? '好奇新朋友' : '好奇新朋友', next: 30 };
}

export const FriendsModal: React.FC<FriendsModalProps> = ({
  isOpen,
  profile,
  friends,
  challenges,
  onClose,
  onAddFriend,
  onOpenChallengeCard,
  onQuickQuizFriend,
}) => {
  const [codeInput, setCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const isTw = profile.locale === 'zh-TW';

  if (!isOpen) return null;

  const myCode = profile.friendCode ?? 'KAI-7842';
  const incomingPending = challenges.filter(
    (c) => c.direction === 'incoming' && c.status === 'pending',
  );

  const handleCopyCode = () => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(myCode);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onAddFriend(codeInput);
    if (res.ok && res.friend) {
      setCodeInput('');
      setFeedbackMsg(
        isTw
          ? `🎉 已成功加入好朋友「${res.friend.avatar} ${res.friend.name}」！快出題考考他吧！`
          : `🎉 已成功加入好朋友「${res.friend.avatar} ${res.friend.name}」！快出题考考他吧！`,
      );
    } else if (res.error === 'exists') {
      setFeedbackMsg(isTw ? '你們已經是好朋友囉！' : '你们已经是好朋友啦！');
    } else if (res.error === 'self') {
      setFeedbackMsg(isTw ? '這是你自己的好友碼喔！' : '这是你自己的好友码哦！');
    } else {
      setFeedbackMsg(
        isTw
          ? '請輸入 4 位以上的好友碼（例如 KAI-2026）'
          : '请输入 4 位以上的好友码（例如 KAI-2026）',
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#1E293B]/60 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isTw ? '我的好奇心好朋友' : '我的好奇心好朋友'}
      onClick={onClose}
      data-testid="friends-modal"
    >
      <div
        className="storybook-card relative w-full max-w-2xl max-h-[94dvh] rounded-t-[32px] rounded-b-none sm:rounded-[28px] overflow-y-auto bg-[#FFFDF7] p-5 sm:p-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-5 my-0 sm:my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EC] border border-[#FF6B6B]/40 px-3 py-1 text-xs font-black text-[#BE123C]">
              <Users className="w-3.5 h-3.5" />
              <span>{isTw ? '安全兒童社圈 · 考考好朋友' : '安全儿童社圈 · 考考好朋友'}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#1E293B]">
              {isTw ? '👫 我的好奇心好朋友' : '👫 我的好奇心好朋友'}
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

        {/* My Friend Code + Add Friend by Code */}
        <div className="rounded-[22px] border-2 border-[#EFE4CA] bg-[#FFF7E6]/80 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold text-[#526277]">
                {isTw ? '我的專屬好友碼（分享給同學互加）' : '我的专属好友码（分享给同学互加）'}
              </div>
              <div className="text-xl font-black tracking-wider text-[#0284C7]">
                {myCode}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="btn-squishy btn-squishy-paper min-h-[44px] px-4 text-sm"
            >
              {copied ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? (isTw ? '已複製！' : '已复制！') : isTw ? '複製好友碼' : '复制好友码'}</span>
            </button>
          </div>

          <form onSubmit={handleAddSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder={isTw ? '輸入好友碼加入（例如 KAI-2026）' : '输入好友码加入（例如 KAI-2026）'}
              className="flex-1 min-h-[48px] px-4 rounded-2xl bg-white border-2 border-[#E8DFC8] focus:border-[#38BDF8] focus:outline-none text-sm sm:text-base font-bold text-[#1E293B]"
              data-testid="add-friend-code-input"
            />
            <button
              type="submit"
              className="btn-squishy btn-squishy-sky min-h-[48px] px-4 text-sm shrink-0"
              data-testid="add-friend-submit-btn"
            >
              <UserPlus className="w-4 h-4" />
              <span>{isTw ? '加入好友' : '加入好友'}</span>
            </button>
          </form>

          {feedbackMsg && (
            <p className="text-xs sm:text-sm font-extrabold text-[#169C8F]">{feedbackMsg}</p>
          )}
        </div>

        {/* Incoming Friend Challenges ("考考你！") */}
        {incomingPending.length > 0 && (
          <div className="rounded-[22px] border-2 border-[#FFB703] bg-gradient-to-r from-[#FFF7E6] to-[#FFFDF7] p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-black text-[#B45309]">
              <MailOpen className="w-4 h-4" />
              <span>
                {isTw
                  ? `收到 ${incomingPending.length} 封「考考你！」好友挑戰信封`
                  : `收到 ${incomingPending.length} 封「考考你！」好友挑战信封`}
              </span>
            </div>
            {incomingPending.map((ch) => {
              const sender = friends.find((f) => f.id === ch.fromFriendId);
              return (
                <div
                  key={ch.id}
                  className="rounded-2xl bg-white border border-[#EFE4CA] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-extrabold text-[#526277]">
                      {sender ? `${sender.avatar} ${sender.name}` : '🦉 好朋友'}{' '}
                      {isTw ? '考考你（看解答雙方 +10 ❤️ 友情深度）：' : '考考你（看解答双方 +10 ❤️ 友情深度）：'}
                    </div>
                    <div className="text-base font-black text-[#1E293B] mt-0.5">
                      「{t(ch.questionText, profile.locale)}」
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenChallengeCard(ch)}
                    className="btn-squishy btn-squishy-amber min-h-[46px] px-4 text-sm shrink-0"
                    data-testid={`open-challenge-${ch.id}`}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{isTw ? '看解答 +10 ❤️' : '看解答 +10 ❤️'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Friends List with Friendship Depth Progress */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-black text-[#526277]">
            {isTw ? `我的好朋友清單（${friends.length} 位）` : `我的好朋友清单（${friends.length} 位）`}
          </h3>
          {friends.map((friend) => {
            const tier = getFriendshipTier(friend.friendshipPoints, isTw);
            const pct = Math.min(100, Math.round((friend.friendshipPoints / tier.next) * 100));
            return (
              <div
                key={friend.id}
                className="rounded-2xl border-2 border-[#F0E6CE] bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-[#FFF7E6] border border-[#EFE4CA] flex items-center justify-center text-2xl shrink-0">
                    {friend.avatar}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-base font-black text-[#1E293B]">
                        {friend.name}
                      </span>
                      <span className="text-xs font-bold text-[#526277]">
                        · {friend.city} {friend.age}
                        {isTw ? '歲' : '岁'}
                      </span>
                      <span className="rounded-full bg-[#FFE4EC] px-2 py-0.5 text-[11px] font-black text-[#BE123C]">
                        {tier.emoji} {tier.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 max-w-[160px] rounded-full bg-[#FFE4EC] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#FF6B6B] to-[#FFB703]"
                          style={{ width: `${Math.max(12, pct)}%` }}
                        />
                      </div>
                      <span className="inline-flex items-center gap-0.5 text-xs font-black text-[#D94848]">
                        <Heart className="w-3.5 h-3.5 fill-[#FF6B6B] text-[#FF6B6B]" />
                        {friend.friendshipPoints}
                      </span>
                      <span className="text-[11px] font-bold text-[#8A99AD]">
                        · {isTw ? `共學 ${friend.sharedQuizCount} 題` : `共学 ${friend.sharedQuizCount} 题`}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onQuickQuizFriend(friend)}
                  className="btn-squishy btn-squishy-mint min-h-[44px] px-3.5 text-xs sm:text-sm shrink-0"
                  data-testid={`quiz-friend-${friend.id}`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isTw ? '考他一題 +10 ❤️' : '考他一题 +10 ❤️'}</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Child-Safe Social Notice */}
        <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3 flex items-start gap-2.5 text-xs font-bold text-[#526277]">
          <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
          <span>
            {isTw
              ? '兒童安全社圈設計：不開放陌生人搜尋與自由私訊，僅透過專屬好友碼互加，並以「出題考考你＋觀看解答」正向加深友情。'
              : '儿童安全社圈设计：不开放陌生人搜索与自由私信，仅通过专属好友码互加，并以「出题考考你＋观看解答」正向加深友情。'}
          </span>
        </div>
      </div>
    </div>
  );
};
