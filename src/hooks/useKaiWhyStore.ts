import { useCallback, useEffect, useMemo, useState } from 'react';
import { SEED_QUESTIONS } from '../data/seedQuestions';
import {
  fetchRealAiAnswer,
  generateRealStorybookImage,
} from '../services/aiBackendClient';
import {
  generateIllustrationAsync,
  matchOrCreateQuestion,
  type AskResult,
} from '../services/semanticEngine';
import type {
  Friend,
  FriendChallenge,
  LocalizedText,
  QuestionCard,
  UserCardRecord,
  UserProfile,
} from '../types/kaiwhy';

export const FREE_DAILY_ASK_LIMIT = 5;
export const FREE_MUSEUM_LIMIT = 30;

const STORAGE_KEYS = {
  profile: 'kaiwhy_profile_v1',
  questions: 'kaiwhy_questions_v1',
  records: 'kaiwhy_records_v1',
  friends: 'kaiwhy_friends_v1',
  challenges: 'kaiwhy_challenges_v1',
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createDefaultProfile(): UserProfile {
  return {
    childName: '小凱',
    ageTier: '3-5',
    locale: 'zh-TW',
    city: '台北市',
    isPro: false,
    dailyAskedCount: 1,
    dailyQuizCount: 0,
    lastActiveDate: getTodayStr(),
    stars: 6,
    magicArtCards: 2,
    friendCode: 'KAI-7842',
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
      nextReviewAt: now - 2 * 60 * 60 * 1000, // due for spaced-repetition review!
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

export function useKaiWhyStore() {
  const [profile, setProfile] = useState<UserProfile>(() => {
    const loaded = loadJson<UserProfile>(STORAGE_KEYS.profile, createDefaultProfile);
    const today = getTodayStr();
    const withCards: UserProfile = {
      ...loaded,
      magicArtCards: loaded.magicArtCards ?? 2,
      friendCode: loaded.friendCode ?? 'KAI-7842',
    };
    if (withCards.lastActiveDate !== today) {
      return {
        ...withCards,
        dailyAskedCount: 0,
        dailyQuizCount: 0,
        lastActiveDate: today,
      };
    }
    return withCards;
  });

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

  const [records, setRecords] = useState<UserCardRecord[]>(() =>
    loadJson<UserCardRecord[]>(STORAGE_KEYS.records, createInitialRecords),
  );

  const [friends, setFriends] = useState<Friend[]>(() =>
    loadJson<Friend[]>(STORAGE_KEYS.friends, createInitialFriends),
  );

  const [challenges, setChallenges] = useState<FriendChallenge[]>(() =>
    loadJson<FriendChallenge[]>(STORAGE_KEYS.challenges, createInitialChallenges),
  );

  const [lastInteractedCardId, setLastInteractedCardId] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.questions, JSON.stringify(questions));
    } catch {
      // Ignore storage quota errors
    }
  }, [questions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.records, JSON.stringify(records));
    } catch {
      // Ignore storage quota errors
    }
  }, [records]);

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
      setProfile((prev) => ({
        ...prev,
        magicArtCards: Math.max(0, (prev.magicArtCards ?? 0) - 1),
      }));
      return true;
    },
    [profile.magicArtCards, profile.ageTier, questionMap, attachGeneratedImageUrl],
  );

  const awardMagicArtCards = useCallback((amount: number) => {
    setProfile((prev) => ({
      ...prev,
      magicArtCards: (prev.magicArtCards ?? 0) + amount,
    }));
  }, []);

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
        status: 'viewed', // Demo simulates friend happily opening it right away!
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
      setProfile((prev) => ({ ...prev, stars: prev.stars + 1 }));
    },
    [],
  );

  const completeIncomingChallenge = useCallback((challengeId: string) => {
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
      setProfile((p) => ({ ...p, stars: p.stars + 1 }));
      return prev.map((c) =>
        c.id === challengeId ? { ...c, status: 'viewed' } : c,
      );
    });
  }, []);

  const pendingIncomingChallengesCount = useMemo(
    () =>
      challenges.filter(
        (c) => c.direction === 'incoming' && c.status === 'pending',
      ).length,
    [challenges],
  );

  const collectCard = useCallback((questionId: string) => {
    const now = Date.now();
    setLastInteractedCardId(questionId);
    setRecords((prev) => {
      const existing = prev.find((r) => r.questionId === questionId);
      if (existing) {
        return prev.map((r) =>
          r.questionId === questionId
            ? { ...r, askedAt: now, reviewCount: r.reviewCount + 1 }
            : r,
        );
      }
      return [
        {
          questionId,
          askedAt: now,
          mastered: false,
          reviewCount: 0,
          nextReviewAt: now + DAY_MS,
        },
        ...prev,
      ];
    });
  }, []);

  const attachGeneratedSvg = useCallback((questionId: string, svg: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? { ...q, customSvg: svg } : q)),
    );
  }, []);

  const deleteCard = useCallback((questionId: string) => {
    // Remove from personal museum records
    setRecords((prev) => prev.filter((r) => r.questionId !== questionId));
    // If it was a user-discovered card (First Discoverer), also remove it from the library
    setQuestions((prev) =>
      prev.filter((q) => !(q.id === questionId && q.isFirstDiscoverer)),
    );
    setLastInteractedCardId((prev) => (prev === questionId ? null : prev));
  }, []);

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

      // For any brand-new (non-cached, non-safety) question, call the real local/cloud LLM backend!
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

      // Update daily ask counter
      setProfile((prev) => ({
        ...prev,
        dailyAskedCount: prev.dailyAskedCount + 1,
        lastActiveDate: getTodayStr(),
        stars: result.card.isFirstDiscoverer ? prev.stars + 2 : prev.stars + 1,
      }));

      // Safety redirects are NEVER saved to public cloud library or personal records
      if (!result.isSafetyRedirect) {
        if (!result.matched) {
          setQuestions((prev) => [result.card, ...prev]);
          // Try real Gemini storybook image generation first; fall back to SVG if unavailable
          const cardRef = result.card;
          void generateRealStorybookImage({
            question: cardRef.questionZh['zh-TW'],
            questionEn: cardRef.questionEn,
            answerSummary: cardRef.tiers[profile.ageTier]?.answerEn,
            theme: cardRef.theme,
          }).then((imageUrl) => {
            if (imageUrl) {
              attachGeneratedImageUrl(cardRef.id, imageUrl);
            } else {
              void generateIllustrationAsync(cardRef, 800).then((svg) => {
                attachGeneratedSvg(cardRef.id, svg);
              });
            }
          });
        } else {
          // Increment anonymous city count on cache hit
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
    [profile, questions, collectCard, attachGeneratedSvg, attachGeneratedImageUrl],
  );

  const markKnowIt = useCallback((questionId: string) => {
    const now = Date.now();
    setProfile((prev) => ({
      ...prev,
      stars: prev.stars + 1,
      dailyQuizCount: prev.dailyQuizCount + 1,
      lastActiveDate: getTodayStr(),
    }));

    setRecords((prev) => {
      const existing = prev.find((r) => r.questionId === questionId);
      if (existing) {
        const nextCount = existing.reviewCount + 1;
        // Spaced repetition intervals: 1d -> 3d -> 7d -> 14d
        const intervalDays = nextCount === 1 ? 3 : nextCount === 2 ? 7 : 14;
        return prev.map((r) =>
          r.questionId === questionId
            ? {
                ...r,
                reviewCount: nextCount,
                mastered: nextCount >= 2 ? true : r.mastered,
                nextReviewAt: now + intervalDays * DAY_MS,
              }
            : r,
        );
      }
      return [
        {
          questionId,
          askedAt: now,
          mastered: false,
          reviewCount: 1,
          nextReviewAt: now + 3 * DAY_MS,
        },
        ...prev,
      ];
    });
  }, []);

  const markMasteredFromOral = useCallback((questionId: string, isMastered: boolean) => {
    const now = Date.now();
    setLastInteractedCardId(questionId);
    setProfile((prev) => ({
      ...prev,
      stars: prev.stars + (isMastered ? 2 : 1),
      dailyQuizCount: prev.dailyQuizCount + 1,
      lastActiveDate: getTodayStr(),
    }));

    setRecords((prev) => {
      const existing = prev.find((r) => r.questionId === questionId);
      if (existing) {
        const nextCount = existing.reviewCount + 1;
        const intervalDays = isMastered ? 7 : 3;
        return prev.map((r) =>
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
      }
      return [
        {
          questionId,
          askedAt: now,
          mastered: isMastered,
          reviewCount: 1,
          nextReviewAt: now + (isMastered ? 7 : 3) * DAY_MS,
        },
        ...prev,
      ];
    });
  }, []);

  const toggleMastered = useCallback((questionId: string) => {
    setRecords((prev) => {
      const existing = prev.find((r) => r.questionId === questionId);
      if (!existing) {
        return [
          {
            questionId,
            askedAt: Date.now(),
            mastered: true,
            reviewCount: 1,
            nextReviewAt: Date.now() + 7 * DAY_MS,
          },
          ...prev,
        ];
      }
      const nextMastered = !existing.mastered;
      setProfile((p) => ({
        ...p,
        stars: Math.max(0, p.stars + (nextMastered ? 1 : -1)),
      }));
      return prev.map((r) =>
        r.questionId === questionId ? { ...r, mastered: nextMastered } : r,
      );
    });
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetDemo = useCallback(() => {
    const freshProfile = createDefaultProfile();
    const freshRecords = createInitialRecords();
    setProfile(freshProfile);
    setQuestions(SEED_QUESTIONS);
    setRecords(freshRecords);
    try {
      window.localStorage.removeItem(STORAGE_KEYS.profile);
      window.localStorage.removeItem(STORAGE_KEYS.questions);
      window.localStorage.removeItem(STORAGE_KEYS.records);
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

  const getDailyQuizCard = useCallback(
    (excludeIds: string[] = []): QuestionCard => {
      const excludeSet = new Set(excludeIds);
      const now = Date.now();

      // Priority 1: Due spaced-repetition review card
      const dueReview = records.find(
        (r) => !r.mastered && r.nextReviewAt <= now && !excludeSet.has(r.questionId),
      );
      if (dueReview) {
        const card = questionMap.get(dueReview.questionId);
        if (card) return card;
      }

      // Priority 2: Popular nearby cards not yet excluded
      const candidates = questions.filter((q) => !excludeSet.has(q.id));
      const pool = candidates.length > 0 ? candidates : questions;
      const sorted = [...pool].sort((a, b) => b.cityCount - a.cityCount);
      return sorted[0] ?? SEED_QUESTIONS[0];
    },
    [questions, records, questionMap],
  );

  const getNearbyQuestions = useCallback(
    (limit = 8): NearbyResult => {
      const userCity = profile.city || '台北市';
      const sameCity = questions.filter(
        (q) => q.cityName['zh-TW'] === userCity || q.cityName['zh-CN'] === userCity,
      );

      // Cold-start automatic fallback: if < 5 local questions, seamlessly broaden to region/global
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
    (limit = 5): QuestionCard[] => {
      const gentleIds = ['why-sleep', 'moon-shapes', 'stars-twinkle', 'clouds-float', 'cat-purr'];
      const picked: QuestionCard[] = [];
      const seen = new Set<string>();

      for (const item of collectedCards.slice(0, 3)) {
        picked.push(item.card);
        seen.add(item.card.id);
      }
      for (const id of gentleIds) {
        if (picked.length >= limit) break;
        if (!seen.has(id)) {
          const card = questionMap.get(id);
          if (card) {
            picked.push(card);
            seen.add(id);
          }
        }
      }
      return picked.slice(0, limit);
    },
    [collectedCards, questionMap],
  );

  return {
    profile,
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
