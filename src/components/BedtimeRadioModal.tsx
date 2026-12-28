import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Dices,
  EyeOff,
  Loader2,
  Mic,
  Moon,
  Music,
  Pause,
  Play,
  Radio,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getCopy, THEME_MAP, t } from '../data/i18n';
import {
  fetchGeminiBedtimeTtsUrl,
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

type StudioState =
  | 'idle'
  | 'scripting'
  | 'recording'
  | 'ready_tap'
  | 'playing'
  | 'paused'
  | 'finished'
  | 'error';

const TIMER_OPTIONS = [5, 10, 15] as const;

const STORY_COUNT_BY_MINUTES: Record<number, number> = {
  5: 4,
  10: 8,
  15: 12,
};

const BGM_TRACKS = [
  { id: 'off', src: '', labelTw: '純人聲', labelCn: '纯人声' },
  { id: 'bgm4', src: './audio/bgm/bgm4.mp3', labelTw: '✨ 星空搖籃曲', labelCn: '✨ 星空摇篮曲' },
  { id: 'bgm5', src: './audio/bgm/bgm5.mp3', labelTw: '🌲 月光森林', labelCn: '🌲 月光森林' },
  { id: 'bgm6', src: './audio/bgm/bgm6.mp3', labelTw: '☁️ 雲朵微風', labelCn: '☁️ 云朵微风' },
  { id: 'bgm7', src: './audio/bgm/bgm7.mp3', labelTw: '🎵 夢幻八音盒', labelCn: '🎵 梦幻八音盒' },
] as const;

type BgmTrackId = (typeof BGM_TRACKS)[number]['id'];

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

  const [timerMinutes, setTimerMinutes] = useState<number>(10);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(10 * 60);

  const targetStoryCount = STORY_COUNT_BY_MINUTES[timerMinutes] ?? 8;
  const episodeCards = useMemo(
    () => playlist.slice(0, targetStoryCount),
    [playlist, targetStoryCount],
  );
  const playlistKey = useMemo(
    () => episodeCards.map((c) => c.id).join('|'),
    [episodeCards],
  );

  const [episode, setEpisode] = useState<BedtimeRadioEpisode | null>(null);
  const [audioUrls, setAudioUrls] = useState<(string | null)[]>([]);
  const [recordedCount, setRecordedCount] = useState(0);
  const [studioState, setStudioState] = useState<StudioState>('idle');
  const [currentSegIndex, setCurrentSegIndex] = useState(0);
  const [eyeCareMode, setEyeCareMode] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);
  const [selectedBgmId, setSelectedBgmId] = useState<BgmTrackId>('bgm4');
  const [bgmVolume, setBgmVolume] = useState<number>(0.18);

  const isPlayingRef = useRef(false);
  const playbackSessionRef = useRef(0);
  const nextSegTimeoutRef = useRef<number | null>(null);
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlsRef = useRef<(string | null)[]>([]);
  const segmentPromisesRef = useRef<Record<number, Promise<string | null>>>({});

  const isLoading = studioState === 'scripting' || studioState === 'recording';
  const isPlaying = studioState === 'playing';

  // Manage gentle KaiDraw background music alongside storyteller voice
  useEffect(() => {
    const stopBgm = () => {
      if (bgmAudioRef.current) {
        try {
          bgmAudioRef.current.pause();
        } catch {
          // Ignore
        }
      }
    };

    if (!isOpen || selectedBgmId === 'off' || timerFinished || studioState === 'paused' || studioState === 'finished' || studioState === 'idle' || studioState === 'error') {
      stopBgm();
      return;
    }

    // Play soft looping BGM during scripting/recording/ready_tap/playing once user clicked Play
    const track = BGM_TRACKS.find((tItem) => tItem.id === selectedBgmId);
    if (!track || !track.src) {
      stopBgm();
      return;
    }

    if (!bgmAudioRef.current) {
      bgmAudioRef.current = new Audio();
      bgmAudioRef.current.loop = true;
    }
    const el = bgmAudioRef.current;
    el.volume = bgmVolume;
    if (!el.src.endsWith(track.src.replace(/^\.\//, ''))) {
      el.src = track.src;
    }
    void el.play().catch(() => {
      // Autoplay will succeed as soon as user interacts
    });
  }, [isOpen, selectedBgmId, bgmVolume, studioState, timerFinished]);

  useEffect(() => {
    return () => {
      if (bgmAudioRef.current) {
        try {
          bgmAudioRef.current.pause();
          bgmAudioRef.current.src = '';
        } catch {
          // Ignore
        }
        bgmAudioRef.current = null;
      }
    };
  }, []);

  const clearPendingAdvance = useCallback(() => {
    if (nextSegTimeoutRef.current !== null) {
      window.clearTimeout(nextSegTimeoutRef.current);
      nextSegTimeoutRef.current = null;
    }
  }, []);

  const stopPlayback = useCallback(
    (nextState: StudioState = 'idle') => {
      playbackSessionRef.current += 1;
      clearPendingAdvance();
      isPlayingRef.current = false;
      speechService.stop();
      setStudioState(nextState);
    },
    [clearPendingAdvance],
  );

  // Reset cached episode & audio when the playlist changes
  useEffect(() => {
    stopPlayback('idle');
    audioUrlsRef.current = [];
    segmentPromisesRef.current = {};
    setEpisode(null);
    setAudioUrls([]);
    setRecordedCount(0);
    setCurrentSegIndex(0);
    setTimerFinished(false);
  }, [playlistKey, stopPlayback]);

  // Cleanup ONLY when modal closes (do NOT depend on timerMinutes so changing timer never stops audio!)
  useEffect(() => {
    if (!isOpen) {
      stopPlayback('idle');
      setEyeCareMode(false);
      setTimerFinished(false);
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
          stopPlayback('finished');
          setTimerFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isOpen, isPlaying, stopPlayback]);

  const playSegmentAt = useCallback(
    async (
      ep: BedtimeRadioEpisode,
      segIndex: number,
      sessionId: number,
    ) => {
      if (playbackSessionRef.current !== sessionId) return;

      // Find segIndex or next available recorded segment (awaiting background recording if still in flight)
      let targetIdx = segIndex;
      let audioUrl: string | null = null;

      while (targetIdx < ep.segments.length) {
        if (playbackSessionRef.current !== sessionId) return;
        const cached = audioUrlsRef.current[targetIdx];
        if (cached) {
          audioUrl = cached;
          break;
        }
        const pendingPromise = segmentPromisesRef.current[targetIdx];
        if (pendingPromise) {
          const resolved = await pendingPromise;
          if (playbackSessionRef.current !== sessionId) return;
          if (resolved) {
            audioUrl = resolved;
            break;
          }
        }
        targetIdx += 1;
      }

      if (targetIdx >= ep.segments.length) {
        isPlayingRef.current = false;
        setStudioState('finished');
        return;
      }

      if (!audioUrl) {
        isPlayingRef.current = false;
        setStudioState('error');
        return;
      }

      clearPendingAdvance();
      setCurrentSegIndex(targetIdx);
      setTimerFinished(false);
      isPlayingRef.current = true;

      const started = await speechService.playPreparedAudioUrl(audioUrl, {
        volume: 1,
        onStart: () => {
          if (playbackSessionRef.current !== sessionId) return;
          setStudioState('playing');
        },
        onEnd: () => {
          if (playbackSessionRef.current !== sessionId || !isPlayingRef.current) {
            return;
          }
          const nextIdx = targetIdx + 1;
          if (nextIdx < ep.segments.length) {
            nextSegTimeoutRef.current = window.setTimeout(() => {
              if (playbackSessionRef.current !== sessionId || !isPlayingRef.current) {
                return;
              }
              void playSegmentAt(ep, nextIdx, sessionId);
            }, 650);
          } else {
            isPlayingRef.current = false;
            setStudioState('finished');
          }
        },
        onError: () => {
          if (playbackSessionRef.current !== sessionId) return;
          isPlayingRef.current = false;
          setStudioState('ready_tap');
        },
      });

      if (playbackSessionRef.current !== sessionId) return;

      if (!started) {
        // Browser blocked autoplay after a long async load (e.g. iOS Safari) -> show 1-tap start button!
        isPlayingRef.current = false;
        setStudioState('ready_tap');
      } else {
        setStudioState('playing');
      }
    },
    [clearPendingAdvance],
  );

  const prepareAndPlayEpisode = useCallback(
    async (targetSegIndex: number) => {
      if (episodeCards.length === 0) return;

      // CRITICAL: synchronously unlock audio inside the user click gesture!
      speechService.unlockAudio();

      clearPendingAdvance();
      const sessionId = ++playbackSessionRef.current;
      setTimerFinished(false);

      if (remainingSeconds <= 0) {
        setRemainingSeconds(timerMinutes * 60);
      }

      // If already recorded or actively recording for this playlist, play immediately!
      const hasRecordedOrInFlight =
        episode !== null &&
        (audioUrlsRef.current.some((u) => typeof u === 'string' && u.length > 0) ||
          Object.keys(segmentPromisesRef.current).length > 0);
      if (hasRecordedOrInFlight && episode) {
        const clamped = Math.max(
          0,
          Math.min(targetSegIndex, episode.segments.length - 1),
        );
        await playSegmentAt(episode, clamped, sessionId);
        return;
      }

      // Phase 1: Write continuous multi-segment story script tailored to selected duration
      setStudioState('scripting');
      setRecordedCount(0);
      setAudioUrls([]);
      audioUrlsRef.current = [];
      segmentPromisesRef.current = {};
      isPlayingRef.current = true;

      let built: BedtimeRadioEpisode;
      try {
        built = await generateBedtimeRadioShow({
          cards: episodeCards,
          childName,
          ageTier,
          locale,
        });
      } catch {
        if (playbackSessionRef.current !== sessionId) return;
        isPlayingRef.current = false;
        setStudioState('error');
        return;
      }

      if (playbackSessionRef.current !== sessionId) return;

      setEpisode(built);
      setStudioState('recording');

      // Phase 2: Progressive recording with Google Gemini 2.5 Flash Emotional TTS.
      // Record targetSegIndex & next segment first so playback starts in ~12s even for 10-15 min shows,
      // while remaining chapters continue recording smoothly in the background!
      const totalSegs = built.segments.length;
      const urls: (string | null)[] = new Array(totalSegs).fill(null);
      audioUrlsRef.current = urls;
      setAudioUrls([...urls]);

      const resolvers: Record<number, (val: string | null) => void> = {};
      const promiseMap: Record<number, Promise<string | null>> = {};
      for (let i = 0; i < totalSegs; i += 1) {
        promiseMap[i] = new Promise<string | null>((resolve) => {
          resolvers[i] = resolve;
        });
      }
      segmentPromisesRef.current = promiseMap;

      const clampedTarget = Math.max(0, Math.min(targetSegIndex, totalSegs - 1));
      const order: number[] = [];
      for (let i = clampedTarget; i < totalSegs; i += 1) order.push(i);
      for (let i = 0; i < clampedTarget; i += 1) order.push(i);

      let completed = 0;
      let cursor = 0;
      const concurrency = Math.min(3, totalSegs);

      const worker = async () => {
        while (cursor < order.length) {
          if (playbackSessionRef.current !== sessionId) return;
          const idx = order[cursor];
          cursor += 1;
          let url: string | null = null;
          try {
            url = await fetchGeminiBedtimeTtsUrl(built.segments[idx].script, locale);
          } catch {
            url = null;
          }
          if (playbackSessionRef.current === sessionId) {
            urls[idx] = url;
            audioUrlsRef.current[idx] = url;
            setAudioUrls([...urls]);
            completed += 1;
            setRecordedCount(completed);
          }
          resolvers[idx]?.(url);
        }
      };

      for (let w = 0; w < concurrency; w += 1) {
        void worker();
      }

      // Await the first 2 segments before starting playback
      const leadIndices = order.slice(0, Math.min(2, order.length));
      await Promise.allSettled(leadIndices.map((idx) => promiseMap[idx]));

      if (playbackSessionRef.current !== sessionId) return;

      await playSegmentAt(built, clampedTarget, sessionId);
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
  const totalChapters = Math.max(1, chapters.length);
  const activeSegment = chapters[currentSegIndex] ?? chapters[0] ?? null;

  const leadTarget = Math.min(2, totalChapters);
  const progressPercent =
    studioState === 'scripting'
      ? 15
      : studioState === 'recording'
        ? Math.min(95, 25 + Math.round((Math.min(recordedCount, leadTarget) / leadTarget) * 70))
        : studioState === 'ready_tap' ||
            studioState === 'playing' ||
            studioState === 'paused' ||
            studioState === 'finished'
          ? 100
          : 0;

  const hasRecordedShow =
    episode !== null && audioUrls.some((u) => typeof u === 'string' && u.length > 0);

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
    if (isLoading) {
      stopPlayback('idle');
      return;
    }
    if (isPlaying) {
      stopPlayback('paused');
      return;
    }
    const startIdx = studioState === 'finished' ? 0 : currentSegIndex;
    void prepareAndPlayEpisode(startIdx);
  };

  const handleTapToListen = () => {
    speechService.unlockAudio();
    if (!episode || !hasRecordedShow) {
      void prepareAndPlayEpisode(0);
      return;
    }
    const sessionId = ++playbackSessionRef.current;
    void playSegmentAt(episode, currentSegIndex, sessionId);
  };

  const handleSelectChapter = (idx: number) => {
    if (isLoading) return;
    void prepareAndPlayEpisode(idx);
  };

  const handlePrev = () => {
    if (chapters.length === 0 || isLoading) return;
    const prevIdx =
      currentSegIndex > 0 ? currentSegIndex - 1 : chapters.length - 1;
    void prepareAndPlayEpisode(prevIdx);
  };

  const handleNext = () => {
    if (chapters.length === 0 || isLoading) return;
    const nextIdx = (currentSegIndex + 1) % chapters.length;
    void prepareAndPlayEpisode(nextIdx);
  };

  const handleTimerSelect = (mins: number) => {
    setTimerMinutes(mins);
    setRemainingSeconds(mins * 60);
    setTimerFinished(false);
    // If idle/finished/error, immediately reset unstarted show so story count updates in UI
    if (studioState === 'idle' || studioState === 'finished' || studioState === 'error') {
      audioUrlsRef.current = [];
      segmentPromisesRef.current = {};
      setEpisode(null);
      setAudioUrls([]);
      setRecordedCount(0);
      setCurrentSegIndex(0);
    }
  };

  const handleRefresh = () => {
    stopPlayback('idle');
    audioUrlsRef.current = [];
    segmentPromisesRef.current = {};
    setEpisode(null);
    setAudioUrls([]);
    setRecordedCount(0);
    setCurrentSegIndex(0);
    setTimerFinished(false);
    onRefreshEpisode?.();
  };

  const handleClose = () => {
    stopPlayback('idle');
    onClose();
  };

  const statusHeadline =
    studioState === 'scripting'
      ? isTw
        ? `✍️ 晚安主播正在為 ${childName} 編寫今晚 ${totalChapters} 段專屬廣播稿...`
        : `✍️ 晚安主播正在为 ${childName} 编写今晚 ${totalChapters} 段专属广播稿...`
      : isTw
        ? `🎙️ Google 情感主播錄製中...（前導 ${Math.min(recordedCount, leadTarget)} / ${leadTarget} 段 · 共 ${totalChapters} 段）`
        : `🎙️ Google 情感主播录制中...（前导 ${Math.min(recordedCount, leadTarget)} / ${leadTarget} 段 · 共 ${totalChapters} 段）`;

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
            {isLoading
              ? statusHeadline
              : isPlaying
                ? `${copy.radioNowPlaying} · ${formatSeconds(remainingSeconds)}`
                : studioState === 'ready_tap'
                  ? isTw
                    ? '節目已錄製完成 · 輕點喚醒即可收聽'
                    : '节目已录制完成 · 轻点唤醒即可收听'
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
                  {isTw ? '擬真情感語音電台' : '拟真情感语音电台'}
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

        {/* Main Radio Stage */}
        <div className="relative px-5 py-3 sm:px-6">
          {episodeCards.length > 0 ? (
            <div className="rounded-[26px] border border-white/15 bg-white/10 p-4 backdrop-blur-sm sm:p-5">
              {/* Episode Header + Refresh Button */}
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDE68A]/20 px-3 py-1 text-xs font-extrabold text-[#FDE68A]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>
                      {timerFinished || studioState === 'finished'
                        ? isTw
                          ? '晚安，做個甜甜的好夢 🌙'
                          : '晚安，做个甜甜的好梦 🌙'
                        : isLoading
                          ? isTw
                            ? '星空錄音室錄製中'
                            : '星空录音室录制中'
                          : studioState === 'ready_tap'
                            ? isTw
                              ? '錄製完成 · 準備開播'
                              : '录制完成 · 准备开播'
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

              {/* Recording Studio Loading Card (Shown while scripting or recording all 5 segments) */}
              {isLoading ? (
                <div
                  data-testid="bedtime-recording-studio"
                  className="rounded-[22px] border border-[#FDE68A]/35 bg-[#191642]/75 p-5 text-center"
                >
                  <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[#FDE68A]/20 text-[#FDE68A] ring-4 ring-[#FDE68A]/15">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>

                  <p
                    data-testid="bedtime-recording-status"
                    className="text-base font-black text-white sm:text-lg"
                  >
                    {statusHeadline}
                  </p>

                  {/* Real 0% -> 100% Progress Bar */}
                  <div className="mx-auto mt-4 max-w-md">
                    <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold text-[#FDE68A]">
                      <span>
                        {studioState === 'scripting'
                          ? isTw
                            ? '步驟 1 / 2 · 撰寫溫柔廣播腳本'
                            : '步骤 1 / 2 · 撰写温柔广播脚本'
                          : isTw
                            ? `步驟 2 / 2 · 已錄製 ${recordedCount} / ${totalChapters} 段`
                            : `步骤 2 / 2 · 已录制 ${recordedCount} / ${totalChapters} 段`}
                      </span>
                      <span data-testid="bedtime-recording-percent">
                        {progressPercent}%
                      </span>
                    </div>
                    <div className="h-3.5 w-full overflow-hidden rounded-full bg-white/15 p-0.5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#A78BFA] to-[#FDE68A] transition-all duration-500"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <p className="mx-auto mt-3.5 max-w-md text-xs font-medium leading-relaxed text-[#D6D3FF] sm:text-sm">
                    {isTw
                      ? '馬上就好！正在準備清晰溫柔的真人級說故事聲音，錄好後就會流暢開播喔 🌙'
                      : '马上就好！正在准备清晰温柔的真人级讲故事声音，录好后就会流畅开播哦 🌙'}
                  </p>

                  <button
                    type="button"
                    onClick={() => stopPlayback('idle')}
                    className="mt-4 inline-flex min-h-[40px] items-center justify-center rounded-xl border border-white/20 bg-white/10 px-4 text-xs font-bold text-[#E0DEFA] transition hover:bg-white/20 cursor-pointer"
                  >
                    {isTw ? '先取消錄製' : '先取消录制'}
                  </button>
                </div>
              ) : (
                <>
                  {/* Artwork + Episode Info */}
                  <div className="flex flex-col items-center gap-4 sm:flex-row">
                    <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-[20px] border-2 border-[#FDE68A]/40 sm:h-32 sm:w-44">
                      {artUrl && (
                        <img
                          src={artUrl}
                          alt={activeSegment?.label ?? copy.radioTitle}
                          className="h-full w-full object-cover opacity-90"
                        />
                      )}
                      {isPlaying && (
                        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-full bg-[#1E1B4B]/85 px-2.5 py-1 text-xs font-bold text-[#FDE68A]">
                          <Volume2 className="h-3.5 w-3.5 animate-pulse" />
                          <span>HD AI</span>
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
                            ? '真人級溫柔情感主播 · 5 段無縫串聯播講'
                            : '真人级温柔情感主播 · 5 段无缝串联播讲'}
                      </p>
                      <h3 className="mt-1.5 text-xl font-black leading-snug text-white sm:text-2xl">
                        {activeSegment?.label ?? copy.radioTitle}
                      </h3>

                      {episode && activeSegment?.script ? (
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

                  {/* Autoplay-Blocked 1-Tap Listen Banner */}
                  {studioState === 'ready_tap' && (
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={handleTapToListen}
                        data-testid="bedtime-tap-to-listen-btn"
                        className="btn-squishy btn-squishy-amber w-full min-h-[60px] text-base sm:text-lg animate-pulse cursor-pointer"
                      >
                        <Play className="h-5 w-5 fill-current" />
                        <span>
                          {isTw
                            ? '🌙 今晚節目錄製完成！點一下開始收聽'
                            : '🌙 今晚节目录制完成！点一下开始收听'}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* Network Error Gentle Retry */}
                  {studioState === 'error' && (
                    <div className="mt-4 rounded-2xl border border-[#FDE68A]/40 bg-[#1E1B4B]/65 p-4 text-center">
                      <p className="text-sm font-bold text-[#FDE68A]">
                        {isTw
                          ? '🌙 星空錄音室剛剛有點小塞車，沒關係，再點一下重新錄製吧！'
                          : '🌙 星空录音室刚刚有点小塞车，没关系，再点一下重新录制吧！'}
                      </p>
                      <button
                        type="button"
                        onClick={() => void prepareAndPlayEpisode(0)}
                        className="btn-squishy btn-squishy-amber mt-3 min-h-[48px] px-5 text-sm cursor-pointer"
                      >
                        <RotateCcw className="h-4 w-4" />
                        <span>{isTw ? '重新錄製今晚節目' : '重新录制今晚节目'}</span>
                      </button>
                    </div>
                  )}

                  {/* Primary Action: Record & Play CTA when idle, or Full Transport Controls once recorded */}
                  {!hasRecordedShow && studioState !== 'error' ? (
                    <div className="mt-5">
                      <button
                        type="button"
                        onClick={handleTogglePlay}
                        data-testid="bedtime-play-toggle-btn"
                        className="btn-squishy btn-squishy-amber w-full min-h-[62px] text-base sm:text-lg cursor-pointer"
                      >
                        <Mic className="h-5 w-5" />
                        <span>
                          {isTw
                            ? '🎙️ 錄製並播放今晚專屬電台'
                            : '🎙️ 录制并播放今晚专属电台'}
                        </span>
                      </button>
                    </div>
                  ) : (
                    studioState !== 'ready_tap' &&
                    studioState !== 'error' && (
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
                            isPlaying
                              ? isTw
                                ? '暫停晚安電台'
                                : '暂停晚安电台'
                              : isTw
                                ? '播放晚安電台'
                                : '播放晚安电台'
                          }
                          className="btn-squishy btn-squishy-amber flex h-[74px] w-[74px] items-center justify-center rounded-full text-[#1E293B] cursor-pointer"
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
                          aria-label={isTw ? '下一段節目' : '下一段节目'}
                          className="btn-squishy flex h-14 w-14 items-center justify-center rounded-full bg-white/15 text-white shadow-[0_5px_0_rgba(15,12,41,0.5)] hover:bg-white/25 cursor-pointer"
                        >
                          <SkipForward className="h-6 w-6" />
                        </button>
                      </div>
                    )
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="rounded-3xl bg-white/10 p-6 text-center text-[#D6D3FF]">
              {isTw
                ? '目前還沒有可播放的晚安故事喔'
                : '目前还没有可播放的晚安故事哦'}
            </div>
          )}

          {/* KaiDraw Soft Background Music Selector */}
          <div className="mt-4 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#C7C3F0]">
                <Music className="h-4 w-4 text-[#FDE68A]" />
                <span>
                  {isTw
                    ? '晚安輕音樂（KaiDraw 畫室精選）'
                    : '晚安轻音乐（KaiDraw 画室精选）'}
                </span>
              </div>

              {selectedBgmId !== 'off' && (
                <div className="flex items-center gap-2 text-xs font-bold text-[#C7C3F0]">
                  <Volume2 className="h-3.5 w-3.5 text-[#FDE68A]" />
                  <input
                    type="range"
                    min={5}
                    max={40}
                    value={Math.round(bgmVolume * 100)}
                    onChange={(e) => setBgmVolume(Number(e.target.value) / 100)}
                    aria-label={isTw ? '背景音樂音量' : '背景音乐音量'}
                    className="w-20 accent-[#FFB703] cursor-pointer"
                  />
                  <span className="w-8 text-right tabular-nums">
                    {Math.round(bgmVolume * 100)}%
                  </span>
                </div>
              )}
            </div>

            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
              {BGM_TRACKS.map((track) => {
                const active = selectedBgmId === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => setSelectedBgmId(track.id)}
                    className={`min-h-[38px] shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#FFB703] text-[#1E293B] shadow-[0_2px_0_#D98A00]'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {track.id === 'off' && <VolumeX className="h-3.5 w-3.5" />}
                    <span>{isTw ? track.labelTw : track.labelCn}</span>
                  </button>
                );
              })}
            </div>
          </div>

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
                  const countForMins = STORY_COUNT_BY_MINUTES[mins] ?? 8;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => handleTimerSelect(mins)}
                      className={`min-h-[48px] rounded-xl px-1.5 py-1 text-sm font-extrabold transition cursor-pointer flex flex-col items-center justify-center leading-tight ${
                        active
                          ? 'bg-[#FDE68A] text-[#1E1B4B] shadow-sm'
                          : 'bg-white/10 text-[#E0DEFA] hover:bg-white/20'
                      }`}
                    >
                      <span>{mins} {copy.radioMinutes}</span>
                      <span className={`text-[10px] font-bold ${active ? 'text-[#312E81]' : 'text-[#C7C3F0]'}`}>
                        {countForMins} {isTw ? '則故事' : '则故事'}
                      </span>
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
                {isTw ? '真人級情感語音 · 零機械音' : '真人级情感语音 · 零机械音'}
              </span>
            </div>

            <div className="space-y-2">
              {chapters.map((seg, idx) => {
                const isCurrent = idx === currentSegIndex;
                const isSegReady = Boolean(audioUrls[idx]);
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
                    disabled={isLoading}
                    onClick={() => handleSelectChapter(idx)}
                    data-testid={`bedtime-chapter-${idx}`}
                    className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-left transition cursor-pointer disabled:opacity-70 disabled:cursor-wait ${
                      isCurrent && hasRecordedShow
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
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-extrabold text-[#FDE68A]">
                      {isCurrent && isPlaying ? (
                        isTw ? (
                          '播講中'
                        ) : (
                          '播讲中'
                        )
                      ) : isSegReady ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" />
                          <span>#{idx + 1}</span>
                        </>
                      ) : (
                        `#${idx + 1}`
                      )}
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
