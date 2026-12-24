import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  EyeOff,
  Moon,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { getCopy, THEME_MAP, t } from '../data/i18n';
import { getCardArtDataUrl } from '../services/cardArtGenerator';
import { speechService } from '../services/speechService';
import type { QuestionCard, UserProfile } from '../types/kaiwhy';

export interface BedtimeRadioModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  playlist: QuestionCard[];
  onOpenParentGate?: () => void;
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
}) => {
  const { locale, ageTier, isPro, childName } = profile;
  const copy = getCopy(locale);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [timerMinutes, setTimerMinutes] = useState<number>(10);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(10 * 60);
  const [eyeCareMode, setEyeCareMode] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);

  const isPlayingRef = useRef(false);
  const nextTrackTimeoutRef = useRef<number | null>(null);

  const clearPendingAdvance = useCallback(() => {
    if (nextTrackTimeoutRef.current !== null) {
      window.clearTimeout(nextTrackTimeoutRef.current);
      nextTrackTimeoutRef.current = null;
    }
  }, []);

  const safePlaylist = useMemo(() => playlist, [playlist]);
  const currentCard = safePlaylist[currentIndex] ?? safePlaylist[0] ?? null;

  const stopPlayback = useCallback(() => {
    clearPendingAdvance();
    isPlayingRef.current = false;
    setIsPlaying(false);
    speechService.stop();
  }, [clearPendingAdvance]);

  const speakTrackAt = useCallback(
    (index: number) => {
      const card = safePlaylist[index];
      if (!card) {
        stopPlayback();
        return;
      }

      clearPendingAdvance();
      const tierContent = card.tiers[ageTier] ?? card.tiers['3-5'];
      const questionText = t(card.questionZh, locale);
      const answerText = t(tierContent.answerZh, locale);
      const intro =
        index === 0
          ? locale === 'zh-TW'
            ? `${childName}晚安，閉上眼睛，來聽第一個小故事。${questionText}。`
            : `${childName}晚安，闭上眼睛，来听第一个小故事。${questionText}。`
          : locale === 'zh-TW'
            ? `接下來聽聽，${questionText}。`
            : `接下来听听，${questionText}。`;

      const fullScript = `${intro}${answerText}`;

      isPlayingRef.current = true;
      setIsPlaying(true);
      setTimerFinished(false);

      speechService.speakBedtime(fullScript, {
        lang: locale,
        rate: 0.78,
        pitch: 0.94,
        onEnd: () => {
          if (!isPlayingRef.current) return;
          if (index + 1 < safePlaylist.length) {
            nextTrackTimeoutRef.current = window.setTimeout(() => {
              if (!isPlayingRef.current) return;
              const nextIdx = index + 1;
              setCurrentIndex(nextIdx);
              speakTrackAt(nextIdx);
            }, 1200);
          } else {
            // Reached end of gentle bedtime queue
            isPlayingRef.current = false;
            setIsPlaying(false);
          }
        },
        onError: () => {
          isPlayingRef.current = false;
          setIsPlaying(false);
        },
      });
    },
    [safePlaylist, ageTier, locale, childName, clearPendingAdvance, stopPlayback],
  );

  // Cleanup ONLY when modal closes (do NOT depend on timerMinutes so changing timer never stops audio!)
  useEffect(() => {
    if (!isOpen) {
      stopPlayback();
      setEyeCareMode(false);
      setTimerFinished(false);
      setCurrentIndex(0);
    }
  }, [isOpen, stopPlayback]);

  // Stop playback cleanly on unmount
  useEffect(() => {
    return () => {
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

  if (!isOpen) return null;

  const handleTogglePlay = () => {
    speechService.unlockAudio();
    if (isPlaying) {
      stopPlayback();
    } else {
      if (remainingSeconds <= 0) {
        setRemainingSeconds(timerMinutes * 60);
      }
      speakTrackAt(currentIndex);
    }
  };

  const handleSelectTrack = (idx: number) => {
    speechService.unlockAudio();
    setCurrentIndex(idx);
    if (remainingSeconds <= 0) {
      setRemainingSeconds(timerMinutes * 60);
    }
    speakTrackAt(idx);
  };

  const handlePrev = () => {
    speechService.unlockAudio();
    if (safePlaylist.length === 0) return;
    const prevIdx =
      currentIndex > 0 ? currentIndex - 1 : safePlaylist.length - 1;
    handleSelectTrack(prevIdx);
  };

  const handleNext = () => {
    speechService.unlockAudio();
    if (safePlaylist.length === 0) return;
    const nextIdx = (currentIndex + 1) % safePlaylist.length;
    handleSelectTrack(nextIdx);
  };

  const handleTimerSelect = (mins: number) => {
    setTimerMinutes(mins);
    setRemainingSeconds(mins * 60);
    setTimerFinished(false);
  };

  const handleClose = () => {
    stopPlayback();
    onClose();
  };

  const artUrl = currentCard
    ? getCardArtDataUrl(
        currentCard.illustrationKey,
        currentCard.theme,
        currentCard.customSvg,
        currentCard.id,
      )
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141236]/80 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={copy.radioTitle}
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
            {currentCard ? t(currentCard.questionZh, locale) : copy.radioTitle}
          </p>
          <p className="mt-2 text-sm font-semibold text-[#9B96D1]">
            {isPlaying
              ? `${copy.radioNowPlaying} · ${formatSeconds(remainingSeconds)}`
              : locale === 'zh-TW'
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
        <div className="relative flex items-start justify-between gap-3 px-6 pb-3 pt-6">
          <div className="flex items-center gap-3.5">
            <div className="animate-kai-float flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FDE68A]/20 text-[#FDE68A] ring-2 ring-[#FDE68A]/35">
              <Moon className="h-7 w-7 fill-current" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-black tracking-tight text-white sm:text-2xl">
                  {copy.radioTitle}
                </h2>
                {!isPro && (
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold text-[#FDE68A]">
                    {locale === 'zh-TW' ? '免費試聽' : '免费试听'}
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
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-white transition hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Now Playing Storybook Stage */}
        <div className="relative px-6 py-4">
          {currentCard ? (
            <div className="rounded-[26px] border border-white/15 bg-white/10 p-4 backdrop-blur-sm sm:p-5">
              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-[20px] border-2 border-[#FDE68A]/40 sm:h-32 sm:w-44">
                  <img
                    src={artUrl}
                    alt={t(currentCard.questionZh, locale)}
                    className="h-full w-full object-cover opacity-90"
                  />
                  {isPlaying && (
                    <span className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-full bg-[#1E1B4B]/85 px-2.5 py-1 text-xs font-bold text-[#FDE68A]">
                      <Volume2 className="h-3.5 w-3.5 animate-pulse" />
                      <span>0.78×</span>
                    </span>
                  )}
                </div>

                <div className="flex-1 text-center sm:text-left">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDE68A]/20 px-3 py-1 text-xs font-extrabold text-[#FDE68A]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>
                      {timerFinished
                        ? locale === 'zh-TW'
                          ? '晚安，做個甜甜的好夢 🌙'
                          : '晚安，做个甜甜的好梦 🌙'
                        : isPlaying
                          ? copy.radioNowPlaying
                          : locale === 'zh-TW'
                            ? '準備好進入夢鄉了嗎？'
                            : '准备好进入梦乡了吗？'}
                    </span>
                  </span>

                  <h3 className="mt-2.5 text-xl font-black leading-snug text-white sm:text-2xl">
                    {t(currentCard.questionZh, locale)}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-[#C7C3F0]">
                    {currentCard.questionEn}
                  </p>
                </div>
              </div>

              {/* Controls */}
              <div className="mt-5 flex items-center justify-center gap-5">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label={locale === 'zh-TW' ? '上一則故事' : '上一则故事'}
                  className="btn-squishy flex h-14 w-14 items-center justify-center rounded-full bg-white/15 text-white shadow-[0_5px_0_rgba(15,12,41,0.5)] hover:bg-white/25"
                >
                  <SkipBack className="h-6 w-6" />
                </button>

                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label={
                    isPlaying
                      ? locale === 'zh-TW'
                        ? '暫停晚安電台'
                        : '暂停晚安电台'
                      : locale === 'zh-TW'
                        ? '播放晚安電台'
                        : '播放晚安电台'
                  }
                  className="btn-squishy btn-squishy-amber flex h-[74px] w-[74px] items-center justify-center rounded-full text-[#1E293B]"
                >
                  {isPlaying ? (
                    <Pause className="h-9 w-9 fill-current" />
                  ) : (
                    <Play className="ml-1 h-9 w-9 fill-current" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  aria-label={locale === 'zh-TW' ? '下一則故事' : '下一则故事'}
                  className="btn-squishy flex h-14 w-14 items-center justify-center rounded-full bg-white/15 text-white shadow-[0_5px_0_rgba(15,12,41,0.5)] hover:bg-white/25"
                >
                  <SkipForward className="h-6 w-6" />
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl bg-white/10 p-6 text-center text-[#D6D3FF]">
              {locale === 'zh-TW'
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
                      className={`min-h-[44px] rounded-xl text-sm font-extrabold transition ${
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
              className="flex min-h-[96px] flex-col items-start justify-center rounded-2xl border border-[#A5B4FC]/35 bg-[#312E81]/60 p-4 text-left transition hover:bg-[#3730A3]/75"
            >
              <div className="flex items-center gap-2 text-base font-black text-[#FDE68A]">
                <EyeOff className="h-5 w-5" />
                <span>{copy.radioEyeCareMode}</span>
              </div>
              <p className="mt-1 text-xs font-medium text-[#D6D3FF]">
                {locale === 'zh-TW'
                  ? '調暗螢幕只留溫柔人聲，保護寶貝睡前視力'
                  : '调暗屏幕只留温柔人声，保护宝贝睡前视力'}
              </p>
            </button>
          </div>

          {/* Up Next Queue */}
          <div className="mt-5 pb-2">
            <h4 className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-[#C7C3F0]">
              {copy.radioUpNext} ({safePlaylist.length})
            </h4>
            <div className="space-y-2">
              {safePlaylist.map((item, idx) => {
                const isCurrent = idx === currentIndex;
                const theme = THEME_MAP[item.theme];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTrack(idx)}
                    className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-left transition ${
                      isCurrent
                        ? 'border border-[#FDE68A]/50 bg-[#FDE68A]/20 text-white'
                        : 'border border-white/10 bg-white/5 text-[#E0DEFA] hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl" aria-hidden="true">
                        {theme.emoji}
                      </span>
                      <div>
                        <p className="text-sm font-extrabold sm:text-base">
                          {t(item.questionZh, locale)}
                        </p>
                        <p className="text-xs font-medium text-[#C7C3F0]">
                          {t(theme.label, locale)}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-[#FDE68A]">
                      {isCurrent && isPlaying
                        ? locale === 'zh-TW'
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
