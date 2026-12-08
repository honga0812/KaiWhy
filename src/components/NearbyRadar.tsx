import React, { useRef } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Globe2,
  MapPin,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { AGE_TIER_LABELS, getCopy, t, THEME_MAP } from '../data/i18n';
import type { NearbyResult } from '../hooks/useKaiWhyStore';
import { getCardArtDataUrl } from '../services/cardArtGenerator';
import type { AgeTier, Locale, QuestionCard } from '../types/kaiwhy';

export interface NearbyRadarProps {
  nearby: NearbyResult;
  locale: Locale;
  ageTier: AgeTier;
  collectedIds: Set<string>;
  onSelectCard: (card: QuestionCard) => void;
}

export const NearbyRadar: React.FC<NearbyRadarProps> = ({
  nearby,
  locale,
  ageTier,
  collectedIds,
  onSelectCard,
}) => {
  const copy = getCopy(locale);
  const displayAge = AGE_TIER_LABELS[ageTier].displayAge;
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const scrollByAmount = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <section aria-label={copy.nearbyTitle} className="space-y-4" data-testid="nearby-radar">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl sm:text-3xl font-black text-[#1E293B] flex items-center gap-2">
              <span className="relative flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#38BDF8] opacity-75" />
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-[#0284C7]" />
              </span>
              <span>{copy.nearbyTitle}</span>
            </h2>

            {/* Scope badge (automatically indicates region/global fallback) */}
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold border-2 ${
                nearby.isFallbackScope
                  ? 'bg-[#EFF8FF] border-[#38BDF8]/45 text-[#0369A1]'
                  : 'bg-[#ECFDF5] border-[#2EC4B6]/45 text-[#169C8F]'
              }`}
            >
              {nearby.isFallbackScope ? (
                <Globe2 className="w-3.5 h-3.5" />
              ) : (
                <MapPin className="w-3.5 h-3.5" />
              )}
              <span>{t(nearby.scopeLabel, locale)}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold text-[#526277]">
            <span>{copy.nearbySubtitle}</span>
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#169C8F] bg-[#ECFDF5] px-2.5 py-0.5 rounded-full border border-[#2EC4B6]/35">
              <ShieldCheck className="w-3.5 h-3.5" />
              {copy.nearbyPrivacyNote}
            </span>
          </div>
        </div>

        {/* Desktop Carousel Arrows */}
        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollByAmount(-320)}
            className="w-11 h-11 rounded-2xl bg-[#FFFDF7] border-2 border-[#E8DFC8] text-[#1E293B] hover:bg-[#FFF7E6] flex items-center justify-center cursor-pointer transition-colors"
            aria-label={locale === 'zh-TW' ? '往左滑動' : '向左滑动'}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(320)}
            className="w-11 h-11 rounded-2xl bg-[#FFFDF7] border-2 border-[#E8DFC8] text-[#1E293B] hover:bg-[#FFF7E6] flex items-center justify-center cursor-pointer transition-colors"
            aria-label={locale === 'zh-TW' ? '往右滑動' : '向右滑动'}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Horizontal Card Carousel */}
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto no-scrollbar pb-3 pt-1 snap-x snap-mandatory -mx-1 px-1"
      >
        {nearby.cards.map((card) => {
          const theme = THEME_MAP[card.theme];
          const artUrl =
            card.imageUrl ||
            getCardArtDataUrl(
              card.illustrationKey,
              card.theme,
              card.customSvg,
              card.id,
            );
          const isCollected = collectedIds.has(card.id);
          const cityLabel = t(card.cityName, locale);
          const anonymousBadgeText =
            locale === 'zh-TW'
              ? `${cityLabel} · ${card.cityCount} 位 ${displayAge} 歲小朋友今天也問了`
              : `${cityLabel} · ${card.cityCount} 位 ${displayAge} 岁小朋友今天也问了`;

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectCard(card)}
              className="group snap-start shrink-0 w-[272px] sm:w-[292px] text-left storybook-card p-3.5 flex flex-col gap-3 hover:-translate-y-1 transition-transform duration-200 focus:outline-none focus:ring-4 focus:ring-[#38BDF8]/40 cursor-pointer"
              data-testid={`nearby-card-${card.id}`}
            >
              {/* Storybook Art Thumbnail */}
              <div className="relative w-full aspect-[400/245] rounded-[20px] overflow-hidden border-2 border-[#F0E6CE]">
                <img
                  src={artUrl}
                  alt={t(card.questionZh, locale)}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {/* Theme Pill */}
                <span
                  className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full text-xs font-extrabold border shadow-xs"
                  style={{
                    backgroundColor: theme.bgColor,
                    borderColor: theme.borderColor,
                    color: theme.color,
                  }}
                >
                  {theme.emoji} {t(theme.shortLabel, locale)}
                </span>

                {/* Collected Badge */}
                {isCollected && (
                  <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#2EC4B6] text-white text-xs font-black shadow-xs">
                    <Check className="w-3 h-3 stroke-[3]" />
                    {locale === 'zh-TW' ? '已收' : '已收'}
                  </span>
                )}
              </div>

              {/* Anonymous City Social Resonance Pill (Zero GPS / Zero PII) */}
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#EFF8FF] text-[#0369A1] text-xs font-extrabold leading-snug">
                <MapPin className="w-3.5 h-3.5 shrink-0 text-[#0284C7]" />
                <span className="truncate">{anonymousBadgeText}</span>
              </div>

              {/* Question Text */}
              <div className="flex-1 flex flex-col justify-between gap-2 px-0.5">
                <h3 className="text-lg font-black text-[#1E293B] leading-snug line-clamp-2">
                  {t(card.questionZh, locale)}
                </h3>
                <div className="flex items-center justify-between text-xs font-extrabold text-[#526277] pt-1">
                  <span className="truncate max-w-[170px] text-[#0284C7]/85">
                    {card.questionEn}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#FF6B6B] shrink-0">
                    <Volume2 className="w-4 h-4" />
                    {locale === 'zh-TW' ? '聽講解' : '听讲解'}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
