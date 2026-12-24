import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Dices,
  EyeOff,
  Loader2,
  Mic,
  Moon,
  Pause,
  Play,
  Radio,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { getCopy, THEME_MAP, t } from '../data/i18n';
import {
  fetchNeuralTtsUrl,
  generateBedtimeRadioShow,
  type BedtimeRadioEpisode,
} from '../services/aiBackendClient';
import { getCardArtDataUrl } from '../services/cardArtGenerator';
import { speechService } from '../services/speechService';
import type { QuestionCard, UserProfile } from '../types/kaiwhy';

export interface BedtimeRadioModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  playlist: QuestionCard[];
  onOpenParentGate?: () => void;
  onRefreshEpisode?: () => void;
}

const TIMER_OPTIONS = [5, 10, 15] as const;

const TWINKLE_STARS = [
  { top: '8%', left: '12%', size: 6, delay: '0s' },
  { top: '16%', left: '78%', size: 8, delay: '0.8s' },
  { top: '24%', left: '28%', size: 5, delay: '1.4s' },
  { top: '12%', left: '54%', size: 7, delay: '0.4s' },
  { top: '34%', left: '88%', size: 6, delay: '1.9s' },
  { top: '42%', left: '8%', size: 7, delay: '1.1s' },
  { top: '65%', left: '92%', size: 5, delay: '0.6s' },
  { top: '76%', left: '14%', size: 6, delay: '1.6s' },
];

function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const BedtimeRadioModal: React.FC<BedtimeRadioModalProps> = ({
  isOpen,
  onClose,
  profile,
  playlist,
  onRefreshEpisode,
}) => {
  const { locale, ageTier, isPro, childName } = profile;
  const isTw = locale === 'zh-TW';
  const copy = getCopy(locale);

  const episodeCards = useMemo(() => playlist.slice(0, 3), [playlist]);
  const playlistKey = useMemo(
    () => episodeCards.map((c) => c.id).join('|'),
    [episodeCards],
  );

  const [episode, setEpisode] = useState<BedtimeRadioEpisode | null>(null);
  const [currentSegIndex, setCurrentSegIndex] = useState(0);
  const [isPreparing, setIsPreparing] = useState(false);
  const [preparingPhase, setPreparingPhase] = useState<'script' | 'audio'>('script');
  const [isPlaying, setIsPlaying] = useState(false);
  const [episodeFinished, setEpisodeFinished] = useState(false);
  const [timerMinutes, setTimerMinutes] = useState<number>(10);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(10 * 60);
  const [eyeCareMode, setEyeCareMode] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);

  const isPlayingRef = useRef(false);
  const playbackSessionRef = useRef(0);
  const nextSegTimeoutRef = useRef<number | null>(null);

  const clearPendingAdvance = useCallback(() => {
    if (nextSegTimeoutRef.current !== null) {
      window.clearTimeout(nextSegTimeoutRef.current);
      nextSegTimeoutRef.current = null;
    }
  }, []);

  const stopPlayback = useCallback(() => {
    playbackSessionRef.current += 1;
    clearPendingAdvance();
    isPlayingRef.current = false;
    setIsPlaying(false);
    setIsPreparing(false);
    speechService.stop();
  }, [clearPendingAdvance]);

  // Reset cached episode when the 3-card playlist changes (e.g., user refreshed episode)
  useEffect(() => {
    stopPlayback();
    setEpisode(null);
    setCurrentSegIndex(0);
    setEpisodeFinished(false);
    setTimerFinished(false);
  }, [playlistKey, stopPlayback]);

  // Cleanup ONLY when modal closes (do NOT depend on timerMinutes so changing timer never stops audio!)
  useEffect(() => {
    if (!isOpen) {
      stopPlayback();
      setEyeCareMode(false);
      setTimerFinished(false);
      setEpisodeFinished(false);
      setCurrentSegIndex(0);
    }
  }, [isOpen, stopPlayback]);

  // Stop playback cleanly on unmount
  useEffect(() => {
    return () => {
      playbackSessionRef.current += 1;
      clearPendingAdvance();
      speechService.stop();
    };
  }, [clearPendingAdvance]);

  // Countdown sleep timer
  useEffect(() => {
    if (!isOpen || !isPlaying) return;
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          stopPlayback();
          setTimerFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isOpen, isPlaying, stopPlayback]);

  const playSegmentAt = useCallback(
    (ep: BedtimeRadioEpisode, segIndex: number, sessionId: number) => {
      const seg = ep.segments[segIndex];
      if (!seg || playbackSessionRef.current !== sessionId) {
        return;
      }

      clearPendingAdvance();
      setCurrentSegIndex(segIndex);
      setEpisodeFinished(false);
      setTimerFinished(false);
      isPlayingRef.current = true;
      setIsPreparing(true);
      setPreparingPhase('audio');

      // Immediately pre-warm the NEXT segment's neural TTS in the background for gap-free transitions!
      const nextSeg = ep.segments[segIndex + 1];
      if (nextSeg) {
        void fetchNeuralTtsUrl(nextSeg.script, locale, 'bedtime').catch(() => {});
      }

      speechService.speakBedtime(seg.script, {
        lang: locale,
        rate: 0.78,
        pitch: 0.94,
        onStart: () => {
          if (playbackSessionRef.current !== sessionId) return;
          setIsPreparing(false);
          setIsPlaying(true);
        },
        onEnd: () => {
          if (playbackSessionRef.current !== sessionId || !isPlayingRef.current) {
            return;
          }
          if (segIndex + 1 < ep.segments.length) {
            nextSegTimeoutRef.current = window.setTimeout(() => {
              if (playbackSessionRef.current !== sessionId || !isPlayingRef.current) {
                return;
              }
              playSegmentAt(ep, segIndex + 1, sessionId);
            }, 650);
          } else {
            isPlayingRef.current = false;
            setIsPlaying(false);
            setIsPreparing(false);
            setEpisodeFinished(true);
          }
        },
        onError: () => {
          if (playbackSessionRef.current !== sessionId) return;
          isPlayingRef.current = false;
          setIsPlaying(false);
          setIsPreparing(false);
        },
      });
    },
    [locale, clearPendingAdvance],
  );

  const startEpisodePlayback = useCallback(
    async (targetSegIndex: number) => {
      if (episodeCards.length === 0) return;

      // CRITICAL: synchronously unlock audio inside the user click gesture!
      speechService.unlockAudio();

      clearPendingAdvance();
      const sessionId = ++playbackSessionRef.current;
      setTimerFinished(false);
      setEpisodeFinished(false);

      if (remainingSeconds <= 0) {
        setRemainingSeconds(timerMinutes * 60);
      }

      if (episode) {
        const clamped = Math.max(
          0,
          Math.min(targetSegIndex, episode.segments.length - 1),
        );
        playSegmentAt(episode, clamped, sessionId);
        return;
      }

      setIsPreparing(true);
      setPreparingPhase('script');
      isPlayingRef.current = true;

      try {
        const built = await generateBedtimeRadioShow({
          cards: episodeCards,
          childName,
          ageTier,
          locale,
        });

        if (playbackSessionRef.current !== sessionId) return;

        setEpisode(built);
        const clamped = Math.max(
          0,
          Math.min(targetSegIndex, built.segments.length - 1),
        );
        playSegmentAt(built, clamped, sessionId);
      } catch {
        if (playbackSessionRef.current !== sessionId) return;
        isPlayingRef.current = false;
        setIsPreparing(false);
        setIsPlaying(false);
      }
    },
    [
      episodeCards,
      clearPendingAdvance,
      remainingSeconds,
      timerMinutes,
      episode,
      playSegmentAt,
      childName,
      ageTier,
      locale,
    ],
  );

  if (!isOpen) return null;

  const previewChapters = [
    {
      id: 'preview-intro',
      kind: 'intro' as const,
      cardId: episodeCards[0]?.id,
      label: isTw ? '開場問候 · 蓋好小被子' : '开场问候 · 盖好小被子',
      script: '',
    },
    ...episodeCards.map((card, idx) => ({
      id: `preview-story-${idx}`,
      kind: 'story' as const,
      cardId: card.id,
      label: t(card.questionZh, locale),
      script: '',
    })),
    {
      id: 'preview-outro',
      kind: 'outro' as const,
      cardId: episodeCards[episodeCards.length - 1]?.id,
      label: isTw ? '晚安道別 · 祝你好夢' : '晚安道别 · 祝你好梦',
      script: '',
    },
  ];

  const chapters = episode?.segments ?? previewChapters;
  const activeSegment = chapters[currentSegIndex] ?? chapters[0] ?? null;

  const activeCard = (() => {
    if (!episodeCards.length) return null;
    if (activeSegment?.cardId) {
      const matched = episodeCards.find((c) => c.id === activeSegment.cardId);
      if (matched) return matched;
    }
    if (activeSegment?.kind === 'outro') {
      return episodeCards[episodeCards.length - 1];
    }
    return episodeCards[0];
  })();

  const artUrl = activeCard
    ? getCardArtDataUrl(
        activeCard.illustrationKey,
        activeCard.theme,
        activeCard.customSvg,
        activeCard.id,
      )
    : '';

  const handleTogglePlay = () => {
    if (isPlaying || isPreparing) {
      stopPlayback();
    } else {
      const startIdx = episodeFinished ? 0 : currentSegIndex;
      void startEpisodePlayback(startIdx);
    }
  };

  const handleSelectChapter = (idx: number) => {
    void startEpisodePlayback(idx);
  };

  const handlePrev = () => {
    if (chapters.length === 0) return;
    const prevIdx =
      currentSegIndex > 0 ? currentSegIndex - 1 : chapters.length - 1;
    void startEpisodePlayback(prevIdx);
  };

  const handleNext = () => {
    if (chapters.length === 0) return;
    const nextIdx = (currentSegIndex + 1) % chapters.length;
    void startEpisodePlayback(nextIdx);
  };

  const handleTimerSelect = (mins: number) => {
    setTimerMinutes(mins);
    setRemainingSeconds(mins * 60);
    setTimerFinished(false);
  };

  const handleRefresh = () => {
    stopPlayback();
    setEpisode(null);
    setCurrentSegIndex(0);
    setEpisodeFinished(false);
    setTimerFinished(false);
    onRefreshEpisode?.();
  };

  const handleClose = () => {
    stopPlayback();
    onClose();
  };

  const preparingText =
    preparingPhase === 'script'
      ? isTw
        ? '🎙️ 晚安主播正在寫今晚的專屬廣播稿...'
        : '🎙️ 晚安主播正在写今晚的专属广播稿...'
      : isTw
        ? '🎵 正在準備開播語音...'
        : '🎵 正在准备开播语音...';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141236]/80 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={copy.radioTitle}
      data-testid="bedtime-radio-modal"
    >
      {/* Eye-Care Screen-Off Overlay */}
      {eyeCareMode && (
        <button
          type="button"
          onClick={() => setEyeCareMode(false)}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#0C0B1F]/98 px-6 text-center text-[#C7C3F0] transition-opacity"
        >
          <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-[#242052]/60 shadow-[0_0_50px_rgba(165,180,252,0.18)]">
            <Moon className="h-11 w-11 text-[#FDE68A]/80" />
          </div>
          <p className="text-xl font-bold text-[#E0DEFA]/90">
            {episode?.episodeTitle ??
              (activeCard ? t(activeCard.questionZh, locale) : copy.radioTitle)}
          </p>
          {activeSegment && (
            <p className="mt-1.5 text-sm font-semibold text-[#A5B4FC]">
              {activeSegment.label}
            </p>
          )}
          <p className="mt-3 text-sm font-semibold text-[#9B96D1]">
            {isPreparing
              ? preparingText
              : isPlaying
                ? `${copy.radioNowPlaying} · ${formatSeconds(remainingSeconds)}`
                : isTw
                  ? '已暫停播放'
                  : '已暂停播放'}
          </p>
          <p className="mt-10 rounded-full border border-[#3B3675] bg-[#19163B] px-5 py-2.5 text-sm font-bold text-[#B6B1E6]">
            {copy.radioEyeCareHint}
          </p>
        </button>
      )}

      {/* Main Twilight Storybook Modal */}
      <div
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[32px] border-2 border-[#635FA8]/50 text-[#F8F7FF] shadow-2xl"
        style={{
          background:
            'linear-gradient(165deg, #1E1B4B 0%, #2E296B 48%, #473C80 100%)',
        }}
      >
        {/* Twinkling Decorative Stars */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {TWINKLE_STARS.map((star, i) => (
            <span
              key={i}
              className="absolute rounded-full bg-[#FDE68A] animate-pulse"
              style={{
                top: star.top,
                left: star.left,
                width: `${star.size}px`,
                height: `${star.size}px`,
                opacity: 0.65,
                animationDelay: star.delay,
              }}
            />
          ))}
        </div>

        {/* Header */}
        <div className="relative flex items-start justify-between gap-3 px-5 pb-3 pt-5 sm:px-6 sm:pt-6">
          <div className="flex items-center gap-3.5">
            <div className="animate-kai-float flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FDE68A]/20 text-[#FDE68A] ring-2 ring-[#FDE68A]/35">
              <Radio className="h-7 w-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-black tracking-tight text-white sm:text-2xl">
                  {copy.radioTitle}
                </h2>
                <span className="rounded-full bg-[#FDE68A]/20 px-2.5 py-0.5 text-xs font-extrabold text-[#FDE68A]">
                  {isTw ? 'AI 晚安主播' : 'AI 晚安主播'}
                </span>
                {!isPro && (
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold text-[#D6D3FF]">
                    {isTw ? '免費試聽' : '免费试听'}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-sm font-medium text-[#D6D3FF]">
                {copy.radioSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label={copy.close}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Now Playing Radio Show Stage */}
        <div className="relative px-5 py-3 sm:px-6">
          {episodeCards.length > 0 ? (
            <div className="rounded-[26px] border border-white/15 bg-white/10 p-4 backdrop-blur-sm sm:p-5">
              {/* Episode Title + Refresh Button */}
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDE68A]/20 px-3 py-1 text-xs font-extrabold text-[#FDE68A]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>
                      {timerFinished || episodeFinished
                        ? isTw
                          ? '晚安，做個甜甜的好夢 🌙'
                          : '晚安，做个甜甜的好梦 🌙'
                        : isPreparing
                          ? isTw
                            ? '準備開播中'
                            : '准备开播中'
                          : isPlaying
                            ? copy.radioNowPlaying
                            : episode?.themeLabel
                              ? episode.themeLabel
                              : isTw
                                ? `${childName}的專屬晚安節目`
                                : `${childName}的专属晚安节目`}
                    </span>
                  </span>
                  {episode && (
                    <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-[#E0DEFA]">
                      {currentSegIndex + 1} / {episode.segments.length}
                    </span>
                  )}
                </div>

                {onRefreshEpisode && (
                  <button
                    type="button"
                    onClick={handleRefresh}
                    data-testid="bedtime-refresh-episode-btn"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#FDE68A]/40 bg-[#FDE68A]/15 px-3 py-1.5 text-xs font-extrabold text-[#FDE68A] transition hover:bg-[#FDE68A]/25 cursor-pointer"
                  >
                    <Dices className="h-4 w-4" />
                    <span>
                      {isTw ? '🎲 換一集今晚節目' : '🎲 换一集今晚节目'}
                    </span>
                  </button>
                )}
              </div>

              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-[20px] border-2 border-[#FDE68A]/40 sm:h-32 sm:w-44">
                  {artUrl && (
                    <img
                      src={artUrl}
                      alt={activeSegment?.label ?? copy.radioTitle}
                      className="h-full w-full object-cover opacity-90"
                    />
                  )}
                  {(isPlaying || isPreparing) && (
                    <span className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-full bg-[#1E1B4B]/85 px-2.5 py-1 text-xs font-bold text-[#FDE68A]">
                      {isPreparing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5 animate-pulse" />
                      )}
                      <span>{isPreparing ? 'AI' : '0.78×'}</span>
                    </span>
                  )}
                </div>

                <div className="flex-1 text-center sm:text-left">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#FDE68A]/90">
                    {episode
                      ? isTw
                        ? `今晚特輯：${episode.episodeTitle}`
                        : `今晚特辑：${episode.episodeTitle}`
                      : isTw
                        ? '點擊播放，AI 晚安主播為你串聯 3 個小秘密'
                        : '点击播放，AI 晚安主播为你串联 3 个小秘密'}
                  </p>
                  <h3 className="mt-1.5 text-xl font-black leading-snug text-white sm:text-2xl">
                    {activeSegment?.label ?? copy.radioTitle}
                  </h3>

                  {/* Live Subtitle OR Warm Preparing Indicator (ZERO silence confusion!) */}
                  {isPreparing ? (
                    <div
                      data-testid="bedtime-preparing-banner"
                      className="mt-2.5 inline-flex items-center gap-2 rounded-2xl border border-[#FDE68A]/35 bg-[#1E1B4B]/60 px-3.5 py-2 text-xs font-extrabold text-[#FDE68A] sm:text-sm"
                    >
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                      <span>{preparingText}</span>
                    </div>
                  ) : episode && activeSegment?.script ? (
                    <p
                      data-testid="bedtime-live-subtitle"
                      className="mt-2.5 rounded-2xl border border-white/10 bg-[#1E1B4B]/45 px-3.5 py-2 text-xs font-semibold leading-relaxed text-[#E9E7FF] sm:text-sm"
                    >
                      <Mic className="mr-1.5 inline-block h-3.5 w-3.5 text-[#FDE68A]" />
                      {activeSegment.script}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-sm font-medium text-[#C7C3F0]">
                      {activeCard?.questionEn}
                    </p>
                  )}
                </div>
              </div>

              {/* Playback Controls */}
              <div className="mt-5 flex items-center justify-center gap-5">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label={isTw ? '上一段節目' : '上一段节目'}
                  className="btn-squishy flex h-14 w-14 items-center justify-center rounded-full bg-white/15 text-white shadow-[0_5px_0_rgba(15,12,41,0.5)] hover:bg-white/25 cursor-pointer"
                >
                  <SkipBack className="h-6 w-6" />
                </button>

                <button
                  type="button"
                  onClick={handleTogglePlay}
                  data-testid="bedtime-play-toggle-btn"
                  aria-label={
                    isPlaying || isPreparing
                      ? isTw
                        ? '暫停晚安電台'
                        : '暂停晚安电台'
                      : isTw
                        ? '播放晚安電台'
                        : '播放晚安电台'
                  }
                  className="btn-squishy btn-squishy-amber flex h-[74px] w-[74px] items-center justify-center rounded-full text-[#1E293B] cursor-pointer"
                >
                  {isPreparing ? (
                    <Loader2 className="h-9 w-9 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="h-9 w-9 fill-current" />
                  ) : (
                    <Play className="ml-1 h-9 w-9 fill-current" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  aria-label={isTw ? '下一段節目' : '下一段节目'}
                  className="btn-squishy flex h-14 w-14 items-center justify-center rounded-full bg-white/15 text-white shadow-[0_5px_0_rgba(15,12,41,0.5)] hover:bg-white/25 cursor-pointer"
                >
                  <SkipForward className="h-6 w-6" />
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl bg-white/10 p-6 text-center text-[#D6D3FF]">
              {isTw
                ? '目前還沒有可播放的晚安故事喔'
                : '目前还没有可播放的晚安故事哦'}
            </div>
          )}

          {/* Sleep Timer + Eye-Care Mode Controls */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Sleep Timer */}
            <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5">
              <div className="mb-2.5 flex items-center justify-between text-xs font-extrabold text-[#D6D3FF]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[#FDE68A]" />
                  <span>{copy.radioSleepTimer}</span>
                </span>
                <span className="rounded-full bg-[#1E1B4B]/70 px-2.5 py-0.5 font-mono text-sm text-[#FDE68A]">
                  {formatSeconds(remainingSeconds)}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {TIMER_OPTIONS.map((mins) => {
                  const active = timerMinutes === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => handleTimerSelect(mins)}
                      className={`min-h-[44px] rounded-xl text-sm font-extrabold transition cursor-pointer ${
                        active
                          ? 'bg-[#FDE68A] text-[#1E1B4B] shadow-sm'
                          : 'bg-white/10 text-[#E0DEFA] hover:bg-white/20'
                      }`}
                    >
                      {mins} {copy.radioMinutes}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Eye-Care Screen-Off Toggle */}
            <button
              type="button"
              onClick={() => setEyeCareMode(true)}
              className="flex min-h-[96px] flex-col items-start justify-center rounded-2xl border border-[#A5B4FC]/35 bg-[#312E81]/60 p-4 text-left transition hover:bg-[#3730A3]/75 cursor-pointer"
            >
              <div className="flex items-center gap-2 text-base font-black text-[#FDE68A]">
                <EyeOff className="h-5 w-5" />
                <span>{copy.radioEyeCareMode}</span>
              </div>
              <p className="mt-1 text-xs font-medium text-[#D6D3FF]">
                {isTw
                  ? '調暗螢幕只留溫柔人聲，保護寶貝睡前視力'
                  : '调暗屏幕只留温柔人声，保护宝贝睡前视力'}
              </p>
            </button>
          </div>

          {/* 5 Radio Chapters List */}
          <div className="mt-5 pb-2">
            <div className="mb-2.5 flex items-center justify-between">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#C7C3F0]">
                {isTw
                  ? `今晚廣播節目單（${chapters.length} 段連播）`
                  : `今晚广播节目单（${chapters.length} 段连播）`}
              </h4>
              <span className="text-[11px] font-bold text-[#A5B4FC]">
                {isTw ? '自動無縫串聯播講' : '自动无缝串联播讲'}
              </span>
            </div>

            <div className="space-y-2">
              {chapters.map((seg, idx) => {
                const isCurrent = idx === currentSegIndex;
                const linkedCard = seg.cardId
                  ? episodeCards.find((c) => c.id === seg.cardId)
                  : undefined;
                const emoji =
                  seg.kind === 'intro'
                    ? '🎙️'
                    : seg.kind === 'outro'
                      ? '🌙'
                      : linkedCard
                        ? THEME_MAP[linkedCard.theme].emoji
                        : '✨';
                const subtitle =
                  seg.kind === 'intro'
                    ? isTw
                      ? '晚安主播開場問候'
                      : '晚安主播开场问候'
                    : seg.kind === 'outro'
                      ? isTw
                        ? '溫柔晚安道別'
                        : '温柔晚安道别'
                      : linkedCard
                        ? t(THEME_MAP[linkedCard.theme].label, locale)
                        : isTw
                          ? '串聯小秘密'
                          : '串联小秘密';

                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => handleSelectChapter(idx)}
                    data-testid={`bedtime-chapter-${idx}`}
                    className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-left transition cursor-pointer ${
                      isCurrent
                        ? 'border border-[#FDE68A]/55 bg-[#FDE68A]/20 text-white'
                        : 'border border-white/10 bg-white/5 text-[#E0DEFA] hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xl shrink-0" aria-hidden="true">
                        {emoji}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold sm:text-base">
                          {seg.label}
                        </p>
                        <p className="text-xs font-medium text-[#C7C3F0]">
                          {subtitle}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-extrabold text-[#FDE68A]">
                      {isCurrent && isPreparing
                        ? isTw
                          ? '準備中...'
                          : '准备中...'
                        : isCurrent && isPlaying
                          ? isTw
                            ? '播講中'
                            : '播讲中'
                          : `#${idx + 1}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BedtimeRadioModal;
