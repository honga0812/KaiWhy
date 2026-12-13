import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Keyboard,
  Loader2,
  Mic,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import { getCopy, t, THEME_MAP } from '../data/i18n';
import { evaluateSpokenAnswer, type OralEvalResponse } from '../services/aiBackendClient';
import { getCardArtDataUrl } from '../services/cardArtGenerator';
import { speechService, type AudioRecorderHandle } from '../services/speechService';
import type { AgeTier, Locale, QuestionCard } from '../types/kaiwhy';

export interface DailyQuizCardProps {
  card: QuestionCard;
  locale: Locale;
  ageTier: AgeTier;
  onKnowIt: (card: QuestionCard) => void;
  onTellMe: (card: QuestionCard) => void;
  onNextQuestion: () => void;
  onOralEvaluated?: (card: QuestionCard, evalRes: OralEvalResponse) => void;
}

const STAR_PARTICLES = [
  { top: '8%', left: '12%', delay: '0ms', size: 'w-5 h-5' },
  { top: '14%', right: '14%', delay: '80ms', size: 'w-6 h-6' },
  { top: '42%', left: '5%', delay: '140ms', size: 'w-4 h-4' },
  { top: '38%', right: '6%', delay: '180ms', size: 'w-5 h-5' },
  { bottom: '18%', left: '18%', delay: '100ms', size: 'w-5 h-5' },
  { bottom: '14%', right: '18%', delay: '220ms', size: 'w-6 h-6' },
];

export const DailyQuizCard: React.FC<DailyQuizCardProps> = ({
  card,
  locale,
  ageTier,
  onKnowIt,
  onTellMe,
  onNextQuestion,
  onOralEvaluated,
}) => {
  const copy = getCopy(locale);
  const theme = THEME_MAP[card.theme];
  const tier = card.tiers[ageTier];
  const artUrl =
    card.imageUrl ||
    getCardArtDataUrl(card.illustrationKey, card.theme, card.customSvg, card.id);

  const [verified, setVerified] = useState(false);
  const [isSpeakingVerify, setIsSpeakingVerify] = useState(false);
  const [oralPhase, setOralPhase] = useState<'idle' | 'recording' | 'evaluating'>('idle');
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [oralHint, setOralHint] = useState<string | null>(null);
  const [showTypedOral, setShowTypedOral] = useState(false);
  const [typedOralText, setTypedOralText] = useState('');
  const [oralResult, setOralResult] = useState<OralEvalResponse | null>(null);
  const recorderRef = useRef<AudioRecorderHandle | null>(null);

  useEffect(() => {
    setVerified(false);
    setIsSpeakingVerify(false);
    setOralPhase('idle');
    setRecordingSeconds(0);
    setOralHint(null);
    setShowTypedOral(false);
    setTypedOralText('');
    setOralResult(null);
    recorderRef.current?.cancel();
    recorderRef.current = null;
  }, [card.id]);

  // Live recording timer (0:00, 0:01, ...)
  useEffect(() => {
    if (oralPhase !== 'recording') {
      setRecordingSeconds(0);
      return;
    }
    setRecordingSeconds(0);
    const id = window.setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [oralPhase]);

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleCancelRecording = () => {
    recorderRef.current?.cancel();
    recorderRef.current = null;
    setOralPhase('idle');
    setRecordingSeconds(0);
  };

  const handleTypedOralSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = typedOralText.trim();
    if (!trimmed) return;
    speechService.unlockAudio();
    const isClose = trimmed.length >= 4;
    const shortVerify = t(tier.shortVerifyZh, locale);
    const evalRes: OralEvalResponse = {
      childSaid: trimmed,
      isClose,
      score: isClose ? 92 : 82,
      starsAwarded: isClose ? 2 : 1,
      feedbackText:
        locale === 'zh-TW'
          ? `你好棒，很清楚地說出了自己的想法！${shortVerify}`
          : `你好棒，很清楚地说出了自己的想法！${shortVerify}`,
    };
    setOralResult(evalRes);
    setVerified(true);
    setShowTypedOral(false);
    setOralHint(null);
    setTypedOralText('');
    if (onOralEvaluated) {
      onOralEvaluated(card, evalRes);
    } else {
      onKnowIt(card);
      speechService.speak(evalRes.feedbackText, {
        lang: locale,
        onStart: () => setIsSpeakingVerify(true),
        onEnd: () => setIsSpeakingVerify(false),
      });
    }
  };

  const handleOralToggle = async () => {
    if (oralPhase === 'evaluating') return;
    // Synchronously unlock audio inside the user click gesture so async TTS never gets blocked
    speechService.unlockAudio();

    if (oralPhase === 'recording') {
      const handle = recorderRef.current;
      recorderRef.current = null;
      if (!handle) {
        setOralPhase('idle');
        return;
      }
      setOralPhase('evaluating');
      setOralHint(null);
      try {
        const blob = await handle.stop();
        if (!blob || blob.size < 400) {
          setOralHint(
            locale === 'zh-TW'
              ? '剛剛錄音時間太短囉，靠近麥克風多說幾秒，或直接打字說給老師聽！'
              : '刚刚录音时间太短哦，靠近麦克风多说几秒，或直接打字说给老师听！',
          );
          setShowTypedOral(true);
          return;
        }
        const evalRes = await evaluateSpokenAnswer({
          audioBlob: blob,
          question: t(card.questionZh, locale),
          referenceAnswer: t(tier.answerZh, locale),
          locale,
        });
        setOralResult(evalRes);
        setVerified(true);
        setShowTypedOral(false);
        setOralHint(null);
        if (onOralEvaluated) {
          onOralEvaluated(card, evalRes);
        } else {
          onKnowIt(card);
          speechService.speak(evalRes.feedbackText, {
            lang: locale,
            onStart: () => setIsSpeakingVerify(true),
            onEnd: () => setIsSpeakingVerify(false),
          });
        }
      } catch {
        setOralHint(
          locale === 'zh-TW'
            ? '目前語音評分服務暫時無法連線，可以直接打字說給老師聽喔！'
            : '目前语音评分服务暂时无法连接，可以直接打字说给老师听哦！',
        );
        setShowTypedOral(true);
      } finally {
        setOralPhase('idle');
      }
      return;
    }

    if (!speechService.isMicRecordingSupported()) {
      setOralHint(
        locale === 'zh-TW'
          ? '麥克風錄音需要在 HTTPS 或 localhost 環境並允許權限；你可以先直接打字說給老師聽！'
          : '麦克风录音需要在 HTTPS 或 localhost 环境并允许权限；你可以先直接打字说给老师听！',
      );
      setShowTypedOral(true);
      return;
    }
    try {
      setOralHint(null);
      setShowTypedOral(false);
      const handle = await speechService.startAudioRecording();
      recorderRef.current = handle;
      setOralPhase('recording');
    } catch {
      setOralHint(
        locale === 'zh-TW'
          ? '沒有取得麥克風權限（若用手機區域網 HTTP 連線請改用 HTTPS / localhost），也可以直接打字說給老師聽！'
          : '没有取得麦克风权限（若用手机局域网 HTTP 连接请改用 HTTPS / localhost），也可以直接打字说给老师听！',
      );
      setShowTypedOral(true);
    }
  };

  const handleKnowIt = () => {
    speechService.unlockAudio();
    if (!verified) {
      setVerified(true);
      onKnowIt(card);
    }
    const verifyText = t(tier.shortVerifyZh, locale);
    speechService.speak(verifyText, {
      lang: locale,
      onStart: () => setIsSpeakingVerify(true),
      onEnd: () => setIsSpeakingVerify(false),
    });
  };

  const handleNext = () => {
    speechService.stop();
    setVerified(false);
    setIsSpeakingVerify(false);
    onNextQuestion();
  };

  const handleTellMe = () => {
    speechService.unlockAudio();
    speechService.stop();
    onTellMe(card);
  };

  return (
    <section
      aria-label={copy.dailyQuizBadge}
      className="storybook-card relative overflow-hidden p-5 sm:p-7 bg-gradient-to-br from-[#FFFDF7] via-[#FFFDF7] to-[#FFF7E6]"
      data-testid="daily-quiz-card"
    >
      {/* Joyful star-burst celebration overlay when "我知道！" is tapped */}
      {verified && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {STAR_PARTICLES.map((p, idx) => (
            <Star
              key={idx}
              style={{
                top: p.top,
                left: p.left,
                right: p.right,
                bottom: p.bottom,
                animationDelay: p.delay,
              }}
              className={`absolute ${p.size} fill-[#FFB703] text-[#D98A00] animate-kai-pop opacity-90`}
            />
          ))}
        </div>
      )}

      {/* Top Row: Badge + Theme + Next Question Button */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFB703]/20 border-2 border-[#FFB703]/50 text-[#9A5B00] font-black text-sm">
            <Sparkles className="w-4 h-4 text-[#D98A00]" />
            {copy.dailyQuizBadge}
          </span>
          <span
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold border"
            style={{
              backgroundColor: theme.bgColor,
              borderColor: theme.borderColor,
              color: theme.color,
            }}
          >
            <span>{theme.emoji}</span>
            <span>{t(theme.label, locale)}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleNext}
          className="min-h-[44px] px-3.5 py-1.5 rounded-2xl bg-[#FFFDF7] border-2 border-[#E8DFC8] text-[#526277] hover:text-[#1E293B] hover:bg-[#FFF7E6] font-extrabold text-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          data-testid="daily-quiz-next-btn"
        >
          <RefreshCw className="w-4 h-4" />
          <span>{copy.btnNextQuestion}</span>
        </button>
      </div>

      {/* Main Content: Preview Illustration + Question */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 items-center">
        {/* Preview Illustration */}
        <div className="md:col-span-5">
          <button
            type="button"
            onClick={handleTellMe}
            className="group relative block w-full aspect-[400/260] rounded-[22px] overflow-hidden border-2 border-[#EFE4CA] shadow-sm focus:outline-none focus:ring-4 focus:ring-[#38BDF8]/40 cursor-pointer"
            aria-label={t(card.questionZh, locale)}
          >
            <img
              src={artUrl}
              alt={t(card.questionZh, locale)}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
            {card.isFirstDiscoverer && (
              <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#FFB703] text-[#1E293B] text-xs font-black shadow-sm">
                {copy.answerFirstDiscovererBadge}
              </span>
            )}
          </button>
        </div>

        {/* Question + Interactive Controls */}
        <div className="md:col-span-7 flex flex-col gap-4">
          <div>
            <p className="text-sm font-extrabold text-[#526277] mb-1">
              {copy.dailyQuizTitle}
            </p>
            <h1 className="text-2xl sm:text-3xl font-black text-[#1E293B] leading-snug">
              {t(card.questionZh, locale)}
            </h1>
            <p className="mt-1 text-base font-bold text-[#0284C7]/85">
              {card.questionEn}
            </p>
          </div>

          {!verified ? (
            <div className="space-y-3 pt-1">
              <div className="flex flex-col sm:flex-row gap-3.5">
                <button
                  type="button"
                  onClick={handleKnowIt}
                  disabled={oralPhase !== 'idle'}
                  className="btn-squishy btn-squishy-mint flex-1 min-h-[60px] px-5 py-3.5 text-lg sm:text-xl disabled:opacity-50"
                  data-testid="daily-quiz-know-btn"
                >
                  <CheckCircle2 className="w-6 h-6 shrink-0" />
                  <span>{copy.btnKnowIt}</span>
                </button>

                <button
                  type="button"
                  onClick={handleTellMe}
                  disabled={oralPhase !== 'idle'}
                  className="btn-squishy btn-squishy-amber flex-1 min-h-[60px] px-5 py-3.5 text-lg sm:text-xl disabled:opacity-50"
                  data-testid="daily-quiz-tell-btn"
                >
                  <Volume2 className="w-6 h-6 shrink-0" />
                  <span>{copy.btnTellMe}</span>
                </button>
              </div>

              {/* Live Recording Banner with Timer + Big Coral Submit Button */}
              {oralPhase === 'recording' ? (
                <div
                  className="animate-kai-pop rounded-[22px] bg-[#FFF0F2] border-2 border-[#FF6B6B]/55 p-3.5 space-y-3"
                  data-testid="oral-recording-banner"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm sm:text-base font-black text-[#D94848]">
                      <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF6B6B] opacity-75" />
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-[#FF6B6B]" />
                      </span>
                      <span>
                        {locale === 'zh-TW'
                          ? '正在錄音中，大聲說出你的想法吧！'
                          : '正在录音中，大声说出你的想法吧！'}
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#FF6B6B]/40 text-sm font-black text-[#D94848] tabular-nums">
                      {formatDuration(recordingSeconds)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void handleOralToggle()}
                      className="btn-squishy btn-squishy-coral flex-1 min-h-[56px] px-4 py-2.5 text-base sm:text-lg"
                      data-testid="daily-quiz-oral-btn"
                    >
                      <Square className="w-4 h-4 fill-current" />
                      <span>
                        {locale === 'zh-TW'
                          ? '說完了，送給老師點評！'
                          : '说完了，送给老师点评！'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelRecording}
                      className="btn-squishy btn-squishy-paper min-h-[56px] px-3.5 text-sm text-[#526277]"
                      aria-label={locale === 'zh-TW' ? '取消錄音' : '取消录音'}
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleOralToggle()}
                  disabled={oralPhase === 'evaluating'}
                  className="btn-squishy btn-squishy-sky w-full min-h-[52px] px-4 py-2.5 text-sm sm:text-base"
                  data-testid="daily-quiz-oral-btn"
                >
                  {oralPhase === 'evaluating' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {locale === 'zh-TW'
                          ? '老師正在認真聽你的回答...'
                          : '老师正在认真听你的回答...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4" />
                      <span>
                        {locale === 'zh-TW'
                          ? '🎤 我來說給老師聽（AI 語音鼓勵點評）'
                          : '🎤 我来说给老师听（AI 语音鼓励点评）'}
                      </span>
                    </>
                  )}
                </button>
              )}

              {/* Friendly Warm Hint + Inline "直接打字說給老師聽" Fallback (NEVER jumps away!) */}
              {(oralHint || showTypedOral) && oralPhase === 'idle' && (
                <div
                  className="animate-kai-pop rounded-[22px] bg-[#FFF7E6] border-2 border-[#FFB703]/55 p-3.5 space-y-2.5"
                  data-testid="oral-typed-fallback"
                >
                  {oralHint && (
                    <p className="text-xs sm:text-sm font-extrabold text-[#9A5B00] leading-relaxed">
                      💡 {oralHint}
                    </p>
                  )}
                  <form onSubmit={handleTypedOralSubmit} className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Keyboard className="w-4 h-4 text-[#8A99AD] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={typedOralText}
                        onChange={(e) => setTypedOralText(e.target.value)}
                        placeholder={
                          locale === 'zh-TW'
                            ? '直接打字說給老師聽（例如：因為太陽光...）'
                            : '直接打字说给老师听（例如：因为太阳光...）'
                        }
                        className="w-full min-h-[48px] pl-10 pr-3.5 rounded-2xl bg-white border-2 border-[#E8DFC8] focus:border-[#38BDF8] focus:outline-none text-sm sm:text-base font-bold text-[#1E293B]"
                        data-testid="oral-typed-input"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={!typedOralText.trim()}
                      className="btn-squishy btn-squishy-mint min-h-[48px] px-4 text-sm sm:text-base shrink-0"
                      data-testid="oral-typed-submit"
                    >
                      <Send className="w-4 h-4" />
                      <span>{locale === 'zh-TW' ? '送給老師點評' : '送给老师点评'}</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <div
              className="animate-kai-pop rounded-[22px] bg-[#ECFDF5] border-2 border-[#2EC4B6]/50 p-4 sm:p-5 space-y-3"
              data-testid="daily-quiz-verified-box"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2EC4B6] text-white font-black text-sm">
                    <Sparkles className="w-4 h-4" />
                    {copy.knowItCelebrate}
                  </span>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFB703]/25 text-[#9A5B00] font-black text-sm border border-[#FFB703]/60">
                    <Star className="w-4 h-4 fill-[#FFB703] text-[#D98A00]" />
                    {copy.knowItStarEarned}
                  </span>
                </div>

                {isSpeakingVerify && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#169C8F]">
                    <Volume2 className="w-4 h-4 animate-pulse" />
                    {locale === 'zh-TW' ? '老師驗證中...' : '老师验证中...'}
                  </span>
                )}
              </div>

              {oralResult && (
                <div className="space-y-1.5 rounded-2xl bg-white/90 border border-[#2EC4B6]/40 p-3">
                  <div className="flex items-center justify-between text-xs font-black text-[#169C8F]">
                    <span>
                      {oralResult.childSaid
                        ? locale === 'zh-TW'
                          ? `你剛剛說：「${oralResult.childSaid}」`
                          : `你刚刚说：「${oralResult.childSaid}」`
                        : locale === 'zh-TW'
                          ? 'AI 老師語音點評'
                          : 'AI 老师语音点评'}
                    </span>
                    <span className="rounded-full bg-[#FFB703] px-2.5 py-0.5 text-[#1E293B]">
                      {oralResult.score} {locale === 'zh-TW' ? '分！' : '分！'}
                    </span>
                  </div>
                  <p className="text-base font-bold text-[#1E293B] leading-relaxed">
                    {oralResult.feedbackText}
                  </p>
                </div>
              )}

              {!oralResult && (
                <p className="text-lg font-bold text-[#1E293B] leading-relaxed">
                  {t(tier.shortVerifyZh, locale)}
                </p>
              )}

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleNext}
                  className="btn-squishy btn-squishy-mint min-h-[56px] px-5 py-3 text-base sm:text-lg"
                >
                  <RefreshCw className="w-5 h-5" />
                  <span>{copy.btnNextQuestion}</span>
                </button>
                <button
                  type="button"
                  onClick={handleTellMe}
                  className="btn-squishy btn-squishy-paper min-h-[56px] px-5 py-3 text-base sm:text-lg"
                >
                  <Volume2 className="w-5 h-5 text-[#0284C7]" />
                  <span>
                    {locale === 'zh-TW' ? '聽完整繪本講解' : '听完整绘本讲解'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
