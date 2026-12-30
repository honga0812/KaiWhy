import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SEED_QUESTIONS } from '../data/seedQuestions';
import {
  deleteCommunityCard,
  fetchCommunityCards,
  fetchRealAiAnswer,
  generateRealStorybookImage,
  publishCommunityCard,
} from '../services/aiBackendClient';
import {
  generateIllustrationAsync,
  matchOrCreateQuestion,
  type AskResult,
} from '../services/semanticEngine';
import type {
  AgeTier,
  ChildAccount,
  CommunityMilestone,
  Friend,
  FriendChallenge,
  Locale,
  LocalizedText,
  QuestionCard,
  ThemeId,
  UserCardRecord,
  UserProfile,
} from '../types/kaiwhy';

export const FREE_DAILY_ASK_LIMIT = 5;
export const FREE_DAILY_MAGIC_CARDS = 2;
export const PRO_DAILY_MAGIC_CARDS = 20;
export const FREE_MUSEUM_LIMIT = 30;
export const FREE_MAX_CHILDREN = 1;
export const VIP_MAX_CHILDREN = 5;

export const COMMUNITY_MILESTONES: CommunityMilestone[] = [
  {
    target: 1000,
    badgeEmoji: '🎨',
    title: { 'zh-TW': '1,000 題里程碑', 'zh-CN': '1,000 题里程碑' },
    reward: {
      'zh-TW': '全員送 2 張魔法神圖卡',
      'zh-CN': '全员送 2 张魔法神图卡',
    },
  },
  {
    target: 3000,
    badgeEmoji: '🎨',
    title: { 'zh-TW': '3,000 題里程碑', 'zh-CN': '3,000 题里程碑' },
    reward: {
      'zh-TW': '全員送 4 張魔法神圖卡',
      'zh-CN': '全员送 4 张魔法神图卡',
    },
  },
  {
    target: 5000,
    badgeEmoji: '🎨',
    title: { 'zh-TW': '5,000 題里程碑', 'zh-CN': '5,000 题里程碑' },
    reward: {
      'zh-TW': '全員送 6 張魔法神圖卡',
      'zh-CN': '全员送 6 张魔法神图卡',
    },
  },
  {
    target: 10000,
    badgeEmoji: '🎨',
    title: { 'zh-TW': '10,000 題里程碑', 'zh-CN': '10,000 题里程碑' },
    reward: {
      'zh-TW': '全員送 8 張魔法神圖卡',
      'zh-CN': '全员送 8 张魔法神图卡',
    },
  },
  {
    target: 30000,
    badgeEmoji: '🎨',
    title: { 'zh-TW': '30,000 題里程碑', 'zh-CN': '30,000 题里程碑' },
    reward: {
      'zh-TW': '全員送 10 張魔法神圖卡',
      'zh-CN': '全员送 10 张魔法神图卡',
    },
  },
  {
    target: 100000,
    badgeEmoji: '🏆',
    title: { 'zh-TW': '100,000 題十萬盛典', 'zh-CN': '100,000 题十万盛典' },
    reward: {
      'zh-TW': '全員送 12 張魔法神圖卡 ＋ 十萬個為什麼創世元老勳章',
      'zh-CN': '全员送 12 张魔法神图卡 ＋ 十万个为什么创世元老勋章',
    },
  },
];

const STORAGE_KEYS = {
  profile: 'kaiwhy_profile_v1',
  questions: 'kaiwhy_questions_v1',
  records: 'kaiwhy_records_v1',
  friends: 'kaiwhy_friends_v1',
  challenges: 'kaiwhy_challenges_v1',
  children: 'kaiwhy_children_v1',
  activeChildId: 'kaiwhy_active_child_v1',
  autoEnterChildId: 'kaiwhy_auto_enter_child_v1',
  appSettings: 'kaiwhy_app_settings_v1',
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

interface AppSettings {
  isPro: boolean;
  locale: Locale;
}

function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function generateUniqueFriendCode(existingCodes: Set<string>): string {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const code = `KAI-${num}`;
    if (!existingCodes.has(code)) return code;
  }
  return `KAI-${String(Date.now()).slice(-4)}`;
}

function createInitialRecords(): UserCardRecord[] {
  const now = Date.now();
  return [
    {
      questionId: 'sky-blue',
      askedAt: now - 3 * DAY_MS,
      mastered: true,
      reviewCount: 2,
      nextReviewAt: now + 4 * DAY_MS,
    },
    {
      questionId: 'dinosaurs-extinct',
      askedAt: now - 2 * DAY_MS,
      mastered: false,
      reviewCount: 1,
      nextReviewAt: now - 2 * 60 * 60 * 1000,
    },
    {
      questionId: 'moon-shapes',
      askedAt: now - 1 * DAY_MS,
      mastered: false,
      reviewCount: 1,
      nextReviewAt: now + 2 * DAY_MS,
    },
    {
      questionId: 'why-sleep',
      askedAt: now - 12 * 60 * 60 * 1000,
      mastered: false,
      reviewCount: 0,
      nextReviewAt: now + 1 * DAY_MS,
    },
  ];
}

function createDefaultChild(isPro = false): ChildAccount {
  const today = getTodayStr();
  return {
    id: 'child-kai-default',
    name: '小凱',
    avatarEmoji: '🦁',
    ageTier: '3-5',
    city: '台北市',
    friendCode: 'KAI-7842',
    stars: 6,
    magicArtCards: isPro ? PRO_DAILY_MAGIC_CARDS : FREE_DAILY_MAGIC_CARDS,
    lastMagicResetDate: today,
    magicGrantedTier: isPro ? 'pro' : 'free',
    dailyAskedCount: 1,
    dailyQuizCount: 0,
    lastActiveDate: today,
    records: createInitialRecords(),
  };
}

function createDefaultAppSettings(): AppSettings {
  return {
    isPro: false,
    locale: 'zh-TW',
  };
}

function createInitialFriends(): Friend[] {
  return [
    {
      id: 'c2',
      friendCode: 'KAI-3091',
      avatar: '🦊',
      name: '朵朵',
      city: '台中市',
      age: 5,
      friendshipPoints: 45,
      weeklyDiscoveries: 11,
      sharedQuizCount: 4,
    },
    {
      id: 'c3',
      friendCode: 'KAI-5528',
      avatar: '🐼',
      name: '樂樂',
      city: '新北市',
      age: 7,
      friendshipPoints: 85,
      weeklyDiscoveries: 9,
      sharedQuizCount: 8,
    },
    {
      id: 'c8',
      friendCode: 'KAI-6140',
      avatar: '🦄',
      name: '晴晴',
      city: '台北市',
      age: 5,
      friendshipPoints: 20,
      weeklyDiscoveries: 3,
      sharedQuizCount: 2,
    },
  ];
}

function createInitialChallenges(): FriendChallenge[] {
  return [
    {
      id: 'ch-welcome-1',
      fromFriendId: 'c2',
      toFriendId: 'me',
      direction: 'incoming',
      questionId: 'rainbow-colors',
      questionText: {
        'zh-TW': '彩虹為什麼有七種顏色？',
        'zh-CN': '彩虹为什么有七种颜色？',
      },
      status: 'pending',
      createdAt: Date.now() - 2 * 60 * 60 * 1000,
    },
  ];
}

function loadJson<T>(key: string, fallback: () => T): T {
  if (typeof window === 'undefined') return fallback();
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

function normalizeChildForToday(
  child: ChildAccount,
  today: string,
  isPro: boolean,
): ChildAccount {
  const dailyMagicAllowance = isPro ? PRO_DAILY_MAGIC_CARDS : FREE_DAILY_MAGIC_CARDS;
  const targetTier: 'free' | 'pro' = isPro ? 'pro' : 'free';

  const base: ChildAccount = {
    ...child,
    avatarEmoji: child.avatarEmoji || '🦁',
    magicArtCards: child.magicArtCards ?? dailyMagicAllowance,
    friendCode: child.friendCode || 'KAI-7842',
    records: Array.isArray(child.records) ? child.records : [],
  };

  const isNewDay = base.lastActiveDate !== today || base.lastMagicResetDate !== today;
  const needsProTopUp = isPro && base.magicGrantedTier !== 'pro';

  if (isNewDay || needsProTopUp) {
    return {
      ...base,
      dailyAskedCount: base.lastActiveDate !== today ? 0 : base.dailyAskedCount,
      dailyQuizCount: base.lastActiveDate !== today ? 0 : base.dailyQuizCount,
      lastActiveDate: today,
      lastMagicResetDate: today,
      magicGrantedTier: targetTier,
      magicArtCards: Math.max(base.magicArtCards, dailyMagicAllowance),
    };
  }
  return base;
}

function loadInitialChildren(isPro: boolean): ChildAccount[] {
  const today = getTodayStr();
  if (typeof window === 'undefined') return [createDefaultChild(isPro)];

  try {
    const rawChildren = window.localStorage.getItem(STORAGE_KEYS.children);
    if (rawChildren) {
      const parsed = JSON.parse(rawChildren) as ChildAccount[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((c) => normalizeChildForToday(c, today, isPro));
      }
    }

    // Seamless migration from legacy single-profile storage
    const rawLegacyProfile = window.localStorage.getItem(STORAGE_KEYS.profile);
    const rawLegacyRecords = window.localStorage.getItem(STORAGE_KEYS.records);
    if (rawLegacyProfile) {
      const legacyProfile = JSON.parse(rawLegacyProfile) as UserProfile;
      const legacyRecords = rawLegacyRecords
        ? (JSON.parse(rawLegacyRecords) as UserCardRecord[])
        : createInitialRecords();
      const migrated: ChildAccount = {
        id: 'child-kai-default',
        name: legacyProfile.childName || '小凱',
        avatarEmoji: legacyProfile.avatarEmoji || '🦁',
        photoDataUrl: legacyProfile.photoDataUrl,
        ageTier: legacyProfile.ageTier || '3-5',
        city: legacyProfile.city || '台北市',
        friendCode: legacyProfile.friendCode || 'KAI-7842',
        stars: legacyProfile.stars ?? 6,
        magicArtCards: legacyProfile.magicArtCards ?? FREE_DAILY_MAGIC_CARDS,
        dailyAskedCount: legacyProfile.dailyAskedCount ?? 0,
        dailyQuizCount: legacyProfile.dailyQuizCount ?? 0,
        lastActiveDate: legacyProfile.lastActiveDate || today,
        records: Array.isArray(legacyRecords) ? legacyRecords : createInitialRecords(),
      };
      return [normalizeChildForToday(migrated, today, isPro)];
    }
  } catch {
    // Fallback to default child
  }

  return [createDefaultChild(isPro)];
}

function loadInitialAppSettings(): AppSettings {
  if (typeof window === 'undefined') return createDefaultAppSettings();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.appSettings);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      return {
        isPro: Boolean(parsed.isPro),
        locale: parsed.locale === 'zh-CN' ? 'zh-CN' : 'zh-TW',
      };
    }
    const rawLegacyProfile = window.localStorage.getItem(STORAGE_KEYS.profile);
    if (rawLegacyProfile) {
      const legacy = JSON.parse(rawLegacyProfile) as Partial<UserProfile>;
      return {
        isPro: Boolean(legacy.isPro),
        locale: legacy.locale === 'zh-CN' ? 'zh-CN' : 'zh-TW',
      };
    }
  } catch {
    // Ignore
  }
  return createDefaultAppSettings();
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export interface CollectedCardItem {
  card: QuestionCard;
  record: UserCardRecord;
}

export interface NearbyResult {
  cards: QuestionCard[];
  scopeLabel: LocalizedText;
  isFallbackScope: boolean;
}

export interface AskActionOutcome {
  result: AskResult | null;
  quotaExceeded: boolean;
}

export interface AddChildInput {
  name: string;
  ageTier: AgeTier;
  city: string;
  avatarEmoji: string;
  photoDataUrl?: string;
}

export interface AddChildOutcome {
  ok: boolean;
  child?: ChildAccount;
  requiresPro?: boolean;
  error?: string;
}

export function useKaiWhyStore() {
  const [appSettings, setAppSettings] = useState<AppSettings>(loadInitialAppSettings);
  const [children, setChildren] = useState<ChildAccount[]>(() =>
    loadInitialChildren(loadInitialAppSettings().isPro),
  );

  const [autoEnterChildId, setAutoEnterChildIdState] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.autoEnterChildId);
      return raw || null;
    } catch {
      return null;
    }
  });

  const [activeChildId, setActiveChildId] = useState<string>(() => {
    if (typeof window === 'undefined') return 'child-kai-default';
    try {
      const savedAuto = window.localStorage.getItem(STORAGE_KEYS.autoEnterChildId);
      if (savedAuto) return savedAuto;
      const savedActive = window.localStorage.getItem(STORAGE_KEYS.activeChildId);
      if (savedActive) return savedActive;
    } catch {
      // Ignore
    }
    return 'child-kai-default';
  });

  // Per-session random seed so every launch & every child sees fresh personalized quiz cards
  const sessionSeedRef = useRef<number>(Math.floor(Math.random() * 1_000_000));

  const [questions, setQuestions] = useState<QuestionCard[]>(() => {
    const loaded = loadJson<QuestionCard[]>(STORAGE_KEYS.questions, () => SEED_QUESTIONS);
    const seedMap = new Map(SEED_QUESTIONS.map((s) => [s.id, s]));
    const loadedIds = new Set(loaded.map((q) => q.id));
    // Refresh built-in seed cards' upgraded science content while preserving user imageUrl/customSvg/cityCount
    const merged = loaded.map((q) => {
      const seed = seedMap.get(q.id);
      if (!seed) return q;
      return {
        ...seed,
        cityCount: Math.max(seed.cityCount, q.cityCount),
        imageUrl: q.imageUrl ?? seed.imageUrl,
        customSvg: q.customSvg ?? seed.customSvg,
      };
    });
    const missingSeeds = SEED_QUESTIONS.filter((s) => !loadedIds.has(s.id));
    return missingSeeds.length > 0 ? [...merged, ...missingSeeds] : merged;
  });

  // Sync shared community cards + AI-generated illustrations from Cloudflare KV on mount
  useEffect(() => {
    let cancelled = false;
    void fetchCommunityCards().then((res) => {
      if (cancelled || !res.ok || !res.configured || res.cards.length === 0) return;
      setQuestions((prev) => {
        const cloudMap = new Map<string, QuestionCard>();
        for (const c of res.cards) {
          if (c && c.id) cloudMap.set(c.id, c);
        }

        let changed = false;
        const updatedExisting = prev.map((q) => {
          const cloud = cloudMap.get(q.id);
          if (cloud?.imageUrl && cloud.imageUrl !== q.imageUrl) {
            changed = true;
            return { ...q, imageUrl: cloud.imageUrl };
          }
          return q;
        });

        const existingIds = new Set(prev.map((q) => q.id));
        const newFromCloud = res.cards.filter((c) => c && c.id && !existingIds.has(c.id));
        if (newFromCloud.length === 0 && !changed) return prev;
        return [...newFromCloud, ...updatedExisting];
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const [friends, setFriends] = useState<Friend[]>(() =>
    loadJson<Friend[]>(STORAGE_KEYS.friends, createInitialFriends),
  );

  const [challenges, setChallenges] = useState<FriendChallenge[]>(() =>
    loadJson<FriendChallenge[]>(STORAGE_KEYS.challenges, createInitialChallenges),
  );

  const [lastInteractedCardId, setLastInteractedCardId] = useState<string | null>(null);

  // Resolve active child safely (fallback to first child if activeChildId is missing)
  const activeChild: ChildAccount = useMemo(() => {
    return children.find((c) => c.id === activeChildId) ?? children[0] ?? createDefaultChild();
  }, [children, activeChildId]);

  const effectiveActiveChildId = activeChild.id;

  // Derived legacy-compatible UserProfile & records from activeChild + appSettings
  const profile: UserProfile = useMemo(
    () => ({
      childName: activeChild.name,
      ageTier: activeChild.ageTier,
      locale: appSettings.locale,
      city: activeChild.city,
      isPro: appSettings.isPro,
      dailyAskedCount: activeChild.dailyAskedCount,
      dailyQuizCount: activeChild.dailyQuizCount,
      lastActiveDate: activeChild.lastActiveDate,
      stars: activeChild.stars,
      magicArtCards: activeChild.magicArtCards,
      friendCode: activeChild.friendCode,
      photoDataUrl: activeChild.photoDataUrl,
      avatarEmoji: activeChild.avatarEmoji,
    }),
    [activeChild, appSettings],
  );

  const records: UserCardRecord[] = activeChild.records;

  // Helper to update the active child atomically
  const updateActiveChild = useCallback(
    (updater: (child: ChildAccount) => ChildAccount) => {
      setChildren((prev) =>
        prev.map((c) => (c.id === effectiveActiveChildId ? updater(c) : c)),
      );
    },
    [effectiveActiveChildId],
  );

  // Persist states to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.children, JSON.stringify(children));
    } catch {
      // Ignore storage quota errors
    }
  }, [children]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.appSettings, JSON.stringify(appSettings));
    } catch {
      // Ignore
    }
  }, [appSettings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.activeChildId, effectiveActiveChildId);
    } catch {
      // Ignore
    }
  }, [effectiveActiveChildId]);

  useEffect(() => {
    try {
      if (autoEnterChildId) {
        window.localStorage.setItem(STORAGE_KEYS.autoEnterChildId, autoEnterChildId);
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.autoEnterChildId);
      }
    } catch {
      // Ignore
    }
  }, [autoEnterChildId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.questions, JSON.stringify(questions));
    } catch {
      // Ignore storage quota errors
    }
  }, [questions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.friends, JSON.stringify(friends));
    } catch {
      // Ignore
    }
  }, [friends]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.challenges, JSON.stringify(challenges));
    } catch {
      // Ignore
    }
  }, [challenges]);

  // Multi-child management actions
  const setAutoEnterChildId = useCallback((id: string | null) => {
    setAutoEnterChildIdState(id);
  }, []);

  const selectChild = useCallback(
    (id: string) => {
      const exists = children.some((c) => c.id === id);
      if (!exists) return;
      setActiveChildId(id);
      setLastInteractedCardId(null);
    },
    [children],
  );

  const addChildProfile = useCallback(
    (input: AddChildInput): AddChildOutcome => {
      const trimmedName = input.name.trim();
      if (!trimmedName) {
        return { ok: false, error: 'empty_name' };
      }
      if (!appSettings.isPro && children.length >= FREE_MAX_CHILDREN) {
        return { ok: false, requiresPro: true };
      }
      if (children.length >= VIP_MAX_CHILDREN) {
        return { ok: false, error: 'max_reached' };
      }

      const existingCodes = new Set(children.map((c) => c.friendCode.toUpperCase()));
      const newChild: ChildAccount = {
        id: `child-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmedName,
        avatarEmoji: input.avatarEmoji || '🐼',
        photoDataUrl: input.photoDataUrl,
        ageTier: input.ageTier || '3-5',
        city: input.city || '台北市',
        friendCode: generateUniqueFriendCode(existingCodes),
        stars: 3,
        magicArtCards: 2,
        dailyAskedCount: 0,
        dailyQuizCount: 0,
        lastActiveDate: getTodayStr(),
        records: [],
      };

      setChildren((prev) => [...prev, newChild]);
      setActiveChildId(newChild.id);
      setLastInteractedCardId(null);
      return { ok: true, child: newChild };
    },
    [appSettings.isPro, children],
  );

  const updateChildProfile = useCallback(
    (id: string, patch: Partial<Omit<ChildAccount, 'id' | 'records'>>) => {
      setChildren((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      );
    },
    [],
  );

  const deleteChildProfile = useCallback(
    (id: string): boolean => {
      if (children.length <= 1) return false;
      const remaining = children.filter((c) => c.id !== id);
      if (remaining.length === children.length) return false;
      setChildren(remaining);
      if (effectiveActiveChildId === id) {
        setActiveChildId(remaining[0].id);
        setLastInteractedCardId(null);
      }
      if (autoEnterChildId === id) {
        setAutoEnterChildIdState(null);
      }
      return true;
    },
    [children, effectiveActiveChildId, autoEnterChildId],
  );

  const remainingFreeAsks = profile.isPro
    ? Infinity
    : Math.max(0, FREE_DAILY_ASK_LIMIT - profile.dailyAskedCount);

  const canAskToday = profile.isPro || profile.dailyAskedCount < FREE_DAILY_ASK_LIMIT;

  const questionMap = useMemo(() => {
    const map = new Map<string, QuestionCard>();
    for (const q of questions) map.set(q.id, q);
    return map;
  }, [questions]);

  const recordMap = useMemo(() => {
    const map = new Map<string, UserCardRecord>();
    for (const r of records) map.set(r.questionId, r);
    return map;
  }, [records]);

  const collectedCards: CollectedCardItem[] = useMemo(() => {
    return [...records]
      .sort((a, b) => b.askedAt - a.askedAt)
      .map((record) => {
        const card = questionMap.get(record.questionId);
        return card ? { card, record } : null;
      })
      .filter((item): item is CollectedCardItem => item !== null);
  }, [records, questionMap]);

  const masteredCount = useMemo(
    () => records.filter((r) => r.mastered).length,
    [records],
  );

  const weeklyDiscoveriesCount = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * DAY_MS;
    return questions.filter(
      (q) => q.isFirstDiscoverer && q.createdAt >= sevenDaysAgo,
    ).length;
  }, [questions]);

  const communityTotalQuestions = questions.length;
  const aiIllustratedCount = useMemo(
    () => questions.filter((q) => Boolean(q.imageUrl)).length,
    [questions],
  );

  const attachGeneratedImageUrl = useCallback((questionId: string, imageUrl: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? { ...q, imageUrl } : q)),
    );
  }, []);

  const redeemMagicArtCard = useCallback(
    async (questionId: string): Promise<boolean> => {
      const currentCards = profile.magicArtCards ?? 0;
      if (currentCards <= 0) return false;
      const target = questionMap.get(questionId);
      if (!target) return false;

      const imageUrl = await generateRealStorybookImage({
        question: target.questionZh['zh-TW'],
        questionEn: target.questionEn,
        answerSummary: target.tiers[profile.ageTier]?.answerEn,
        theme: target.theme,
      });
      if (!imageUrl) return false;

      attachGeneratedImageUrl(questionId, imageUrl);
      updateActiveChild((c) => ({
        ...c,
        magicArtCards: Math.max(0, (c.magicArtCards ?? 0) - 1),
      }));

      // Share this newly generated AI illustration to the global Cloudflare KV community pool
      // so every player on the network sees this card's AI artwork too!
      void publishCommunityCard({ ...target, imageUrl }).then((synced) => {
        if (synced?.imageUrl) {
          attachGeneratedImageUrl(questionId, synced.imageUrl);
        }
      });
      return true;
    },
    [profile.magicArtCards, profile.ageTier, questionMap, attachGeneratedImageUrl, updateActiveChild],
  );

  const awardMagicArtCards = useCallback(
    (amount: number) => {
      updateActiveChild((c) => ({
        ...c,
        magicArtCards: (c.magicArtCards ?? 0) + amount,
      }));
    },
    [updateActiveChild],
  );

  const addFriendByCode = useCallback(
    (rawCode: string): { ok: boolean; friend?: Friend; error?: string } => {
      const code = rawCode.trim().toUpperCase();
      if (!code || code.length < 4) {
        return { ok: false, error: 'invalid' };
      }
      if (code === (profile.friendCode ?? 'KAI-7842')) {
        return { ok: false, error: 'self' };
      }
      if (friends.some((f) => f.friendCode.toUpperCase() === code)) {
        return { ok: false, error: 'exists' };
      }
      const avatars = ['🐶', '🐱', '🐰', '🐸', '🐯', '🐻', '🐨', '🐧'];
      const names = ['小布', '果果', '米粒', '奇奇', '圓圓', '多多'];
      const cities = ['台北市', '台中市', '高雄市', '新北市', '香港', '新加坡'];
      const hash = code.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      const newFriend: Friend = {
        id: `fr-${Date.now()}`,
        friendCode: code.startsWith('KAI-') ? code : `KAI-${code}`,
        avatar: avatars[hash % avatars.length],
        name: names[hash % names.length],
        city: cities[hash % cities.length],
        age: 4 + (hash % 5),
        friendshipPoints: 10,
        weeklyDiscoveries: 1 + (hash % 6),
        sharedQuizCount: 0,
      };
      setFriends((prev) => [newFriend, ...prev]);
      return { ok: true, friend: newFriend };
    },
    [friends, profile.friendCode],
  );

  const sendChallengeToFriend = useCallback(
    (friendId: string, card: QuestionCard) => {
      const newCh: FriendChallenge = {
        id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        fromFriendId: 'me',
        toFriendId: friendId,
        direction: 'outgoing',
        questionId: card.id,
        questionText: card.questionZh,
        status: 'viewed',
        createdAt: Date.now(),
      };
      setChallenges((prev) => [newCh, ...prev]);
      setFriends((prev) =>
        prev.map((f) =>
          f.id === friendId
            ? {
                ...f,
                friendshipPoints: f.friendshipPoints + 10,
                sharedQuizCount: f.sharedQuizCount + 1,
              }
            : f,
        ),
      );
      updateActiveChild((c) => ({ ...c, stars: c.stars + 1 }));
    },
    [updateActiveChild],
  );

  const completeIncomingChallenge = useCallback(
    (challengeId: string) => {
      setChallenges((prev) => {
        const target = prev.find((c) => c.id === challengeId);
        if (!target || target.status === 'viewed') return prev;
        setFriends((fPrev) =>
          fPrev.map((f) =>
            f.id === target.fromFriendId
              ? {
                  ...f,
                  friendshipPoints: f.friendshipPoints + 10,
                  sharedQuizCount: f.sharedQuizCount + 1,
                }
              : f,
          ),
        );
        updateActiveChild((c) => ({ ...c, stars: c.stars + 1 }));
        return prev.map((c) =>
          c.id === challengeId ? { ...c, status: 'viewed' } : c,
        );
      });
    },
    [updateActiveChild],
  );

  const pendingIncomingChallengesCount = useMemo(
    () =>
      challenges.filter(
        (c) => c.direction === 'incoming' && c.status === 'pending',
      ).length,
    [challenges],
  );

  const collectCard = useCallback(
    (questionId: string) => {
      const now = Date.now();
      setLastInteractedCardId(questionId);
      updateActiveChild((c) => {
        const existing = c.records.find((r) => r.questionId === questionId);
        if (existing) {
          return {
            ...c,
            records: c.records.map((r) =>
              r.questionId === questionId
                ? { ...r, askedAt: now, reviewCount: r.reviewCount + 1 }
                : r,
            ),
          };
        }
        return {
          ...c,
          records: [
            {
              questionId,
              askedAt: now,
              mastered: false,
              reviewCount: 0,
              nextReviewAt: now + DAY_MS,
            },
            ...c.records,
          ],
        };
      });
    },
    [updateActiveChild],
  );

  const attachGeneratedSvg = useCallback((questionId: string, svg: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? { ...q, customSvg: svg } : q)),
    );
  }, []);

  const deleteCard = useCallback(
    (questionId: string) => {
      const target = questions.find((q) => q.id === questionId);
      updateActiveChild((c) => ({
        ...c,
        records: c.records.filter((r) => r.questionId !== questionId),
      }));
      setQuestions((prev) =>
        prev.filter((q) => !(q.id === questionId && q.isFirstDiscoverer)),
      );
      if (target?.isFirstDiscoverer) {
        void deleteCommunityCard(questionId);
      }
      setLastInteractedCardId((prev) => (prev === questionId ? null : prev));
    },
    [questions, updateActiveChild],
  );

  const askQuestion = useCallback(
    async (rawQuery: string): Promise<AskActionOutcome> => {
      const trimmed = rawQuery.trim();
      if (!trimmed) {
        return { result: null, quotaExceeded: false };
      }

      if (!profile.isPro && profile.dailyAskedCount >= FREE_DAILY_ASK_LIMIT) {
        return { result: null, quotaExceeded: true };
      }

      const startMs = performance.now();
      let result = matchOrCreateQuestion(trimmed, questions, profile);

      if (!result.matched && !result.isSafetyRedirect) {
        try {
          const ai = await fetchRealAiAnswer(trimmed, profile);
          const ageLabel =
            profile.ageTier === '3-5'
              ? '5 歲'
              : profile.ageTier === '6-8'
                ? '7 歲'
                : '10 歲';
          const ageLabelCn = ageLabel.replace('歲', '岁');
          const city = profile.city || '台北市';

          const shouldPersist = ai.shouldPersist !== false;
          const realCard: QuestionCard = {
            ...result.card,
            theme: ai.theme,
            questionZh: ai.questionZh,
            questionEn: ai.questionEn,
            tiers: {
              '3-5': ai.tierContent,
              '6-8': ai.tierContent,
              '9+': ai.tierContent,
            },
            followUpIds: [],
            followUpPrompts: shouldPersist ? ai.followUpPrompts : [],
            isFirstDiscoverer: shouldPersist,
            discovererLabel: shouldPersist
              ? {
                  'zh-TW': `由 ${ageLabel}的${profile.childName} · ${city} 首次發現 (${ai.modelUsed})`,
                  'zh-CN': `由 ${ageLabelCn}的${profile.childName} · ${city} 首次发现 (${ai.modelUsed})`,
                }
              : undefined,
          };

          result = {
            ...result,
            isSafetyRedirect: !shouldPersist,
            card: realCard,
            latencyMs: Math.round(performance.now() - startMs),
          };
        } catch {
          // Graceful fallback to local template if backend is temporarily offline
        }
      }

      updateActiveChild((c) => ({
        ...c,
        dailyAskedCount: c.dailyAskedCount + 1,
        lastActiveDate: getTodayStr(),
        stars: result.card.isFirstDiscoverer ? c.stars + 2 : c.stars + 1,
      }));

      if (!result.isSafetyRedirect) {
        if (!result.matched) {
          setQuestions((prev) => [result.card, ...prev]);
          const cardRef = result.card;
          // Publish text card immediately to shared Cloudflare KV community pool
          void publishCommunityCard(cardRef);
          void generateRealStorybookImage({
            question: cardRef.questionZh['zh-TW'],
            questionEn: cardRef.questionEn,
            answerSummary: cardRef.tiers[profile.ageTier]?.answerEn,
            theme: cardRef.theme,
          }).then((imageUrl) => {
            if (imageUrl) {
              attachGeneratedImageUrl(cardRef.id, imageUrl);
              // Re-sync with generated illustration so all other devices see the real picture!
              void publishCommunityCard({ ...cardRef, imageUrl }).then((synced) => {
                if (synced?.imageUrl) {
                  attachGeneratedImageUrl(cardRef.id, synced.imageUrl);
                }
              });
            } else {
              void generateIllustrationAsync(cardRef, 800).then((svg) => {
                attachGeneratedSvg(cardRef.id, svg);
              });
            }
          });
        } else {
          setQuestions((prev) =>
            prev.map((q) =>
              q.id === result.card.id ? { ...q, cityCount: q.cityCount + 1 } : q,
            ),
          );
        }
        collectCard(result.card.id);
      }

      return { result, quotaExceeded: false };
    },
    [
      profile,
      questions,
      updateActiveChild,
      collectCard,
      attachGeneratedSvg,
      attachGeneratedImageUrl,
    ],
  );

  const markKnowIt = useCallback(
    (questionId: string) => {
      const now = Date.now();
      setLastInteractedCardId(questionId);
      updateActiveChild((c) => {
        const existing = c.records.find((r) => r.questionId === questionId);
        let nextRecords: UserCardRecord[];
        if (existing) {
          const nextCount = existing.reviewCount + 1;
          const intervalDays = nextCount === 1 ? 3 : nextCount === 2 ? 7 : 14;
          nextRecords = c.records.map((r) =>
            r.questionId === questionId
              ? {
                  ...r,
                  reviewCount: nextCount,
                  mastered: nextCount >= 2 ? true : r.mastered,
                  nextReviewAt: now + intervalDays * DAY_MS,
                }
              : r,
          );
        } else {
          nextRecords = [
            {
              questionId,
              askedAt: now,
              mastered: false,
              reviewCount: 1,
              nextReviewAt: now + 3 * DAY_MS,
            },
            ...c.records,
          ];
        }
        return {
          ...c,
          stars: c.stars + 1,
          dailyQuizCount: c.dailyQuizCount + 1,
          lastActiveDate: getTodayStr(),
          records: nextRecords,
        };
      });
    },
    [updateActiveChild],
  );

  const markMasteredFromOral = useCallback(
    (questionId: string, isMastered: boolean) => {
      const now = Date.now();
      setLastInteractedCardId(questionId);
      updateActiveChild((c) => {
        const existing = c.records.find((r) => r.questionId === questionId);
        let nextRecords: UserCardRecord[];
        if (existing) {
          const nextCount = existing.reviewCount + 1;
          const intervalDays = isMastered ? 7 : 3;
          nextRecords = c.records.map((r) =>
            r.questionId === questionId
              ? {
                  ...r,
                  askedAt: now,
                  reviewCount: nextCount,
                  mastered: isMastered ? true : r.mastered,
                  nextReviewAt: now + intervalDays * DAY_MS,
                }
              : r,
          );
        } else {
          nextRecords = [
            {
              questionId,
              askedAt: now,
              mastered: isMastered,
              reviewCount: 1,
              nextReviewAt: now + (isMastered ? 7 : 3) * DAY_MS,
            },
            ...c.records,
          ];
        }
        return {
          ...c,
          stars: c.stars + (isMastered ? 2 : 1),
          dailyQuizCount: c.dailyQuizCount + 1,
          lastActiveDate: getTodayStr(),
          records: nextRecords,
        };
      });
    },
    [updateActiveChild],
  );

  const toggleMastered = useCallback(
    (questionId: string) => {
      updateActiveChild((c) => {
        const existing = c.records.find((r) => r.questionId === questionId);
        if (!existing) {
          return {
            ...c,
            stars: c.stars + 1,
            records: [
              {
                questionId,
                askedAt: Date.now(),
                mastered: true,
                reviewCount: 1,
                nextReviewAt: Date.now() + 7 * DAY_MS,
              },
              ...c.records,
            ],
          };
        }
        const nextMastered = !existing.mastered;
        return {
          ...c,
          stars: Math.max(0, c.stars + (nextMastered ? 1 : -1)),
          records: c.records.map((r) =>
            r.questionId === questionId ? { ...r, mastered: nextMastered } : r,
          ),
        };
      });
    },
    [updateActiveChild],
  );

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      const upgradingToPro = patch.isPro === true && !appSettings.isPro;
      if (patch.isPro !== undefined || patch.locale !== undefined) {
        setAppSettings((prev) => ({
          isPro: patch.isPro !== undefined ? patch.isPro : prev.isPro,
          locale: patch.locale !== undefined ? patch.locale : prev.locale,
        }));
      }

      if (upgradingToPro) {
        const today = getTodayStr();
        setChildren((prev) =>
          prev.map((c) => ({
            ...c,
            magicArtCards: Math.max(c.magicArtCards ?? 0, PRO_DAILY_MAGIC_CARDS),
            lastMagicResetDate: today,
            magicGrantedTier: 'pro',
          })),
        );
      }

      const childPatch: Partial<ChildAccount> = {};
      if (patch.childName !== undefined) childPatch.name = patch.childName;
      if (patch.ageTier !== undefined) childPatch.ageTier = patch.ageTier;
      if (patch.city !== undefined) childPatch.city = patch.city;
      if (patch.dailyAskedCount !== undefined) childPatch.dailyAskedCount = patch.dailyAskedCount;
      if (patch.dailyQuizCount !== undefined) childPatch.dailyQuizCount = patch.dailyQuizCount;
      if (patch.lastActiveDate !== undefined) childPatch.lastActiveDate = patch.lastActiveDate;
      if (patch.stars !== undefined) childPatch.stars = patch.stars;
      if (patch.magicArtCards !== undefined) childPatch.magicArtCards = patch.magicArtCards;
      if (patch.friendCode !== undefined) childPatch.friendCode = patch.friendCode;
      if (patch.photoDataUrl !== undefined) childPatch.photoDataUrl = patch.photoDataUrl;
      if (patch.avatarEmoji !== undefined) childPatch.avatarEmoji = patch.avatarEmoji;

      if (Object.keys(childPatch).length > 0) {
        updateActiveChild((c) => ({ ...c, ...childPatch }));
      }
    },
    [appSettings.isPro, updateActiveChild],
  );

  const resetDemo = useCallback(() => {
    const freshChild = createDefaultChild();
    setChildren([freshChild]);
    setActiveChildId(freshChild.id);
    setAutoEnterChildIdState(null);
    setAppSettings(createDefaultAppSettings());
    setQuestions(SEED_QUESTIONS);
    setFriends(createInitialFriends());
    setChallenges(createInitialChallenges());
    setLastInteractedCardId(null);
    sessionSeedRef.current = Math.floor(Math.random() * 1_000_000);
    try {
      Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore
    }
  }, []);

  const getCardById = useCallback(
    (id: string): QuestionCard | undefined => questionMap.get(id),
    [questionMap],
  );

  const getRecordById = useCallback(
    (id: string): UserCardRecord | undefined => recordMap.get(id),
    [recordMap],
  );

  // Personalized "今日你知道嗎？" recommendation:
  // 50% uncollected cards from active child's favorite themes + 30% due spaced-repetition + 20% cross-theme surprise
  const getDailyQuizCard = useCallback(
    (excludeIds: string[] = []): QuestionCard => {
      const excludeSet = new Set(excludeIds);
      const collectedSet = new Set(records.map((r) => r.questionId));
      const now = Date.now();

      // 1. Compute top-interest themes from active child's records
      const themeCounts = new Map<ThemeId, number>();
      for (const r of records) {
        const card = questionMap.get(r.questionId);
        if (card) {
          themeCounts.set(card.theme, (themeCounts.get(card.theme) ?? 0) + 1);
        }
      }
      const rankedThemes = [...themeCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([theme]) => theme);
      const favoriteThemes = new Set<ThemeId>(rankedThemes.slice(0, 2));

      // 2. Build the 3 candidate buckets (excluding already shown cards)
      const available = questions.filter((q) => !excludeSet.has(q.id));
      const pool = available.length > 0 ? available : questions;

      const favoriteUncollected = pool.filter(
        (q) =>
          !collectedSet.has(q.id) &&
          (favoriteThemes.size === 0 || favoriteThemes.has(q.theme)),
      );

      const dueSpacedRepetition = records
        .filter((r) => !r.mastered && r.nextReviewAt <= now && !excludeSet.has(r.questionId))
        .map((r) => questionMap.get(r.questionId))
        .filter((c): c is QuestionCard => Boolean(c));

      const crossThemeSurprise = pool.filter(
        (q) =>
          !collectedSet.has(q.id) &&
          (favoriteThemes.size === 0 || !favoriteThemes.has(q.theme)),
      );

      // Deterministic per-session + per-child + per-step roll (avoids flicker during render)
      const seed = hashString(
        `${sessionSeedRef.current}:${effectiveActiveChildId}:${excludeIds.length}`,
      );
      const roll = seed % 100; // 0..99

      let chosenBucket: QuestionCard[];
      if (roll < 50 && favoriteUncollected.length > 0) {
        chosenBucket = favoriteUncollected;
      } else if (roll < 80 && dueSpacedRepetition.length > 0) {
        chosenBucket = dueSpacedRepetition;
      } else if (crossThemeSurprise.length > 0) {
        chosenBucket = crossThemeSurprise;
      } else if (favoriteUncollected.length > 0) {
        chosenBucket = favoriteUncollected;
      } else if (dueSpacedRepetition.length > 0) {
        chosenBucket = dueSpacedRepetition;
      } else {
        chosenBucket = pool;
      }

      const pickIdx = hashString(`${seed}:pick`) % chosenBucket.length;
      return chosenBucket[pickIdx] ?? SEED_QUESTIONS[0];
    },
    [questions, records, questionMap, effectiveActiveChildId],
  );

  const getNearbyQuestions = useCallback(
    (limit = 8): NearbyResult => {
      const userCity = profile.city || '台北市';
      const sameCity = questions.filter(
        (q) => q.cityName['zh-TW'] === userCity || q.cityName['zh-CN'] === userCity,
      );

      const isFallbackScope = sameCity.length < 5;
      const sorted = [...questions]
        .sort((a, b) => b.cityCount - a.cityCount)
        .slice(0, limit);

      const scopeLabel: LocalizedText = isFallbackScope
        ? {
            'zh-TW': `${userCity} & 華語同齡熱門`,
            'zh-CN': `${userCity} & 华语同龄热门`,
          }
        : {
            'zh-TW': `${userCity} · 同齡好奇心雷達`,
            'zh-CN': `${userCity} · 同龄好奇心雷达`,
          };

      return {
        cards: sorted,
        scopeLabel,
        isFallbackScope,
      };
    },
    [questions, profile.city],
  );

  const getBedtimePlaylist = useCallback(
    (limit = 3, seed?: number): QuestionCard[] => {
      const effectiveSeed = seed ?? Date.now();
      const allThemes: ThemeId[] = ['animals', 'space', 'body', 'nature', 'life', 'wonder'];

      // Compute active child's favorite themes from their collected records
      const themeCounts = new Map<ThemeId, number>();
      for (const r of records) {
        const card = questionMap.get(r.questionId);
        if (card) {
          themeCounts.set(card.theme, (themeCounts.get(card.theme) ?? 0) + 1);
        }
      }
      const favoriteThemes = [...themeCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([theme]) => theme)
        .slice(0, 2);

      // 70% focus on active child's favorite theme, 30% surprise theme from the 502-card library
      const roll = hashString(`bedtime-theme:${effectiveActiveChildId}:${effectiveSeed}`) % 100;
      let focusTheme: ThemeId;
      if (favoriteThemes.length > 0 && roll < 70) {
        const favIdx = hashString(`bedtime-fav:${effectiveSeed}`) % favoriteThemes.length;
        focusTheme = favoriteThemes[favIdx];
      } else {
        const surprisePool = allThemes.filter((t) => !favoriteThemes.includes(t));
        const pool = surprisePool.length > 0 ? surprisePool : allThemes;
        focusTheme = pool[hashString(`bedtime-surp:${effectiveSeed}`) % pool.length];
      }

      const themeCards = questions.filter((q) => q.theme === focusTheme);
      const scored = (themeCards.length >= limit ? themeCards : questions)
        .map((card) => ({
          card,
          score: hashString(`bedtime-pick:${effectiveSeed}:${card.id}`),
        }))
        .sort((a, b) => a.score - b.score);

      const picked: QuestionCard[] = [];
      const seen = new Set<string>();
      for (const item of scored) {
        if (picked.length >= limit) break;
        if (!seen.has(item.card.id)) {
          picked.push(item.card);
          seen.add(item.card.id);
        }
      }
      return picked;
    },
    [records, questionMap, questions, effectiveActiveChildId],
  );

  return {
    // Active child & multi-child state
    profile,
    children,
    activeChildId: effectiveActiveChildId,
    autoEnterChildId,
    setAutoEnterChildId,
    selectChild,
    addChildProfile,
    updateChildProfile,
    deleteChildProfile,

    // Community encyclopedia milestones
    communityTotalQuestions,
    aiIllustratedCount,

    // Knowledge library & personal records
    questions,
    records,
    friends,
    challenges,
    pendingIncomingChallengesCount,
    collectedCards,
    masteredCount,
    weeklyDiscoveriesCount,
    remainingFreeAsks,
    canAskToday,
    askQuestion,
    attachGeneratedSvg,
    redeemMagicArtCard,
    awardMagicArtCards,
    addFriendByCode,
    sendChallengeToFriend,
    completeIncomingChallenge,
    deleteCard,
    lastInteractedCardId,
    markKnowIt,
    markMasteredFromOral,
    collectCard,
    toggleMastered,
    updateProfile,
    resetDemo,
    getCardById,
    getRecordById,
    getDailyQuizCard,
    getNearbyQuestions,
    getBedtimePlaylist,
  };
}

export type KaiWhyStore = ReturnType<typeof useKaiWhyStore>;
