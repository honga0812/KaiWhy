import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, Mic, RefreshCw, Sparkles, Square, Star, Volume2 } from 'lucide-react';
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
  const [oralResult, setOralResult] = useState<OralEvalResponse | null>(null);
  const recorderRef = useRef<AudioRecorderHandle | null>(null);

  useEffect(() => {
    setVerified(false);
    setIsSpeakingVerify(false);
    setOralPhase('idle');
    setOralResult(null);
    recorderRef.current?.cancel();
    recorderRef.current = null;
  }, [card.id]);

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
      try {
        const blob = await handle.stop();
        if (!blob || blob.size < 600) {
          setOralPhase('idle');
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
        handleKnowIt();
      } finally {
        setOralPhase('idle');
      }
      return;
    }

    if (!speechService.isMicRecordingSupported()) {
      handleKnowIt();
      return;
    }
    try {
      const handle = await speechService.startAudioRecording();
      recorderRef.current = handle;
      setOralPhase('recording');
    } catch {
      handleKnowIt();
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

              {/* Optional AI Oral Answer Check ("🎤 我來說給老師聽") */}
              <button
                type="button"
                onClick={() => void handleOralToggle()}
                disabled={oralPhase === 'evaluating'}
                className={`btn-squishy w-full min-h-[52px] px-4 py-2.5 text-sm sm:text-base ${
                  oralPhase === 'recording' ? 'btn-squishy-coral' : 'btn-squishy-sky'
                }`}
                data-testid="daily-quiz-oral-btn"
              >
                {oralPhase === 'recording' ? (
                  <>
                    <Square className="w-4 h-4 fill-current" />
                    <span>
                      {locale === 'zh-TW'
                        ? '講完了！點這裡讓老師評分點評'
                        : '讲完了！点这里让老师评分点评'}
                    </span>
                  </>
                ) : oralPhase === 'evaluating' ? (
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
