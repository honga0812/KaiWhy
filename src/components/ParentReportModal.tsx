import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Copy,
  Crown,
  FlaskConical,
  MessageCircleHeart,
  Mic,
  Palette,
  RefreshCw,
  Share2,
  Sparkles,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import {
  AGE_TIER_LABELS,
  getCopy,
  THEME_MAP,
  THEMES,
  t,
  type ThemeMeta,
} from '../data/i18n';
import type { CollectedCardItem } from '../hooks/useKaiWhyStore';
import { getCardArtDataUrl } from '../services/cardArtGenerator';
import { speechService } from '../services/speechService';
import type { QuestionCard, ThemeId, UserProfile } from '../types/kaiwhy';

export interface ParentReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  collectedCards: CollectedCardItem[];
  allQuestions: QuestionCard[];
  masteredCount: number;
  onTogglePro?: () => void;
}

interface VocabEntry {
  word: string;
  phonetic: string;
  meaning: string;
}

/** Simple 6-axis hexagonal SVG radar chart for the 6 curiosity themes */
const InterestRadarChart: React.FC<{
  counts: Record<ThemeId, number>;
  locale: UserProfile['locale'];
}> = ({ counts, locale }) => {
  const cx = 130;
  const cy = 120;
  const maxR = 76;
  const maxVal = Math.max(2, ...Object.values(counts));

  const getPoint = (idx: number, ratio: number) => {
    const angle = (Math.PI * 2 * idx) / THEMES.length - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const rings = [0.33, 0.66, 1];
  const dataPoints = THEMES.map((theme, idx) => {
    const count = counts[theme.id] ?? 0;
    const ratio = Math.max(0.18, count / maxVal);
    return getPoint(idx, ratio);
  });
  const polygonStr = dataPoints
    .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(' ');

  return (
    <svg
      viewBox="0 0 260 240"
      className="mx-auto h-56 w-56 shrink-0"
      role="img"
      aria-label={locale === 'zh-TW' ? '六大主題興趣雷達圖' : '六大主题兴趣雷达图'}
    >
      {/* Concentric Hexagons */}
      {rings.map((ring) => {
        const pts = THEMES.map((_, idx) => {
          const p = getPoint(idx, ring);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        }).join(' ');
        return (
          <polygon
            key={ring}
            points={pts}
            fill={ring === 1 ? '#FFFDF7' : 'none'}
            stroke="#E5DCC5"
            strokeWidth="1.5"
          />
        );
      })}

      {/* Axis Lines */}
      {THEMES.map((theme, idx) => {
        const edge = getPoint(idx, 1);
        const labelPos = getPoint(idx, 1.24);
        return (
          <g key={theme.id}>
            <line
              x1={cx}
              y1={cy}
              x2={edge.x}
              y2={edge.y}
              stroke="#E5DCC5"
              strokeWidth="1.2"
            />
            <text
              x={labelPos.x}
              y={labelPos.y + 4}
              textAnchor="middle"
              fontSize="12"
              fontWeight="800"
              fill="#1E293B"
            >
              {theme.emoji} {t(theme.shortLabel, locale)}
            </text>
          </g>
        );
      })}

      {/* Data Polygon */}
      <polygon
        points={polygonStr}
        fill="rgba(56, 189, 248, 0.28)"
        stroke="#0284C7"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Data Dots */}
      {dataPoints.map((pt, idx) => (
        <circle
          key={THEMES[idx].id}
          cx={pt.x}
          cy={pt.y}
          r="4.5"
          fill={THEMES[idx].color}
          stroke="#FFFDF7"
          strokeWidth="2"
        />
      ))}
    </svg>
  );
};

export const ParentReportModal: React.FC<ParentReportModalProps> = ({
  isOpen,
  onClose,
  profile,
  collectedCards,
  allQuestions,
  masteredCount,
}) => {
  const { locale, ageTier, childName, city, isPro, stars } = profile;
  const copy = getCopy(locale);

  const [speakingWord, setSpeakingWord] = useState<string | null>(null);
  const [posterIndex, setPosterIndex] = useState(0);
  const [showPosterPreview, setShowPosterPreview] = useState(true);
  const [copiedPoster, setCopiedPoster] = useState(false);

  const themeBreakdown = useMemo(() => {
    const counts: Record<ThemeId, number> = {
      animals: 0,
      space: 0,
      body: 0,
      nature: 0,
      life: 0,
      wonder: 0,
    };
    for (const item of collectedCards) {
      counts[item.card.theme] = (counts[item.card.theme] ?? 0) + 1;
    }

    const total = Math.max(1, collectedCards.length);
    const items = THEMES.map((theme) => ({
      theme,
      count: counts[theme.id],
      percent: Math.round((counts[theme.id] / total) * 100),
    })).sort((a, b) => b.count - a.count);

    return { counts, items, topTheme: items[0]?.theme ?? THEMES[0] };
  }, [collectedCards]);

  const [activeWeekendThemeId, setActiveWeekendThemeId] =
    useState<ThemeId | null>(null);

  const weekendTheme: ThemeMeta = activeWeekendThemeId
    ? THEME_MAP[activeWeekendThemeId]
    : themeBreakdown.topTheme;

  const vocabList: VocabEntry[] = useMemo(() => {
    const sourceCards =
      collectedCards.length > 0
        ? collectedCards.map((item) => item.card)
        : allQuestions.slice(0, 4);

    const seen = new Set<string>();
    const list: VocabEntry[] = [];
    for (const card of sourceCards) {
      const tier = card.tiers[ageTier] ?? card.tiers['3-5'];
      for (const kw of tier.keywordsEn) {
        const key = kw.word.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          list.push({
            word: kw.word,
            phonetic: kw.phonetic,
            meaning: t(kw.meaningZh, locale),
          });
        }
      }
    }
    return list.slice(0, 12);
  }, [collectedCards, allQuestions, ageTier, locale]);

  // Poster candidate cards: prioritize First Discoverer cards, then collected cards, then seed fallback
  const posterCandidates = useMemo(() => {
    const collected = collectedCards.map((item) => item.card);
    const sorted = [...collected].sort((a, b) => {
      const aFirst = a.isFirstDiscoverer ? 1 : 0;
      const bFirst = b.isFirstDiscoverer ? 1 : 0;
      return bFirst - aFirst;
    });
    return sorted.length > 0 ? sorted : allQuestions.slice(0, 3);
  }, [collectedCards, allQuestions]);

  const posterCard =
    posterCandidates[posterIndex % Math.max(1, posterCandidates.length)] ??
    allQuestions[0];

  if (!isOpen) return null;

  const handleSpeakWord = (word: string) => {
    setSpeakingWord(word);
    speechService.speak(word, {
      lang: 'en-US',
      rate: 0.85,
      pitch: 1.02,
      onEnd: () => setSpeakingWord(null),
      onError: () => setSpeakingWord(null),
    });
  };

  const handleCopyShareText = () => {
    if (!posterCard) return;
    const tier = posterCard.tiers[ageTier] ?? posterCard.tiers['3-5'];
    const kw = tier.keywordsEn[0];
    const ageNum = AGE_TIER_LABELS[ageTier].displayAge;
    const shareText =
      locale === 'zh-TW'
        ? `【${copy.parentPosterTitle}】\n${ageNum} 歲的${childName}今天問了：「${t(posterCard.questionZh, locale)}」\n英文小關鍵詞：${kw ? `${kw.word} (${t(kw.meaningZh, locale)})` : posterCard.questionEn}\n—— 來自 KaiWhy 好奇心博物館 ✨`
        : `【${copy.parentPosterTitle}】\n${ageNum} 岁的${childName}今天问了：“${t(posterCard.questionZh, locale)}”\n英文小关键词：${kw ? `${kw.word} (${t(kw.meaningZh, locale)})` : posterCard.questionEn}\n—— 来自 KaiWhy 好奇心博物馆 ✨`;

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(shareText).catch(() => {});
    }
    setCopiedPoster(true);
    window.setTimeout(() => setCopiedPoster(false), 2200);
  };

  const ageMeta = AGE_TIER_LABELS[ageTier];
  const posterArtUrl = posterCard
    ? getCardArtDataUrl(
        posterCard.illustrationKey,
        posterCard.theme,
        posterCard.customSvg,
        posterCard.id,
      )
    : '';
  const posterKeyword = posterCard
    ? (posterCard.tiers[ageTier] ?? posterCard.tiers['3-5']).keywordsEn[0]
    : null;

  const kaiApps = [
    {
      name: 'Kai_Drew',
      icon: Palette,
      color: '#FF6B6B',
      bg: '#FFF0F2',
      border: '#FFC2CA',
      action:
        locale === 'zh-TW'
          ? `畫出「${t(weekendTheme.shortLabel, locale)}」小繪本`
          : `画出“${t(weekendTheme.shortLabel, locale)}”小绘本`,
    },
    {
      name: 'Kai_Story',
      icon: BookOpen,
      color: '#0284C7',
      bg: '#EFF8FF',
      border: '#BAE6FD',
      action:
        locale === 'zh-TW'
          ? `聽一段${t(weekendTheme.shortLabel, locale)}主題故事`
          : `听一段${t(weekendTheme.shortLabel, locale)}主题故事`,
    },
    {
      name: 'Kai_Speak',
      icon: Mic,
      color: '#169C8F',
      bg: '#ECFDF5',
      border: '#A7F3D0',
      action:
        locale === 'zh-TW'
          ? `跟讀 ${posterKeyword?.word ?? 'English'} 小對話`
          : `跟读 ${posterKeyword?.word ?? 'English'} 小对话`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/60 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={copy.parentReportTitle}
    >
      <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-[32px] border-2 border-[#E8DFC8] bg-[#FFFDF7] shadow-2xl">
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#EFE6D2] bg-[#FFFDF7]/95 px-5 py-4 backdrop-blur-sm sm:px-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF8FF] px-3 py-0.5 text-xs font-extrabold text-[#0284C7]">
                <Award className="h-3.5 w-3.5" />
                <span>
                  {childName} · {t(ageMeta.label, locale)}
                </span>
              </span>
              <span className="rounded-full bg-[#FFF7E6] px-2.5 py-0.5 text-xs font-bold text-[#9A5B00]">
                {city}
              </span>
              <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-bold text-[#169C8F]">
                {isPro ? copy.proBadge : copy.freeBadge}
              </span>
            </div>
            <h2 className="mt-1 text-2xl font-black text-[#1E293B] sm:text-3xl">
              {copy.parentReportTitle}
            </h2>
            <p className="text-sm font-medium text-[#526277]">
              {copy.parentReportSubtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#E8DFC8] bg-[#FFF7E6] text-[#1E293B] transition hover:bg-[#FFEBB8]"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-7">
          {/* Top Metrics Summary */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <div className="rounded-2xl border-2 border-[#BAE6FD] bg-[#EFF8FF] p-4 text-center">
              <p className="text-xs font-bold text-[#0284C7] sm:text-sm">
                {locale === 'zh-TW' ? '收集好奇卡片' : '收集好奇卡片'}
              </p>
              <p className="mt-1 text-2xl font-black text-[#1E293B] sm:text-3xl">
                {collectedCards.length}
              </p>
            </div>
            <div className="rounded-2xl border-2 border-[#FFE08A] bg-[#FFF7E6] p-4 text-center">
              <p className="text-xs font-bold text-[#9A5B00] sm:text-sm">
                {locale === 'zh-TW' ? '已掌握知識點' : '已掌握知识点'}
              </p>
              <p className="mt-1 text-2xl font-black text-[#1E293B] sm:text-3xl">
                {masteredCount}
              </p>
            </div>
            <div className="rounded-2xl border-2 border-[#A7F3D0] bg-[#ECFDF5] p-4 text-center">
              <p className="text-xs font-bold text-[#169C8F] sm:text-sm">
                {copy.starsLabel}
              </p>
              <p className="mt-1 flex items-center justify-center gap-1 text-2xl font-black text-[#1E293B] sm:text-3xl">
                <Star className="h-6 w-6 fill-[#FFB703] text-[#D98A00]" />
                <span>{stars}</span>
              </p>
            </div>
          </div>

          {/* Section 1: Interest Radar + Bar Breakdown */}
          <div className="storybook-card p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-black text-[#1E293B]">
                {copy.parentInterestRadar}
              </h3>
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-sm font-extrabold"
                style={{
                  backgroundColor: themeBreakdown.topTheme.bgColor,
                  color: themeBreakdown.topTheme.color,
                  border: `1.5px solid ${themeBreakdown.topTheme.borderColor}`,
                }}
              >
                <span>{themeBreakdown.topTheme.emoji}</span>
                <span>
                  {locale === 'zh-TW' ? '本週最著迷：' : '本周最着迷：'}
                  {t(themeBreakdown.topTheme.label, locale)}
                </span>
              </span>
            </div>

            <div className="flex flex-col items-center gap-6 md:flex-row">
              <InterestRadarChart
                counts={themeBreakdown.counts}
                locale={locale}
              />

              <div className="w-full flex-1 space-y-3">
                {themeBreakdown.items.map(({ theme, count, percent }) => (
                  <div key={theme.id} className="space-y-1">
                    <div className="flex items-center justify-between text-sm font-extrabold">
                      <span className="inline-flex items-center gap-1.5 text-[#1E293B]">
                        <span>{theme.emoji}</span>
                        <span>{t(theme.label, locale)}</span>
                      </span>
                      <span style={{ color: theme.color }}>
                        {count} {locale === 'zh-TW' ? '張' : '张'} ({percent}%)
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-[#F3ECE0]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(percent, count > 0 ? 10 : 3)}%`,
                          background: theme.accentGradient,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 2: English Vocabulary Encountered */}
          <div className="storybook-card p-5">
            <div className="mb-3.5 flex items-center justify-between">
              <h3 className="text-xl font-black text-[#1E293B]">
                {copy.parentVocabList}
              </h3>
              <span className="text-xs font-bold text-[#526277]">
                {locale === 'zh-TW'
                  ? '輕點單字聽自然發音'
                  : '轻点单词听自然发音'}
              </span>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {vocabList.map((kw) => {
                const isSpeaking = speakingWord === kw.word;
                return (
                  <button
                    key={kw.word}
                    type="button"
                    onClick={() => handleSpeakWord(kw.word)}
                    className={`inline-flex min-h-[52px] items-center gap-2 rounded-2xl border-2 px-4 py-2 text-left transition ${
                      isSpeaking
                        ? 'border-[#38BDF8] bg-[#EFF8FF] shadow-md'
                        : 'border-[#E8DFC8] bg-[#FFFDF7] hover:border-[#38BDF8] hover:bg-[#EFF8FF]/60'
                    }`}
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#38BDF8]/15 text-[#0284C7]">
                      <Volume2
                        className={`h-4 w-4 ${isSpeaking ? 'animate-pulse' : ''}`}
                      />
                    </span>
                    <div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-base font-black text-[#1E293B]">
                          {kw.word}
                        </span>
                        <span className="text-xs font-medium text-[#526277]">
                          {kw.phonetic}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#0284C7]">
                        {kw.meaning}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 3: Dynamic Weekend Dinner Topic + 5-Min Family Experiment */}
          <div
            className="rounded-[28px] border-2 p-5 shadow-sm"
            style={{
              backgroundColor: weekendTheme.bgColor,
              borderColor: weekendTheme.borderColor,
            }}
          >
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-xl font-black text-[#1E293B]">
                <MessageCircleHeart
                  className="h-6 w-6"
                  style={{ color: weekendTheme.color }}
                />
                <span>{copy.parentWeekendTitle}</span>
              </h3>

              {/* Theme Switcher Pills so parents can explore ideas for other themes too */}
              <div className="flex flex-wrap gap-1.5">
                {THEMES.map((th) => {
                  const active = th.id === weekendTheme.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => setActiveWeekendThemeId(th.id)}
                      title={t(th.label, locale)}
                      className={`flex h-9 w-9 items-center justify-center rounded-full text-base transition ${
                        active
                          ? 'scale-110 bg-white shadow-md ring-2 ring-[#1E293B]/20'
                          : 'bg-white/60 opacity-75 hover:opacity-100'
                      }`}
                    >
                      {th.emoji}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              <div className="rounded-2xl bg-[#FFFDF7] p-4 shadow-sm">
                <p
                  className="text-xs font-black uppercase tracking-wide"
                  style={{ color: weekendTheme.color }}
                >
                  {locale === 'zh-TW'
                    ? '🍽️ 週末餐桌延伸話題'
                    : '🍽️ 周末餐桌延伸话题'}
                </p>
                <p className="mt-2 text-base font-bold leading-relaxed text-[#1E293B]">
                  {t(weekendTheme.weekendTopic, locale)}
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFFDF7] p-4 shadow-sm">
                <p
                  className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wide"
                  style={{ color: weekendTheme.color }}
                >
                  <FlaskConical className="h-4 w-4" />
                  <span>
                    {locale === 'zh-TW'
                      ? '5 分鐘家庭小實驗'
                      : '5 分钟家庭小实验'}
                  </span>
                </p>
                <p className="mt-2 text-base font-bold leading-relaxed text-[#1E293B]">
                  {t(weekendTheme.weekendExperiment, locale)}
                </p>
              </div>
            </div>
          </div>

          {/* Section 4: Shareable Golden Quote Poster Preview */}
          {posterCard && (
            <div className="storybook-card p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 text-xl font-black text-[#1E293B]">
                  <Share2 className="h-5 w-5 text-[#FF6B6B]" />
                  <span>{copy.parentPosterBtn}</span>
                </h3>

                <div className="flex items-center gap-2">
                  {posterCandidates.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setPosterIndex((i) => (i + 1) % posterCandidates.length)
                      }
                      className="btn-squishy btn-squishy-paper min-h-[44px] rounded-xl px-3.5 text-sm"
                    >
                      <RefreshCw className="h-4 w-4" />
                      <span>
                        {locale === 'zh-TW' ? '換一張金句' : '换一张金句'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowPosterPreview((v) => !v)}
                    className="btn-squishy btn-squishy-amber min-h-[44px] rounded-xl px-4 text-sm"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>
                      {showPosterPreview
                        ? locale === 'zh-TW'
                          ? '收起預覽'
                          : '收起预览'
                        : copy.parentPosterBtn}
                    </span>
                  </button>
                </div>
              </div>

              {showPosterPreview && (
                <div className="mx-auto max-w-md overflow-hidden rounded-[28px] border-2 border-[#FFE08A] bg-gradient-to-b from-[#FFF7E6] via-[#FFFDF7] to-[#EFF8FF] p-5 shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#FFB703]/25 px-3 py-1 text-xs font-black text-[#9A5B00]">
                      ✨ {copy.parentPosterTitle}
                    </span>
                    {posterCard.isFirstDiscoverer && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFB703] px-2.5 py-1 text-xs font-black text-[#1E293B]">
                        <Crown className="h-3.5 w-3.5" />
                        <span>
                          {locale === 'zh-TW' ? '首位發現家' : '首位发现家'}
                        </span>
                      </span>
                    )}
                  </div>

                  <div className="mt-3.5 overflow-hidden rounded-2xl border-2 border-[#F0E6CE] bg-white">
                    <img
                      src={posterArtUrl}
                      alt={t(posterCard.questionZh, locale)}
                      className="aspect-[400/240] w-full object-cover"
                    />
                  </div>

                  <blockquote className="mt-4 text-center">
                    <p className="text-2xl font-black leading-snug text-[#1E293B]">
                      「{t(posterCard.questionZh, locale)}」
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#526277]">
                      {posterCard.questionEn}
                    </p>
                  </blockquote>

                  {posterKeyword && (
                    <div className="mt-3.5 flex justify-center">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF8FF] px-3.5 py-1 text-xs font-extrabold text-[#0284C7]">
                        <span>{posterKeyword.word}</span>
                        <span className="text-[#526277]">
                          {posterKeyword.phonetic}
                        </span>
                        <span>· {t(posterKeyword.meaningZh, locale)}</span>
                      </span>
                    </div>
                  )}

                  <div className="mt-4 flex items-center justify-between border-t border-[#EFE4CA] pt-3.5 text-xs font-bold text-[#526277]">
                    <div>
                      <p className="font-black text-[#1E293B]">
                        {ageMeta.displayAge}
                        {locale === 'zh-TW' ? ' 歲的 ' : ' 岁的 '}
                        {childName} · {city}
                      </p>
                      <p>KaiWhy · {copy.tagline}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyShareText}
                      className="btn-squishy btn-squishy-sky min-h-[44px] rounded-xl px-3.5 text-xs"
                    >
                      {copiedPoster ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>
                            {locale === 'zh-TW' ? '已複製文案' : '已复制文案'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          <span>
                            {locale === 'zh-TW' ? '複製分享文案' : '复制分享文案'}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Section 5: Kai Series Cross-App Ecosystem Badges */}
          <div className="rounded-[26px] border-2 border-[#EFE6D2] bg-[#FFFDF7] p-5">
            <h3 className="mb-3 text-base font-black text-[#1E293B]">
              {copy.parentKaiEcosystem}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {kaiApps.map((app) => {
                const Icon = app.icon;
                return (
                  <div
                    key={app.name}
                    className="flex items-center gap-3 rounded-2xl border-2 p-3.5"
                    style={{
                      backgroundColor: app.bg,
                      borderColor: app.border,
                    }}
                  >
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm"
                      style={{ color: app.color }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-[#1E293B]">
                        {app.name}
                      </p>
                      <p className="truncate text-xs font-bold text-[#526277]">
                        {app.action}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParentReportModal;
