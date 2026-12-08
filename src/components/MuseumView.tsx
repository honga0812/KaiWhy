import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crown,
  Dices,
  Lock,
  Search,
  Sparkles,
  Star,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { getCopy, THEME_MAP, THEMES, t } from '../data/i18n';
import { FREE_MUSEUM_LIMIT, type CollectedCardItem } from '../hooks/useKaiWhyStore';
import { getCardArtDataUrl } from '../services/cardArtGenerator';
import type { QuestionCard, ThemeId, UserProfile } from '../types/kaiwhy';

export interface MuseumViewProps {
  profile: UserProfile;
  allQuestions: QuestionCard[];
  collectedCards: CollectedCardItem[];
  totalQuestionsCount: number;
  masteredCount: number;
  lastInteractedCardId?: string | null;
  onSelectCard: (card: QuestionCard) => void;
  onToggleMastered: (questionId: string) => void;
  onDeleteCard?: (questionId: string) => void;
  onOpenParentGate?: () => void;
  onGoHome?: () => void;
}

type SortMode = 'smart' | 'shuffle' | 'recent' | 'unmastered';
const PAGE_SIZE = 6;

// Deterministic lightweight hash so smart/shuffle order stays stable during a view
// and changes cleanly whenever the user visits anew or taps the dice button!
function hashWithSeed(id: string, seed: number): number {
  let h = seed ^ 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export const MuseumView: React.FC<MuseumViewProps> = ({
  profile,
  allQuestions,
  collectedCards,
  totalQuestionsCount,
  masteredCount,
  lastInteractedCardId,
  onSelectCard,
  onToggleMastered,
  onDeleteCard,
  onOpenParentGate,
  onGoHome,
}) => {
  const { locale, ageTier, isPro } = profile;
  const copy = getCopy(locale);
  const isTw = locale === 'zh-TW';

  const [libraryScope, setLibraryScope] = useState<'collected' | 'encyclopedia'>('encyclopedia');
  const [selectedTheme, setSelectedTheme] = useState<'all' | ThemeId>('all');
  const [sortMode, setSortMode] = useState<SortMode>('smart');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  // Fresh seed on every mount so each visit surfaces a lively new order
  const [shuffleSeed, setShuffleSeed] = useState<number>(() =>
    Math.floor(Date.now() / 1000) % 100000,
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const collectedRecordMap = useMemo(() => {
    const map = new Map<string, CollectedCardItem['record']>();
    for (const item of collectedCards) {
      map.set(item.card.id, item.record);
    }
    return map;
  }, [collectedCards]);

  // Respect Free tier 30-card recent review limit in collected mode; full 500+ in encyclopedia mode
  const accessibleCards: CollectedCardItem[] = useMemo(() => {
    if (libraryScope === 'encyclopedia') {
      return allQuestions.map((card) => ({
        card,
        record: collectedRecordMap.get(card.id) ?? {
          questionId: card.id,
          askedAt: card.createdAt,
          mastered: false,
          reviewCount: 0,
          nextReviewAt: Date.now() + 86400000,
        },
      }));
    }
    if (isPro) return collectedCards;
    return collectedCards.slice(0, FREE_MUSEUM_LIMIT);
  }, [libraryScope, allQuestions, collectedRecordMap, collectedCards, isPro]);

  const themeStats = useMemo(() => {
    const counts: Record<ThemeId, { total: number; mastered: number }> = {
      animals: { total: 0, mastered: 0 },
      space: { total: 0, mastered: 0 },
      body: { total: 0, mastered: 0 },
      nature: { total: 0, mastered: 0 },
      life: { total: 0, mastered: 0 },
      wonder: { total: 0, mastered: 0 },
    };

    for (const item of accessibleCards) {
      const bucket = counts[item.card.theme];
      if (bucket) {
        bucket.total += 1;
        if (item.record.mastered) bucket.mastered += 1;
      }
    }
    return counts;
  }, [accessibleCards]);

  const firstDiscovererCount = useMemo(
    () => collectedCards.filter((item) => item.card.isFirstDiscoverer).length,
    [collectedCards],
  );

  const lockedCount = isPro
    ? 0
    : Math.max(0, collectedCards.length - FREE_MUSEUM_LIMIT);

  // Determine the child's most recent interest theme (from lastInteractedCardId or newest card)
  const anchorItem = useMemo(() => {
    if (lastInteractedCardId) {
      const found = accessibleCards.find((i) => i.card.id === lastInteractedCardId);
      if (found) return found;
    }
    return accessibleCards[0] ?? null;
  }, [accessibleCards, lastInteractedCardId]);

  // Layer 1: Dynamic Top Discovery Shelf (related to last question + due review + fresh surprise)
  const dynamicSpotlight = useMemo(() => {
    if (accessibleCards.length <= 2) return [];
    const now = Date.now();
    const anchorTheme = anchorItem?.card.theme;
    const anchorId = anchorItem?.card.id;

    const scored = accessibleCards
      .filter((item) => item.card.id !== anchorId)
      .map((item) => {
        let score = hashWithSeed(item.card.id, shuffleSeed) * 35;
        let reason: 'related' | 'review' | 'surprise' = 'surprise';

        if (anchorTheme && item.card.theme === anchorTheme) {
          score += 45;
          reason = 'related';
        }
        if (!item.record.mastered && item.record.nextReviewAt <= now) {
          score += 38;
          if (reason === 'surprise') reason = 'review';
        }
        return { item, score, reason };
      })
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, 3);
  }, [accessibleCards, anchorItem, shuffleSeed]);

  // Layer 2: Filtered + Intelligently Sorted Album Cards
  const sortedCards = useMemo(() => {
    const now = Date.now();
    const q = searchQuery.trim().toLowerCase();
    const anchorTheme = anchorItem?.card.theme;

    const filtered = accessibleCards.filter(({ card }) => {
      if (selectedTheme !== 'all' && card.theme !== selectedTheme) return false;
      if (!q) return true;
      const hay = [
        card.questionZh['zh-TW'],
        card.questionZh['zh-CN'],
        card.questionEn,
        ...card.aliases,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    const list = [...filtered];
    if (sortMode === 'recent') {
      list.sort((a, b) => b.record.askedAt - a.record.askedAt);
    } else if (sortMode === 'unmastered') {
      list.sort((a, b) => {
        if (a.record.mastered !== b.record.mastered) {
          return a.record.mastered ? 1 : -1;
        }
        return b.record.askedAt - a.record.askedAt;
      });
    } else if (sortMode === 'shuffle') {
      list.sort(
        (a, b) =>
          hashWithSeed(b.card.id, shuffleSeed) - hashWithSeed(a.card.id, shuffleSeed),
      );
    } else {
      // 'smart': prioritizes related-to-last-asked + due review + fresh micro-shuffle
      list.sort((a, b) => {
        const scoreOf = (item: CollectedCardItem) => {
          let s = hashWithSeed(item.card.id, shuffleSeed) * 40;
          if (anchorTheme && item.card.theme === anchorTheme) s += 30;
          if (!item.record.mastered && item.record.nextReviewAt <= now) s += 25;
          if (item.card.id === lastInteractedCardId) s += 18;
          return s;
        };
        return scoreOf(b) - scoreOf(a);
      });
    }
    return list;
  }, [
    accessibleCards,
    selectedTheme,
    searchQuery,
    sortMode,
    shuffleSeed,
    anchorItem,
    lastInteractedCardId,
  ]);

  // Layer 3: Storybook Pagination (6 cards per page)
  const totalPages = Math.max(1, Math.ceil(sortedCards.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedTheme, searchQuery, sortMode, libraryScope]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const pagedCards = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return sortedCards.slice(start, start + PAGE_SIZE);
  }, [sortedCards, currentPage]);

  const handleReshuffle = () => {
    setShuffleSeed((s) => s + 97 + Math.floor(Math.random() * 500));
    setCurrentPage(1);
  };

  const handleRandomPage = () => {
    if (totalPages <= 1) {
      handleReshuffle();
      return;
    }
    let next = currentPage;
    for (let i = 0; i < 5 && next === currentPage; i += 1) {
      next = 1 + Math.floor(Math.random() * totalPages);
    }
    setCurrentPage(next);
  };

  const progressPercent = Math.min(
    100,
    totalQuestionsCount > 0
      ? Math.round((collectedCards.length / totalQuestionsCount) * 100)
      : 0,
  );

  return (
    <section className="mx-auto w-full max-w-5xl px-4 pb-28 pt-3 sm:px-6 space-y-6">
      {/* Sticker-book Header Banner */}
      <div className="storybook-card relative overflow-hidden bg-gradient-to-br from-[#FFF7E6] via-[#FFFDF7] to-[#EFF8FF] p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#FFB703]/15 blur-2xl"
        />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FFB703]/20 px-3.5 py-1 text-sm font-extrabold text-[#9A5B00]">
              <BookOpen className="h-4 w-4" />
              <span>
                {profile.childName}
                {isTw ? ' 的專屬集卡冊' : ' 的专属集卡册'}
              </span>
              <span
                className={`ml-1 rounded-full px-2 py-0.5 text-xs font-extrabold ${
                  isPro ? 'bg-[#FFB703] text-[#1E293B]' : 'bg-white/80 text-[#526277]'
                }`}
              >
                {isPro ? copy.proBadge : copy.freeBadge}
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-[#1E293B] sm:text-3xl">
              {copy.museumTitle}
            </h1>
            <p className="text-sm font-bold text-[#526277] sm:text-base">
              {isTw
                ? '每次翻開都有驚喜順序！點一下卡片就能重聽中英文老師講解。'
                : '每次翻开都有惊喜顺序！点一下卡片就能重听中英文老师讲解。'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-2xl border-2 border-[#F0E6CE] bg-white/90 px-3 py-2.5 text-center">
              <div className="text-xl font-black text-[#0284C7] sm:text-2xl">
                {collectedCards.length}
              </div>
              <div className="text-xs font-extrabold text-[#526277]">
                {copy.museumCollectedCount}
              </div>
            </div>
            <div className="rounded-2xl border-2 border-[#F0E6CE] bg-white/90 px-3 py-2.5 text-center">
              <div className="flex items-center justify-center gap-1 text-xl font-black text-[#D98A00] sm:text-2xl">
                <Star className="h-5 w-5 fill-[#FFB703] text-[#D98A00]" />
                <span>{masteredCount}</span>
              </div>
              <div className="text-xs font-extrabold text-[#526277]">
                {isTw ? '已掌握' : '已掌握'}
              </div>
            </div>
            <div className="rounded-2xl border-2 border-[#F0E6CE] bg-white/90 px-3 py-2.5 text-center">
              <div className="flex items-center justify-center gap-1 text-xl font-black text-[#D94848] sm:text-2xl">
                <Crown className="h-5 w-5 text-[#FFB703]" />
                <span>{firstDiscovererCount}</span>
              </div>
              <div className="text-xs font-extrabold text-[#526277]">
                {isTw ? '首位發現' : '首位发现'}
              </div>
            </div>
          </div>
        </div>

        {/* Collection Progress Bar */}
        <div className="relative mt-4">
          <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-[#526277]">
            <span>
              {isTw ? '圖鑑探索進度' : '图鉴探索进度'} ({collectedCards.length} /{' '}
              {totalQuestionsCount})
            </span>
            <span className="text-[#0284C7]">{progressPercent}%</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-[#EFE4CA]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#2EC4B6] to-[#FFB703] transition-all duration-500"
              style={{ width: `${Math.max(progressPercent, 6)}%` }}
            />
          </div>
        </div>
      </div>

      {/* LAYER 1: Dynamic Spotlight Shelf (Related to last question + Due Review + Shuffle) */}
      {dynamicSpotlight.length > 0 && (
        <div className="storybook-card bg-gradient-to-r from-[#EFF8FF] via-[#FFFDF7] to-[#ECFDF5] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#FFB703]" />
              <h2 className="text-base sm:text-lg font-black text-[#1E293B]">
                {isTw
                  ? '為你翻開這一頁 · 相關興趣與時光寶藏'
                  : '为你翻开这一页 · 相关兴趣与时光宝藏'}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleReshuffle}
              className="btn-squishy btn-squishy-amber min-h-[42px] px-3.5 py-1.5 text-xs sm:text-sm"
              data-testid="museum-reshuffle-btn"
            >
              <Dices className="h-4 w-4" />
              <span>{isTw ? '換一批驚喜' : '换一批惊喜'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {dynamicSpotlight.map(({ item, reason }) => {
              const { card } = item;
              const theme = THEME_MAP[card.theme];
              const artUrl =
                card.imageUrl ||
                getCardArtDataUrl(card.illustrationKey, card.theme, card.customSvg, card.id);
              const badgeText =
                reason === 'related'
                  ? isTw
                    ? '🔗 和你剛問的好相關'
                    : '🔗 和你刚问的好相关'
                  : reason === 'review'
                    ? isTw
                      ? '⏰ 該複習囉！'
                      : '⏰ 该复习啦！'
                    : isTw
                      ? '🎁 時光寶藏重逢'
                      : '🎁 时光宝藏重逢';

              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onSelectCard(card)}
                  className="group flex items-center gap-3 rounded-2xl border-2 border-[#E8DFC8] bg-[#FFFDF7] p-2.5 text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
                >
                  <img
                    src={artUrl}
                    alt={t(card.questionZh, locale)}
                    className="h-16 w-20 shrink-0 rounded-xl object-cover border border-[#EFE4CA]"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <span
                      className="inline-block rounded-full px-2 py-0.5 text-[11px] font-black"
                      style={{
                        backgroundColor: theme.bgColor,
                        color: theme.color,
                      }}
                    >
                      {badgeText}
                    </span>
                    <div className="line-clamp-2 text-sm font-black text-[#1E293B] leading-snug">
                      {t(card.questionZh, locale)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* LAYER 2: Scope Switch (Collected vs Full 500+ Encyclopedia) + Theme Tabs + Smart Sort + Search */}
      <div className="space-y-3">
        {/* Scope Switch: My Collected vs Full 500+ Encyclopedia */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-2xl bg-[#FFF7E6] border-2 border-[#EFE4CA] p-1">
            <button
              type="button"
              onClick={() => setLibraryScope('encyclopedia')}
              className={`min-h-[44px] px-4 rounded-xl text-sm sm:text-base font-black transition-all cursor-pointer ${
                libraryScope === 'encyclopedia'
                  ? 'bg-[#38BDF8] text-white shadow-[0_3px_0_#0284C7]'
                  : 'text-[#526277] hover:text-[#1E293B]'
              }`}
              data-testid="museum-scope-encyclopedia"
            >
              🌍 {isTw ? `全部百科大圖鑑 (${allQuestions.length} 題)` : `全部百科大图鉴 (${allQuestions.length} 题)`}
            </button>
            <button
              type="button"
              onClick={() => setLibraryScope('collected')}
              className={`min-h-[44px] px-4 rounded-xl text-sm sm:text-base font-black transition-all cursor-pointer ${
                libraryScope === 'collected'
                  ? 'bg-[#2EC4B6] text-white shadow-[0_3px_0_#169C8F]'
                  : 'text-[#526277] hover:text-[#1E293B]'
              }`}
              data-testid="museum-scope-collected"
            >
              🎒 {isTw ? `我的已收集 (${collectedCards.length})` : `我的已收集 (${collectedCards.length})`}
            </button>
          </div>
        </div>

        {/* Theme Filter Tabs */}
        <div
          className="no-scrollbar flex items-center gap-2.5 overflow-x-auto pb-1"
          role="tablist"
          aria-label={isTw ? '圖鑑主題分類' : '图鉴主题分类'}
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedTheme === 'all'}
            onClick={() => setSelectedTheme('all')}
            className={`btn-squishy min-h-[50px] shrink-0 px-4 py-2 text-sm sm:text-base ${
              selectedTheme === 'all' ? 'btn-squishy-sky' : 'btn-squishy-paper'
            }`}
          >
            <span>🌈</span>
            <span>{copy.museumAllThemes}</span>
            <span className="rounded-full bg-black/10 px-2 py-0.5 text-xs font-black">
              {accessibleCards.length}
            </span>
          </button>

          {THEMES.map((theme) => {
            const stat = themeStats[theme.id];
            const isActive = selectedTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedTheme(theme.id)}
                className={`btn-squishy min-h-[50px] shrink-0 px-4 py-2 text-sm sm:text-base ${
                  isActive ? 'btn-squishy-amber' : 'btn-squishy-paper'
                }`}
              >
                <span>{theme.emoji}</span>
                <span>{t(theme.label, locale)}</span>
                <span className="rounded-full bg-black/10 px-2 py-0.5 text-xs font-black">
                  {stat.total}
                </span>
              </button>
            );
          })}
        </div>

        {/* Smart Sort Bar + Compact Search */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5">
            {(
              [
                { id: 'smart', label: isTw ? '✨ 智慧推薦' : '✨ 智慧推荐' },
                { id: 'shuffle', label: isTw ? '🎲 隨機洗牌' : '🎲 随机洗牌' },
                { id: 'recent', label: isTw ? '🕒 最新收集' : '🕒 最新收集' },
                { id: 'unmastered', label: isTw ? '⭐ 待複習優先' : '⭐ 待复习优先' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  if (opt.id === 'shuffle' && sortMode === 'shuffle') {
                    handleReshuffle();
                  } else {
                    setSortMode(opt.id);
                  }
                }}
                className={`min-h-[42px] shrink-0 rounded-full border-2 px-3.5 py-1.5 text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                  sortMode === opt.id
                    ? 'border-[#0284C7] bg-[#EFF8FF] text-[#0369A1]'
                    : 'border-[#E8DFC8] bg-[#FFFDF7] text-[#526277] hover:text-[#1E293B]'
                }`}
                data-testid={`sort-mode-${opt.id}`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Mini Search Input */}
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A99AD]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isTw ? '搜尋已收集的問題...' : '搜索已收集的问题...'}
              className="min-h-[44px] w-full rounded-full border-2 border-[#E8DFC8] bg-[#FFFDF7] pl-10 pr-9 text-sm font-bold text-[#1E293B] placeholder:text-[#8A99AD] focus:border-[#38BDF8] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A99AD] hover:text-[#1E293B] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* LAYER 3: Paged Sticker-book Card Grid (6 cards per page) */}
      {pagedCards.length === 0 ? (
        <div className="storybook-card flex flex-col items-center justify-center bg-[#FFFDF7] px-6 py-14 text-center">
          <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-[#EFF8FF] text-4xl">
            🔍
          </div>
          <h2 className="text-xl font-black text-[#1E293B]">
            {searchQuery
              ? isTw
                ? '找不到符合關鍵字的圖卡'
                : '找不到符合关键字的图卡'
              : copy.museumEmptyTitle}
          </h2>
          <p className="mt-2 max-w-md text-base font-semibold text-[#526277]">
            {searchQuery
              ? isTw
                ? '試著換個關鍵字，或回首頁直接問老師這個新問題吧！'
                : '试着换个关键字，或回首页直接问老师这个新问题吧！'
              : copy.museumEmptySub}
          </p>
          {onGoHome && (
            <button
              type="button"
              onClick={onGoHome}
              className="btn-squishy btn-squishy-coral mt-6 min-h-[56px] px-7 py-3 text-base"
            >
              <Compass className="h-5 w-5" />
              <span>{isTw ? '回首頁去發問' : '回首页去提问'}</span>
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {pagedCards.map(({ card, record }) => {
              const theme = THEME_MAP[card.theme];
              const tierContent = card.tiers[ageTier] ?? card.tiers['3-5'];
              const artUrl =
                card.imageUrl ||
                getCardArtDataUrl(
                  card.illustrationKey,
                  card.theme,
                  card.customSvg,
                  card.id,
                );
              const firstKeyword = tierContent.keywordsEn[0];
              const isConfirmingDelete = confirmDeleteId === card.id;

              return (
                <article
                  key={card.id}
                  className="storybook-card group flex flex-col overflow-hidden bg-[#FFFDF7] transition-transform duration-200 hover:-translate-y-1"
                >
                  {/* Clickable Visual & Bilingual Title */}
                  <button
                    type="button"
                    onClick={() => onSelectCard(card)}
                    className="flex flex-1 flex-col text-left focus:outline-none cursor-pointer"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#FFF7E6]">
                      <img
                        src={artUrl}
                        alt={t(card.questionZh, locale)}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        loading="lazy"
                      />

                      <span
                        className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-extrabold shadow-sm backdrop-blur-sm"
                        style={{
                          backgroundColor: `${theme.bgColor}EE`,
                          borderColor: theme.borderColor,
                          color: theme.color,
                        }}
                      >
                        <span>{theme.emoji}</span>
                        <span>{t(theme.label, locale)}</span>
                      </span>

                      {card.isFirstDiscoverer && (
                        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-[#D98A00]/40 bg-[#FFB703] px-2.5 py-1 text-xs font-black text-[#1E293B] shadow-sm">
                          <Crown className="h-3.5 w-3.5" />
                          <span>{isTw ? '首位發現家' : '首位发现家'}</span>
                        </span>
                      )}

                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#1E293B]/80 px-2.5 py-1 text-xs font-extrabold text-white backdrop-blur-sm">
                        <Volume2 className="h-3.5 w-3.5 text-[#FFB703]" />
                        <span>{isTw ? '重聽講解' : '重听讲解'}</span>
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-4 pb-3">
                      <h3 className="text-lg font-black leading-snug text-[#1E293B]">
                        {t(card.questionZh, locale)}
                      </h3>
                      <p className="mt-1 text-sm font-bold text-[#526277]">
                        {card.questionEn}
                      </p>

                      {firstKeyword && (
                        <div className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-xl bg-[#EFF8FF] px-3 py-1 text-xs font-extrabold text-[#0284C7]">
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>{firstKeyword.word}</span>
                          <span className="text-[#526277]">
                            · {t(firstKeyword.meaningZh, locale)}
                          </span>
                        </div>
                      )}
                    </div>
                  </button>

                  {/* Card Footer: Mastery Star + Safe Delete Button */}
                  <div className="flex items-center justify-between gap-2 border-t-2 border-[#F5ECD8] bg-[#FFFDF7] px-3.5 py-2.5">
                    {isConfirmingDelete && onDeleteCard ? (
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-xs font-black text-[#D94848]">
                          {card.isFirstDiscoverer
                            ? isTw
                              ? '確定刪除此發現？'
                              : '确定删除此发现？'
                            : isTw
                              ? '移出圖鑑？'
                              : '移出图鉴？'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[36px] rounded-xl border border-[#E8DFC8] bg-white px-2.5 text-xs font-extrabold text-[#526277] cursor-pointer"
                          >
                            {isTw ? '取消' : '取消'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteCard(card.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[36px] rounded-xl bg-[#FF6B6B] px-3 text-xs font-black text-white cursor-pointer"
                            data-testid={`confirm-delete-${card.id}`}
                          >
                            {isTw ? '刪除' : '删除'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onToggleMastered(card.id)}
                          aria-pressed={record.mastered}
                          className={`btn-squishy min-h-[44px] flex-1 px-3 py-1.5 text-sm ${
                            record.mastered ? 'btn-squishy-amber' : 'btn-squishy-paper'
                          }`}
                        >
                          <Star
                            className={`h-4 w-4 ${
                              record.mastered
                                ? 'fill-[#1E293B] text-[#1E293B]'
                                : 'text-[#D98A00]'
                            }`}
                          />
                          <span>
                            {record.mastered
                              ? copy.answerMasteredBtn
                              : copy.answerUnmasteredBtn}
                          </span>
                        </button>

                        {onDeleteCard && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(card.id)}
                            title={
                              card.isFirstDiscoverer
                                ? isTw
                                  ? '首位發現家刪除'
                                  : '首位发现家删除'
                                : isTw
                                  ? '移出圖鑑'
                                  : '移出图鉴'
                            }
                            aria-label={isTw ? '刪除卡片' : '删除卡片'}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#EFE4CA] bg-[#FFF7E6] text-[#8A99AD] hover:border-[#FF6B6B]/60 hover:text-[#D94848] cursor-pointer transition-colors"
                            data-testid={`delete-card-btn-${card.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Storybook Pagination Controls (prevents endless scroll even at 2,000+ cards!) */}
          <div
            className="storybook-card flex flex-wrap items-center justify-between gap-3 bg-[#FFFDF7] p-3.5 sm:p-4"
            data-testid="museum-pagination"
          >
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="btn-squishy btn-squishy-paper min-h-[50px] px-4 text-sm sm:text-base disabled:opacity-45"
            >
              <ChevronLeft className="h-5 w-5" />
              <span>{isTw ? '上一頁' : '上一页'}</span>
            </button>

            <div className="flex items-center gap-2.5">
              <span className="rounded-full bg-[#FFF7E6] border border-[#E8DFC8] px-4 py-1.5 text-sm font-black text-[#1E293B]">
                {isTw
                  ? `第 ${currentPage} / ${totalPages} 頁（共 ${sortedCards.length} 張）`
                  : `第 ${currentPage} / ${totalPages} 页（共 ${sortedCards.length} 张）`}
              </span>
              <button
                type="button"
                onClick={handleRandomPage}
                className="btn-squishy btn-squishy-mint min-h-[46px] px-3.5 text-xs sm:text-sm"
                data-testid="museum-random-page-btn"
              >
                <Dices className="h-4 w-4" />
                <span>{isTw ? '隨機翻一頁' : '随机翻一页'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="btn-squishy btn-squishy-paper min-h-[50px] px-4 text-sm sm:text-base disabled:opacity-45"
            >
              <span>{isTw ? '下一頁' : '下一页'}</span>
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </>
      )}

      {/* Free Tier 30-Card Limit Notice */}
      {!isPro && (
        <div className="storybook-card flex flex-col items-start justify-between gap-4 border-[#FFB703]/60 bg-gradient-to-r from-[#FFF7E6] via-[#FFFDF7] to-[#EFF8FF] p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFB703]/20 text-[#B45309]">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-[#1E293B] sm:text-lg">
                {lockedCount > 0
                  ? isTw
                    ? `還有 ${lockedCount} 張早期探索圖卡已妥善保存在雲端`
                    : `还有 ${lockedCount} 张早期探索图卡已妥善保存在云端`
                  : isTw
                    ? `免費版可隨時回顧最近 ${FREE_MUSEUM_LIMIT} 張圖卡`
                    : `免费版可随时回顾最近 ${FREE_MUSEUM_LIMIT} 张图卡`}
              </h3>
              <p className="mt-0.5 text-sm font-semibold text-[#526277]">
                {copy.museumFreeLimitNotice}
              </p>
            </div>
          </div>
          {onOpenParentGate && (
            <button
              type="button"
              onClick={onOpenParentGate}
              className="btn-squishy btn-squishy-amber min-h-[52px] shrink-0 px-5 py-2.5 text-sm sm:text-base"
            >
              <Sparkles className="h-4 w-4" />
              <span>{isTw ? '前往家長專區解鎖 Pro' : '前往家长专区解锁 Pro'}</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
};

export default MuseumView;
