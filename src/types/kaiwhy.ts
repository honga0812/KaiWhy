export type Locale = 'zh-TW' | 'zh-CN';

export type AgeTier = '3-5' | '6-8' | '9+';

export type ThemeId = 'animals' | 'space' | 'body' | 'nature' | 'life' | 'wonder';

export type LocalizedText = {
  'zh-TW': string;
  'zh-CN': string;
};

export type TierContent = {
  answerZh: LocalizedText;
  shortVerifyZh: LocalizedText;
  answerEn: string;
  keywordsEn: {
    word: string;
    phonetic: string;
    meaningZh: LocalizedText;
  }[];
};

export type QuestionCard = {
  id: string;
  theme: ThemeId;
  questionZh: LocalizedText;
  questionEn: string;
  aliases: string[];
  tiers: Record<AgeTier, TierContent>;
  followUpIds: string[];
  followUpPrompts: LocalizedText[];
  illustrationKey: string;
  customSvg?: string;
  imageUrl?: string;
  cityCount: number;
  cityName: LocalizedText;
  isFirstDiscoverer?: boolean;
  discovererLabel?: LocalizedText;
  createdAt: number;
};

export type UserCardRecord = {
  questionId: string;
  askedAt: number;
  mastered: boolean;
  reviewCount: number;
  nextReviewAt: number;
};

export type UserProfile = {
  childName: string;
  ageTier: AgeTier;
  locale: Locale;
  city: string;
  isPro: boolean;
  dailyAskedCount: number;
  dailyQuizCount: number;
  lastActiveDate: string;
  stars: number;
  magicArtCards?: number;
  friendCode?: string;
  photoDataUrl?: string;
  avatarEmoji?: string;
};

export interface ChildAccount {
  id: string;
  name: string;
  avatarEmoji: string;
  photoDataUrl?: string;
  ageTier: AgeTier;
  city: string;
  friendCode: string;
  stars: number;
  magicArtCards: number;
  lastMagicResetDate?: string;
  magicGrantedTier?: 'free' | 'pro';
  dailyAskedCount: number;
  dailyQuizCount: number;
  lastActiveDate: string;
  records: UserCardRecord[];
}

export interface CommunityMilestone {
  target: number;
  badgeEmoji: string;
  title: LocalizedText;
  reward: LocalizedText;
}

export interface Friend {
  id: string;
  friendCode: string;
  avatar: string;
  name: string;
  city: string;
  age: number;
  friendshipPoints: number;
  weeklyDiscoveries: number;
  sharedQuizCount: number;
}

export interface FriendChallenge {
  id: string;
  fromFriendId: string;
  toFriendId: string;
  direction: 'incoming' | 'outgoing';
  questionId: string;
  questionText: LocalizedText;
  status: 'pending' | 'viewed';
  createdAt: number;
};
