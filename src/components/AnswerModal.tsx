import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookMarked,
  Check,
  Crown,
  Download,
  MessageCircleHeart,
  Paintbrush,
  Send,
  Sparkles,
  Square,
  Star,
  Trash2,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { getCopy, t, THEME_MAP } from '../data/i18n';
import type { OralEvalResponse } from '../services/aiBackendClient';
import { getCardArtDataUrl } from '../services/cardArtGenerator';
import type { AskResult } from '../services/semanticEngine';
import { speechService } from '../services/speechService';
import type { AgeTier, Friend, Locale, QuestionCard } from '../types/kaiwhy';

export interface AnswerModalProps {
  card: QuestionCard | null;
  askResult?: AskResult | null;
  oralEvalResult?: OralEvalResponse | null;
  locale: Locale;
  ageTier: AgeTier;
  isPro?: boolean;
  magicArtCards?: number;
  friends?: Friend[];
  isMastered: boolean;
  getCardById: (id: string) => QuestionCard | undefined;
  onClose: () => void;
  onAskFollowUp: (questionText: string, followUpCardId?: string) => void;
  onToggleMastered: (questionId: string) => void;
  onDeleteCard?: (questionId: string) => void;
  onRedeemMagicArtCard?: (questionId: string) => Promise<boolean>;
  onSendFriendChallenge?: (friendId: string, card: QuestionCard) => void;
  onOpenPaywall?: (feature?: string) => void;
}

type TeacherLang = 'zh' | 'en';

export const AnswerModal: React.FC<AnswerModalProps> = ({
  card,
  askResult,
  oralEvalResult,
  locale,
  ageTier,
  isPro = true,
  magicArtCards = 0,
  friends = [],
  isMastered,
  getCardById,
  onClose,
  onAskFollowUp,
  onToggleMastered,
  onDeleteCard,
  onRedeemMagicArtCard,
  onSendFriendChallenge,
  onOpenPaywall,
}) => {
  const [teacherLang, setTeacherLang] = useState<TeacherLang>('zh');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [justFlipped, setJustFlipped] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isRedeemingArt, setIsRedeemingArt] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [showQuizFriends, setShowQuizFriends] = useState(false);
  const [sentFriendIds, setSentFriendIds] = useState<string[]>([]);

  // Pull freshest card from store so async customSvg updates immediately trigger the magic flip
  const liveCard = useMemo(() => {
    if (!card) return null;
    return getCardById(card.id) ?? card;
  }, [card, getCardById]);

  const isFreshlyGenerating = Boolean(
    liveCard &&
      askResult &&
      !askResult.matched &&
      !askResult.isSafetyRedirect &&
      !liveCard.imageUrl &&
      !liveCard.customSvg,
  );

  // Track transition from drawing shimmer -> generated real image / SVG to play the magic flip animation
  useEffect(() => {
    if ((liveCard?.imageUrl || liveCard?.customSvg) && askResult && !askResult.matched) {
      setJustFlipped(true);
      const timer = window.setTimeout(() => setJustFlipped(false), 900);
      const handleDownloadCardArt = async () => {
    if (!artUrl || !liveCard || downloadStatus === 'saving') return;
    setDownloadStatus('saving');
    try {
      let blob: Blob;
      if (artUrl.startsWith('data:image/svg+xml')) {
        // Rasterize SVG card to crisp PNG so iOS/Android Photos accepts it natively
        blob = await new Promise<Blob>((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 1200;
            canvas.height = 900;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('Canvas unavailable'));
              return;
            }
            ctx.fillStyle = '#FFFDF7';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encode failed'))), 'image/png');
          };
          img.onerror = () => reject(new Error('SVG load failed'));
          img.src = artUrl;
        });
      } else {
        const res = await fetch(artUrl, { mode: 'cors' });
        if (!res.ok) throw new Error('Fetch failed');
        blob = await res.blob();
      }

      const ext = blob.type.includes('jpeg') ? 'jpg' : 'png';
      const safeTitle = (t(liveCard.questionZh, locale) || 'kaiwhy-card')
        .replace(/[\\/:*?"<>|\s]+/g, '_')
        .slice(0, 32);
      const filename = `KaiWhy_${safeTitle}.${ext}`;
      const file = new File([blob], filename, { type: blob.type || 'image/png' });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: t(liveCard.questionZh, locale),
        });
      } else {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      }

      setDownloadStatus('saved');
      window.setTimeout(() => setDownloadStatus('idle'), 2200);
    } catch {
      setDownloadStatus('idle');
    }
  };

  return () => window.clearTimeout(timer);
    }
    setJustFlipped(false);
    return undefined;
  }, [liveCard?.id, liveCard?.imageUrl, liveCard?.customSvg, askResult]);

  // Reset to Chinese teacher mode when opening a new card
  useEffect(() => {
    setTeacherLang('zh');
    setConfirmDelete(false);
    setIsRedeemingArt(false);
    setShowQuizFriends(false);
    setSentFriendIds([]);
  }, [liveCard?.id]);

  // "先聲後畫": Immediately play warm teacher voice on card open or language switch
  // When opened from oral evaluation in zh mode, play the teacher's warm feedback voice first!
  useEffect(() => {
    if (!liveCard) {
      speechService.stop();
      setIsSpeaking(false);
      return;
    }

    const tier = liveCard.tiers[ageTier];
    const spokenText =
      teacherLang === 'en'
        ? tier.answerEn
        : oralEvalResult?.feedbackText
          ? oralEvalResult.feedbackText
          : t(tier.answerZh, locale);
    const ttsLang = teacherLang === 'en' ? 'en-US' : locale;

    speechService.speak(spokenText, {
      lang: ttsLang,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });

    const handleDownloadCardArt = async () => {
    if (!artUrl || !liveCard || downloadStatus === 'saving') return;
    setDownloadStatus('saving');
    try {
      let blob: Blob;
      if (artUrl.startsWith('data:image/svg+xml')) {
        // Rasterize SVG card to crisp PNG so iOS/Android Photos accepts it natively
        blob = await new Promise<Blob>((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 1200;
            canvas.height = 900;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('Canvas unavailable'));
              return;
            }
            ctx.fillStyle = '#FFFDF7';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encode failed'))), 'image/png');
          };
          img.onerror = () => reject(new Error('SVG load failed'));
          img.src = artUrl;
        });
      } else {
        const res = await fetch(artUrl, { mode: 'cors' });
        if (!res.ok) throw new Error('Fetch failed');
        blob = await res.blob();
      }

      const ext = blob.type.includes('jpeg') ? 'jpg' : 'png';
      const safeTitle = (t(liveCard.questionZh, locale) || 'kaiwhy-card')
        .replace(/[\\/:*?"<>|\s]+/g, '_')
        .slice(0, 32);
      const filename = `KaiWhy_${safeTitle}.${ext}`;
      const file = new File([blob], filename, { type: blob.type || 'image/png' });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: t(liveCard.questionZh, locale),
        });
      } else {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      }

      setDownloadStatus('saved');
      window.setTimeout(() => setDownloadStatus('idle'), 2200);
    } catch {
      setDownloadStatus('idle');
    }
  };

  return () => {
      speechService.stop();
      setIsSpeaking(false);
    };
  }, [liveCard?.id, ageTier, locale, teacherLang, oralEvalResult]);

  if (!liveCard) return null;

  const copy = getCopy(locale);
  const theme = THEME_MAP[liveCard.theme];
  const tier = liveCard.tiers[ageTier];
  const artUrl =
    liveCard.imageUrl ||
    getCardArtDataUrl(
      liveCard.illustrationKey,
      liveCard.theme,
      liveCard.customSvg,
      liveCard.id,
    );

  const handleToggleSpeech = () => {
    speechService.unlockAudio();
    if (isSpeaking) {
      speechService.stop();
      setIsSpeaking(false);
      return;
    }
    const spokenText =
      teacherLang === 'en' ? tier.answerEn : t(tier.answerZh, locale);
    speechService.speak(spokenText, {
      lang: teacherLang === 'en' ? 'en-US' : locale,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  const handleSpeakKeyword = (word: string) => {
    speechService.unlockAudio();
    speechService.speak(word, {
      lang: 'en-US',
      rate: 0.82,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  const handleClose = () => {
    speechService.stop();
    onClose();
  };

  // Build up to 3 clickable follow-up chips from followUpIds + followUpPrompts
  const followUpItems: { label: string; cardId?: string }[] = [];
  const seenLabels = new Set<string>();

  for (const fid of liveCard.followUpIds) {
    const target = getCardById(fid);
    if (target) {
      const label = t(target.questionZh, locale);
      if (!seenLabels.has(label)) {
        seenLabels.add(label);
        followUpItems.push({ label, cardId: target.id });
      }
    }
  }
  for (const prompt of liveCard.followUpPrompts) {
    if (followUpItems.length >= 3) break;
    const label = t(prompt, locale);
    if (!seenLabels.has(label)) {
      seenLabels.add(label);
      followUpItems.push({ label });
    }
  }

  const handleDownloadCardArt = async () => {
    if (!artUrl || !liveCard || downloadStatus === 'saving') return;
    setDownloadStatus('saving');
    try {
      let blob: Blob;
      if (artUrl.startsWith('data:image/svg+xml')) {
        // Rasterize SVG card to crisp PNG so iOS/Android Photos accepts it natively
        blob = await new Promise<Blob>((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 1200;
            canvas.height = 900;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('Canvas unavailable'));
              return;
            }
            ctx.fillStyle = '#FFFDF7';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encode failed'))), 'image/png');
          };
          img.onerror = () => reject(new Error('SVG load failed'));
          img.src = artUrl;
        });
      } else {
        const res = await fetch(artUrl, { mode: 'cors' });
        if (!res.ok) throw new Error('Fetch failed');
        blob = await res.blob();
      }

      const ext = blob.type.includes('jpeg') ? 'jpg' : 'png';
      const safeTitle = (t(liveCard.questionZh, locale) || 'kaiwhy-card')
        .replace(/[\\/:*?"<>|\s]+/g, '_')
        .slice(0, 32);
      const filename = `KaiWhy_${safeTitle}.${ext}`;
      const file = new File([blob], filename, { type: blob.type || 'image/png' });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: t(liveCard.questionZh, locale),
        });
      } else {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      }

      setDownloadStatus('saved');
      window.setTimeout(() => setDownloadStatus('idle'), 2200);
    } catch {
      setDownloadStatus('idle');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-[#1E293B]/55 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t(liveCard.questionZh, locale)}
      onClick={handleClose}
      data-testid="answer-modal"
    >
      <div
        className="storybook-card relative w-full max-w-2xl h-[96dvh] sm:h-auto sm:max-h-[92vh] rounded-t-[32px] rounded-b-none sm:rounded-[28px] overflow-y-auto bg-[#FFFDF7] p-4 sm:p-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 sm:space-y-5 my-0 sm:my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag pill handle */}
        <div className="sm:hidden flex justify-center -mt-1 pb-1" aria-hidden="true">
          <div className="w-12 h-1.5 rounded-full bg-[#E2D6B8]" />
        </div>
        {/* Top Row: Theme + Status Badges + Close Button */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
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

            {askResult?.matched && !askResult.isSafetyRedirect && (
              <span
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EFF8FF] border border-[#38BDF8]/50 text-[#0369A1] text-xs font-black"
                data-testid="cache-hit-badge"
              >
                <Zap className="w-3.5 h-3.5 fill-[#38BDF8] text-[#0284C7]" />
                {copy.answerCacheHitBadge}
              </span>
            )}

            {liveCard.isFirstDiscoverer && (
              <span
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-[#FFB703] to-[#FFD166] text-[#1E293B] text-xs font-black shadow-xs border border-[#D98A00]/40"
                data-testid="first-discoverer-badge"
              >
                <Award className="w-3.5 h-3.5" />
                {copy.answerFirstDiscovererBadge}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-11 h-11 rounded-2xl bg-[#FFF7E6] border-2 border-[#E8DFC8] text-[#526277] hover:text-[#1E293B] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            aria-label={copy.close}
            data-testid="answer-modal-close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Celebratory Oral Evaluation Banner (when opened from 「我來說給老師聽」) */}
        {oralEvalResult && (
          <div
            className="animate-kai-pop rounded-[24px] bg-gradient-to-br from-[#ECFDF5] via-[#FFFDF7] to-[#FFF7E6] border-2 border-[#2EC4B6]/60 p-4 sm:p-5 space-y-2.5 shadow-sm"
            data-testid="oral-eval-banner"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2EC4B6] text-white text-xs sm:text-sm font-black">
                  <Sparkles className="w-4 h-4" />
                  {oralEvalResult.isClose
                    ? locale === 'zh-TW'
                      ? '太厲害了！自動收錄圖鑑並標記「已掌握 ⭐」'
                      : '太厉害了！自动收录图鉴并标记「已掌握 ⭐」'
                    : locale === 'zh-TW'
                      ? '勇氣滿分！已收錄進你的好奇心圖鑑 📚'
                      : '勇气满分！已收录进你的好奇心图鉴 📚'}
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFB703] text-[#1E293B] text-xs sm:text-sm font-black">
                  <Star className="w-3.5 h-3.5 fill-[#1E293B]" />
                  {oralEvalResult.score} {locale === 'zh-TW' ? '分' : '分'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  speechService.unlockAudio();
                  speechService.speak(oralEvalResult.feedbackText, {
                    lang: locale,
                    onStart: () => setIsSpeaking(true),
                    onEnd: () => setIsSpeaking(false),
                  });
                }}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#2EC4B6]/50 text-xs font-black text-[#169C8F] hover:bg-[#ECFDF5] cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{locale === 'zh-TW' ? '重聽點評' : '重听点评'}</span>
              </button>
            </div>

            {oralEvalResult.childSaid && (
              <p className="text-xs sm:text-sm font-extrabold text-[#169C8F]">
                {locale === 'zh-TW'
                  ? `你剛剛說：「${oralEvalResult.childSaid}」`
                  : `你刚刚说：「${oralEvalResult.childSaid}」`}
              </p>
            )}

            <p className="text-base sm:text-lg font-bold text-[#1E293B] leading-relaxed">
              {oralEvalResult.feedbackText}
            </p>
          </div>
        )}

        {/* Baby-talk gentle clarification bubble */}
        {askResult?.babyTalkClarification && (
          <div
            className="rounded-2xl bg-[#FFF7E6] border-2 border-[#FFB703]/50 px-4 py-3 flex items-start gap-2.5 text-sm sm:text-base font-bold text-[#9A5B00]"
            data-testid="baby-talk-clarification"
          >
            <MessageCircleHeart className="w-5 h-5 shrink-0 mt-0.5 text-[#D98A00]" />
            <span>{t(askResult.babyTalkClarification, locale)}</span>
          </div>
        )}

        {/* Question Title */}
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-[#1E293B] leading-snug">
            {t(liveCard.questionZh, locale)}
          </h2>
          <p className="mt-1 text-base font-bold text-[#0284C7]/90">
            {liveCard.questionEn}
          </p>
        </div>

          {/* Illustration Stage: Instant SVG OR Enchanting Magic Drawing Shimmer -> Flip */}
        <div className="relative w-full aspect-[400/245] rounded-[24px] overflow-hidden border-2 border-[#EFE4CA] bg-[#FFF7E6]">
          {isFreshlyGenerating || isRedeemingArt ? (
            <div
              className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center bg-gradient-to-br from-[#FFF7E6] via-[#EFF8FF] to-[#F6EEFF] animate-pulse"
              data-testid="magic-drawing-shimmer"
            >
              <div className="w-16 h-16 rounded-full bg-[#FFB703]/25 border-2 border-[#FFB703] flex items-center justify-center animate-kai-float">
                <Paintbrush className="w-8 h-8 text-[#D98A00]" />
              </div>
              <p className="text-xl font-black text-[#1E293B]">
                ✨ {copy.answerDrawingShimmer}
              </p>
              <p className="text-sm font-bold text-[#526277]">
                {copy.answerDrawingSub}
              </p>
            </div>
          ) : (
            <div className={`w-full h-full ${justFlipped ? 'animate-magic-flip' : ''}`}>
              <img
                src={artUrl}
                alt={t(liveCard.questionZh, locale)}
                className="w-full h-full object-cover"
                data-testid="answer-storybook-art"
              />
            </div>
          )}

          {/* Magic Art Card Upgrade Button on SVG cards (redeems 1 card for real Gemini AI painting!) */}
          {!liveCard.imageUrl && !isFreshlyGenerating && !isRedeemingArt && !askResult?.isSafetyRedirect && onRedeemMagicArtCard && (
            <button
              type="button"
              onClick={async () => {
                if (magicArtCards <= 0) {
                  onOpenPaywall?.(
                    locale === 'zh-TW'
                      ? '今日魔法神圖卡已用完！免費版每日領 2 張，升級 VIP / Family Pass 每天領 20 張！'
                      : '今日魔法神图卡已用完！免费版每日领 2 张，升级 VIP / Family Pass 每天领 20 张！',
                  );
                  return;
                }
                setIsRedeemingArt(true);
                try {
                  await onRedeemMagicArtCard(liveCard.id);
                } finally {
                  setIsRedeemingArt(false);
                }
              }}
              className="absolute bottom-3 left-3 px-3 py-1.5 rounded-full bg-[#1E293B]/85 hover:bg-[#1E293B] border border-[#FFB703]/80 text-white text-xs font-black flex items-center gap-1.5 shadow-md backdrop-blur-sm cursor-pointer transition-transform active:scale-95"
              data-testid="redeem-magic-art-btn"
            >
              <Paintbrush className="w-3.5 h-3.5 text-[#FFB703]" />
              <span>
                {locale === 'zh-TW'
                  ? `用魔法神圖卡畫 AI 典藏插畫（餘 ${magicArtCards} 張）`
                  : `用魔法神图卡画 AI 典藏插画（余 ${magicArtCards} 张）`}
              </span>
            </button>
          )}

          {/* Save / Download Card Artwork to Phone or Tablet Album */}
          {artUrl && !isFreshlyGenerating && !isRedeemingArt && !askResult?.isSafetyRedirect && (
            <button
              type="button"
              onClick={handleDownloadCardArt}
              disabled={downloadStatus === 'saving'}
              data-testid="download-card-art-btn"
              className={`absolute top-3 left-3 px-3 py-1.5 rounded-full border text-xs font-black flex items-center gap-1.5 shadow-md backdrop-blur-sm cursor-pointer transition-transform active:scale-95 ${
                downloadStatus === 'saved'
                  ? 'bg-[#16A34A]/90 border-[#86EFAC] text-white'
                  : 'bg-[#FFFDF7]/92 hover:bg-white border-[#E8DFC8] text-[#1E293B]'
              }`}
            >
              {downloadStatus === 'saved' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Download className="w-3.5 h-3.5 text-[#0284C7]" />
              )}
              <span>
                {downloadStatus === 'saving'
                  ? locale === 'zh-TW'
                    ? '準備圖卡中...'
                    : '准备图卡中...'
                  : downloadStatus === 'saved'
                    ? locale === 'zh-TW'
                      ? '已保存圖卡'
                      : '已保存图卡'
                    : locale === 'zh-TW'
                      ? '下載保存到相簿'
                      : '下载保存到相册'}
              </span>
            </button>
          )}

          {/* First Discoverer Anonymous Attribution Stamp on Bottom-Right */}
          {liveCard.isFirstDiscoverer && liveCard.discovererLabel && (
            <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-[#FFFDF7]/95 border-2 border-[#FFB703] shadow-sm text-xs sm:text-sm font-black text-[#9A5B00] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#D98A00]" />
              <span>{t(liveCard.discovererLabel, locale)}</span>
            </div>
          )}
        </div>

        {/* Teacher Voice Controls + Bilingual Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-[#EFF8FF] border-2 border-[#38BDF8]/35 p-3">
          {/* Language Mode Pill Switch */}
          <div className="flex items-center gap-1.5 bg-[#FFFDF7] p-1 rounded-2xl border border-[#CBE7FA]">
            <button
              type="button"
              onClick={() => {
                speechService.unlockAudio();
                setTeacherLang('zh');
              }}
              className={`min-h-[44px] px-3.5 py-1.5 rounded-xl text-sm font-extrabold transition-all cursor-pointer ${
                teacherLang === 'zh'
                  ? 'bg-[#38BDF8] text-white shadow-[0_3px_0_#0284C7]'
                  : 'text-[#526277] hover:bg-[#EFF8FF]'
              }`}
              data-testid="teacher-lang-zh"
            >
              {copy.answerTeacherZh}
            </button>
            <button
              type="button"
              onClick={() => {
                speechService.unlockAudio();
                if (!isPro && onOpenPaywall) {
                  speechService.stop();
                  onOpenPaywall(
                    locale === 'zh-TW'
                      ? '升級 Pro 即可一鍵切換「純英文外教老師」沉浸朗讀！'
                      : '升级 Pro 即可一键切换「纯英文外教老师」沉浸朗读！',
                  );
                  return;
                }
                setTeacherLang('en');
              }}
              className={`min-h-[44px] px-3.5 py-1.5 rounded-xl text-sm font-extrabold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                teacherLang === 'en'
                  ? 'bg-[#2EC4B6] text-white shadow-[0_3px_0_#169C8F]'
                  : 'text-[#526277] hover:bg-[#ECFDF5]'
              }`}
              data-testid="teacher-lang-en"
            >
              <span>{copy.answerTeacherEn}</span>
              {!isPro && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFB703]/30 px-1.5 py-0.5 text-[10px] font-black text-[#9A5B00]">
                  <Crown className="w-3 h-3" />
                  Pro
                </span>
              )}
            </button>
          </div>

          {/* Speaking Indicator + Replay/Stop Button */}
          <button
            type="button"
            onClick={handleToggleSpeech}
            className={`btn-squishy min-h-[48px] px-4 py-2 text-sm sm:text-base ${
              isSpeaking ? 'btn-squishy-coral' : 'btn-squishy-amber'
            }`}
            data-testid="answer-voice-toggle"
          >
            {isSpeaking ? (
              <>
                <span className="flex items-end gap-0.5 h-4 mr-0.5" aria-hidden="true">
                  <span className="w-1 h-2 bg-white rounded-full animate-bounce" />
                  <span className="w-1 h-4 bg-white rounded-full animate-bounce [animation-delay:100ms]" />
                  <span className="w-1 h-3 bg-white rounded-full animate-bounce [animation-delay:200ms]" />
                </span>
                <Square className="w-4 h-4 fill-current" />
                <span>{copy.answerStopVoice}</span>
              </>
            ) : (
              <>
                <Volume2 className="w-5 h-5" />
                <span>{copy.answerReplayVoice}</span>
              </>
            )}
          </button>
        </div>

        {/* Bilingual Answer Body */}
        <div
          className="rounded-[22px] bg-[#FFF7E6]/75 border-2 border-[#F0E6CE] p-4 sm:p-5 space-y-3"
          data-testid="answer-body-text"
        >
          {teacherLang === 'zh' ? (
            <>
              <p className="text-lg sm:text-xl font-bold text-[#1E293B] leading-relaxed">
                {t(tier.answerZh, locale)}
              </p>
              <p className="text-sm sm:text-base font-semibold text-[#526277] leading-relaxed pt-2 border-t border-[#EFE4CA]">
                🇬🇧 {tier.answerEn}
              </p>
            </>
          ) : (
            <>
              <p className="text-lg sm:text-xl font-bold text-[#1E293B] leading-relaxed">
                {tier.answerEn}
              </p>
              <p className="text-sm sm:text-base font-semibold text-[#526277] leading-relaxed pt-2 border-t border-[#EFE4CA]">
                {t(tier.answerZh, locale)}
              </p>
            </>
          )}
        </div>

        {/* Highlighted English Keywords (Tap to Pronounce) */}
        {tier.keywordsEn.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-sm font-black text-[#526277] flex items-center gap-1.5">
              <span>🔤</span>
              <span>{copy.answerKeywordsTitle}</span>
            </h3>
            <div className="flex flex-wrap gap-2.5">
              {tier.keywordsEn.map((kw) => (
                <button
                  key={kw.word}
                  type="button"
                  onClick={() => handleSpeakKeyword(kw.word)}
                  className="btn-squishy btn-squishy-paper min-h-[52px] px-4 py-2 text-left flex items-center gap-2.5"
                >
                  <Volume2 className="w-5 h-5 text-[#0284C7] shrink-0" />
                  <div>
                    <div className="text-base font-black text-[#1E293B] leading-tight">
                      {kw.word}{' '}
                      <span className="text-xs font-bold text-[#526277]">
                        {kw.phonetic}
                      </span>
                    </div>
                    <div className="text-xs font-extrabold text-[#169C8F]">
                      {t(kw.meaningZh, locale)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Collection & Mastery Row + First Discoverer Delete */}
        {!askResult?.isSafetyRedirect && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#ECFDF5] border border-[#2EC4B6]/45 text-sm font-extrabold text-[#169C8F]">
              <BookMarked className="w-4 h-4" />
              {copy.answerCollectedBadge}
            </span>

            <div className="flex items-center gap-2">
              {liveCard.isFirstDiscoverer && onDeleteCard && (
                confirmDelete ? (
                  <div className="inline-flex items-center gap-1.5 rounded-2xl bg-[#FFF0F2] border-2 border-[#FF6B6B]/50 px-3 py-1.5">
                    <span className="text-xs font-black text-[#D94848]">
                      {locale === 'zh-TW' ? '確定刪除？' : '确定删除？'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2 py-1 rounded-xl bg-white text-xs font-bold text-[#526277] cursor-pointer"
                    >
                      {locale === 'zh-TW' ? '取消' : '取消'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        speechService.stop();
                        onDeleteCard(liveCard.id);
                        onClose();
                      }}
                      className="px-2.5 py-1 rounded-xl bg-[#FF6B6B] text-xs font-black text-white cursor-pointer"
                    >
                      {locale === 'zh-TW' ? '刪除' : '删除'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="btn-squishy btn-squishy-paper min-h-[52px] px-3.5 py-2 text-sm text-[#8A99AD] hover:text-[#D94848]"
                    title={locale === 'zh-TW' ? '首位發現家刪除問題' : '首位发现家删除问题'}
                  >
                    <Trash2 className="w-4 h-4" />
                    <span className="hidden sm:inline">
                      {locale === 'zh-TW' ? '刪除' : '删除'}
                    </span>
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() => onToggleMastered(liveCard.id)}
                className={`btn-squishy min-h-[52px] px-5 py-2.5 text-base ${
                  isMastered ? 'btn-squishy-amber' : 'btn-squishy-paper'
                }`}
                data-testid="toggle-mastered-btn"
              >
                <Star
                  className={`w-5 h-5 ${
                    isMastered ? 'fill-[#1E293B] text-[#1E293B]' : 'text-[#D98A00]'
                  }`}
                />
                <span>
                  {isMastered ? copy.answerMasteredBtn : copy.answerUnmasteredBtn}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Quiz-a-Friend Quick Bar ("🎯 考考好朋友！友情 +10 ❤️") */}
        {!askResult?.isSafetyRedirect && friends.length > 0 && onSendFriendChallenge && (
          <div className="rounded-[22px] bg-[#FFF5F7] border-2 border-[#FF6B6B]/30 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-black text-[#BE123C] flex items-center gap-1.5">
                <Send className="w-4 h-4 text-[#FF6B6B]" />
                <span>
                  {locale === 'zh-TW'
                    ? '考考好朋友！對方看解答雙方 +10 ❤️ 友情深度'
                    : '考考好朋友！对方看解答双方 +10 ❤️ 友情深度'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowQuizFriends((prev) => !prev)}
                className="text-xs font-black text-[#0284C7] hover:underline cursor-pointer shrink-0"
              >
                {showQuizFriends
                  ? locale === 'zh-TW'
                    ? '收起'
                    : '收起'
                  : locale === 'zh-TW'
                    ? '選朋友出題'
                    : '选朋友出题'}
              </button>
            </div>
            {showQuizFriends && (
              <div className="flex flex-wrap gap-2">
                {friends.map((fr) => {
                  const alreadySent = sentFriendIds.includes(fr.id);
                  const handleDownloadCardArt = async () => {
    if (!artUrl || !liveCard || downloadStatus === 'saving') return;
    setDownloadStatus('saving');
    try {
      let blob: Blob;
      if (artUrl.startsWith('data:image/svg+xml')) {
        // Rasterize SVG card to crisp PNG so iOS/Android Photos accepts it natively
        blob = await new Promise<Blob>((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 1200;
            canvas.height = 900;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('Canvas unavailable'));
              return;
            }
            ctx.fillStyle = '#FFFDF7';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encode failed'))), 'image/png');
          };
          img.onerror = () => reject(new Error('SVG load failed'));
          img.src = artUrl;
        });
      } else {
        const res = await fetch(artUrl, { mode: 'cors' });
        if (!res.ok) throw new Error('Fetch failed');
        blob = await res.blob();
      }

      const ext = blob.type.includes('jpeg') ? 'jpg' : 'png';
      const safeTitle = (t(liveCard.questionZh, locale) || 'kaiwhy-card')
        .replace(/[\\/:*?"<>|\s]+/g, '_')
        .slice(0, 32);
      const filename = `KaiWhy_${safeTitle}.${ext}`;
      const file = new File([blob], filename, { type: blob.type || 'image/png' });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: t(liveCard.questionZh, locale),
        });
      } else {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      }

      setDownloadStatus('saved');
      window.setTimeout(() => setDownloadStatus('idle'), 2200);
    } catch {
      setDownloadStatus('idle');
    }
  };

  return (
                    <button
                      key={fr.id}
                      type="button"
                      disabled={alreadySent}
                      onClick={() => {
                        onSendFriendChallenge(fr.id, liveCard);
                        setSentFriendIds((prev) => [...prev, fr.id]);
                      }}
                      className={`min-h-[42px] px-3.5 py-1.5 rounded-full border-2 text-xs sm:text-sm font-black transition-all cursor-pointer ${
                        alreadySent
                          ? 'bg-[#ECFDF5] border-[#2EC4B6] text-[#169C8F]'
                          : 'bg-white border-[#FF6B6B]/40 text-[#1E293B] hover:bg-[#FFE4EC]'
                      }`}
                    >
                      {alreadySent
                        ? `${fr.avatar} ${fr.name} ✓ +10 ❤️`
                        : `${fr.avatar} 考 ${fr.name}`}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Follow-up Curiosity Chain Bubbles ("你會想知道這個原因嗎？") */}
        {followUpItems.length > 0 && (
          <div className="pt-3 border-t-2 border-dashed border-[#EFE4CA] space-y-3">
            <h3 className="text-base font-black text-[#1E293B] flex items-center gap-1.5">
              <Sparkles className="w-5 h-5 text-[#FFB703]" />
              <span>{copy.answerFollowUpTitle}</span>
            </h3>
            <div className="flex flex-wrap gap-2.5">
              {followUpItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onAskFollowUp(item.label, item.cardId)}
                  className="btn-squishy btn-squishy-sky min-h-[52px] px-4 py-2.5 text-sm sm:text-base text-left"
                  data-testid="follow-up-chip"
                >
                  <span>✨ {item.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
