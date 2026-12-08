import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Keyboard,
  Loader2,
  Lock,
  Mic,
  RotateCcw,
  Send,
  Sparkles,
  Square,
} from 'lucide-react';
import { getCopy } from '../data/i18n';
import { FREE_DAILY_ASK_LIMIT } from '../hooks/useKaiWhyStore';
import {
  transcribeAndRefineAudio,
  type AsrRefineResponse,
} from '../services/aiBackendClient';
import {
  speechService,
  type AudioRecorderHandle,
} from '../services/speechService';
import type { Locale } from '../types/kaiwhy';

export interface VoiceAskDockProps {
  locale: Locale;
  isPro: boolean;
  remainingFreeAsks: number;
  canAskToday: boolean;
  isAskingAi?: boolean;
  backendModel?: string | null;
  onAsk: (question: string) => void | Promise<void>;
  onOpenParentGate: () => void;
}

type VoicePhase = 'idle' | 'recording' | 'transcribing' | 'confirming';

export const VoiceAskDock: React.FC<VoiceAskDockProps> = ({
  locale,
  isPro,
  remainingFreeAsks,
  canAskToday,
  isAskingAi = false,
  backendModel,
  onAsk,
  onOpenParentGate,
}) => {
  const copy = getCopy(locale);
  const isTw = locale === 'zh-TW';

  const [showTextInput, setShowTextInput] = useState(false);
  const [textValue, setTextValue] = useState('');
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [transcribePercent, setTranscribePercent] = useState(0);
  const [pendingConfirm, setPendingConfirm] = useState<AsrRefineResponse | null>(null);
  const [editableQuestion, setEditableQuestion] = useState('');
  const [gentleHint, setGentleHint] = useState<string | null>(null);

  const recorderRef = useRef<AudioRecorderHandle | null>(null);
  const timerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      recorderRef.current?.cancel();
      recorderRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (showTextInput) {
      inputRef.current?.focus();
    }
  }, [showTextInput]);

  useEffect(() => {
    if (phase !== 'transcribing') {
      setTranscribePercent(0);
      return;
    }
    setTranscribePercent(15);
    const start = Date.now();
    const t = window.setInterval(() => {
      const elapsed = (Date.now() - start) / 1000;
      setTranscribePercent(Math.min(94, Math.round(15 + 79 * (1 - Math.exp(-elapsed / 2.6)))));
    }, 150);
    return () => window.clearInterval(t);
  }, [phase]);

  const stopTimer = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const submitQuestion = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned || isAskingAi) return;
    setGentleHint(null);
    setPendingConfirm(null);
    setEditableQuestion('');
    setPhase('idle');
    setTextValue('');
    void onAsk(cleaned);
  };

  const startRecording = async () => {
    if (!canAskToday) {
      setGentleHint(copy.askQuotaReachedTitle);
      return;
    }
    if (isAskingAi) return;

    if (!speechService.isMicRecordingSupported()) {
      setShowTextInput(true);
      setGentleHint(
        isTw
          ? '這個瀏覽器暫時不支援錄音，請直接打字或點上面的泡泡問老師喔！'
          : '这个浏览器暂时不支持录音，请直接打字或点上面的泡泡问老师哦！',
      );
      return;
    }

    setGentleHint(null);
    setPendingConfirm(null);

    try {
      const handle = await speechService.startAudioRecording();
      recorderRef.current = handle;
      setRecordSeconds(0);
      setPhase('recording');
      stopTimer();
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setShowTextInput(true);
      setPhase('idle');
      setGentleHint(
        isTw
          ? '請允許瀏覽器使用麥克風，或先用打字問老師喔！'
          : '请允许浏览器使用麦克风，或先用打字问老师哦！',
      );
    }
  };

  const stopRecordingAndTranscribe = async () => {
    stopTimer();
    const handle = recorderRef.current;
    recorderRef.current = null;
    if (!handle) {
      setPhase('idle');
      return;
    }

    setPhase('transcribing');
    try {
      const blob = await handle.stop();
      if (!blob || blob.size < 800) {
        setPhase('idle');
        setGentleHint(
          isTw
            ? '錄音太短囉！慢慢講完再按「說完了」送給老師喔。'
            : '录音太短啦！慢慢讲完再按「说完了」送给老师哦。',
        );
        return;
      }

      const refined = await transcribeAndRefineAudio(blob, locale);
      if (!refined.refinedQuestion.trim()) {
        setPhase('idle');
        setGentleHint(refined.confirmationPrompt);
        return;
      }

      setPendingConfirm(refined);
      setEditableQuestion(refined.refinedQuestion);
      setPhase('confirming');
    } catch {
      setPhase('idle');
      setShowTextInput(true);
      setGentleHint(
        isTw
          ? '本地 Whisper 語音服務連線中或剛啟動，可以再試一次，或先打字問老師！'
          : '本地 Whisper 语音服务连接中或刚启动，可以再试一次，或先打字问老师！',
      );
    }
  };

  const handleMicButtonClick = () => {
    if (phase === 'recording') {
      void stopRecordingAndTranscribe();
    } else if (phase === 'idle') {
      void startRecording();
    }
  };

  const handleReRecord = () => {
    setPendingConfirm(null);
    setEditableQuestion('');
    setPhase('idle');
    void startRecording();
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAskToday) {
      setGentleHint(copy.askQuotaReachedTitle);
      return;
    }
    submitQuestion(textValue);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-30 pointer-events-none"
      data-testid="voice-ask-dock"
    >
      <div className="max-w-3xl mx-auto px-2.5 sm:px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-5 bg-gradient-to-t from-[#FFFDF7] via-[#FFFDF7]/97 to-transparent">
        <div className="pointer-events-auto storybook-card p-3 sm:p-4 bg-[#FFFDF7]/98 backdrop-blur-md space-y-2.5 shadow-[0_10px_30px_rgba(30,41,59,0.12)]">
          {/* Step 2: AI Question Understanding Confirmation Card (prevents misheard questions!) */}
          {phase === 'confirming' && pendingConfirm && (
            <div
              className="rounded-[22px] bg-[#ECFDF5] border-2 border-[#2EC4B6] p-3.5 sm:p-4 space-y-3"
              data-testid="voice-confirm-card"
            >
              <div className="flex items-start gap-2">
                <span className="text-xl shrink-0">🦉</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-black text-[#169C8F]">
                    {isTw
                      ? '老師聽懂啦！確認一下你要問的問題：'
                      : '老师听懂啦！确认一下你要问的问题：'}
                  </p>
                  {pendingConfirm.wasRefined && pendingConfirm.rawTranscript && (
                    <p className="text-xs font-semibold text-[#526277] mt-0.5 truncate">
                      {isTw ? '原始語音：' : '原始语音：'}「{pendingConfirm.rawTranscript}」
                    </p>
                  )}
                </div>
              </div>

              <input
                type="text"
                value={editableQuestion}
                onChange={(e) => setEditableQuestion(e.target.value)}
                className="w-full min-h-[52px] px-4 rounded-2xl bg-[#FFFDF7] border-2 border-[#2EC4B6]/60 focus:border-[#0284C7] focus:outline-none text-lg sm:text-xl font-black text-[#1E293B]"
                data-testid="voice-confirm-input"
              />

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleReRecord}
                  className="btn-squishy btn-squishy-paper min-h-[54px] px-3 text-base"
                  data-testid="voice-rerecord-btn"
                >
                  <RotateCcw className="w-5 h-5" />
                  <span>{isTw ? '重說一次' : '重说一次'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => submitQuestion(editableQuestion)}
                  disabled={!editableQuestion.trim() || isAskingAi}
                  className="btn-squishy btn-squishy-mint min-h-[54px] px-3 text-base"
                  data-testid="voice-confirm-submit-btn"
                >
                  <Check className="w-5 h-5" />
                  <span>{isTw ? '對，問老師！' : '对，问老师！'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Transcribing Banner with Percentage Progress */}
          {phase === 'transcribing' && (
            <div className="rounded-2xl bg-[#EFF8FF] border-2 border-[#38BDF8]/50 px-4 py-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-sm sm:text-base font-extrabold text-[#0369A1]">
                <div className="flex items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin shrink-0 text-[#0284C7]" />
                  <span>
                    {transcribePercent < 55
                      ? isTw
                        ? 'Whisper 正在辨識你的語音...'
                        : 'Whisper 正在识别你的语音...'
                      : isTw
                        ? '老師正在整理你真正想問的問題...'
                        : '老师正在整理你真正想问的问题...'}
                  </span>
                </div>
                <span className="text-base font-black text-[#0284C7] tabular-nums shrink-0">
                  {transcribePercent}%
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#CBE7FA] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-[#2EC4B6] transition-all duration-200"
                  style={{ width: `${transcribePercent}%` }}
                />
              </div>
            </div>
          )}

          {/* Recording Live Status Banner */}
          {phase === 'recording' && (
            <div className="rounded-2xl bg-[#FFF0F2] border-2 border-[#FF6B6B]/50 px-4 py-2.5 text-sm sm:text-base font-extrabold text-[#B91C1C] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex gap-1 items-end h-4" aria-hidden="true">
                  <span className="w-1.5 h-2.5 bg-[#FF6B6B] rounded-full animate-bounce" />
                  <span className="w-1.5 h-4 bg-[#FF6B6B] rounded-full animate-bounce [animation-delay:120ms]" />
                  <span className="w-1.5 h-3 bg-[#FF6B6B] rounded-full animate-bounce [animation-delay:240ms]" />
                </span>
                <span>
                  {isTw
                    ? '慢慢說沒關係，講完再按下方按鈕喔！'
                    : '慢慢说没关系，讲完再按下方按钮哦！'}
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-white text-xs font-black text-[#D94848] border border-[#FF6B6B]/30 shrink-0">
                {formatTimer(recordSeconds)}
              </span>
            </div>
          )}

          {/* Gentle Hint */}
          {gentleHint && phase === 'idle' && !isAskingAi && (
            <div className="rounded-2xl bg-[#FFF7E6] border-2 border-[#FFB703]/45 px-4 py-2 text-sm font-extrabold text-[#9A5B00]">
              💡 {gentleHint}
            </div>
          )}

          {/* Top Row: Quick-Ask Example Chips + Quota Pill (hidden during confirm to keep mobile clean) */}
          {phase === 'idle' && (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 flex-1">
                {copy.quickAskChips.map((chip, idx) => {
                  const isNovelChip = idx === 2;
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => submitQuestion(chip)}
                      disabled={!canAskToday || isAskingAi}
                      className={`shrink-0 min-h-[38px] px-3 py-1.5 rounded-full text-xs sm:text-sm font-extrabold border-2 transition-all cursor-pointer disabled:opacity-50 ${
                        isNovelChip
                          ? 'bg-[#FFF7E6] border-[#FFB703]/70 text-[#9A5B00] hover:bg-[#FFEFCC]'
                          : 'bg-[#EFF8FF] border-[#38BDF8]/40 text-[#0369A1] hover:bg-[#E0F2FE]'
                      }`}
                      data-testid={`quick-ask-chip-${idx}`}
                    >
                      {isNovelChip ? `✨ ${chip}` : `💬 ${chip}`}
                    </button>
                  );
                })}
              </div>

              <div className="shrink-0">
                {isPro ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF7E6] border border-[#FFB703]/60 text-xs font-black text-[#B45309]">
                    <Sparkles className="w-3.5 h-3.5 text-[#D98A00]" />
                    <span className="hidden sm:inline">{copy.askQuotaUnlimited}</span>
                    <span className="sm:hidden">Pro</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenParentGate}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF7E6] border border-[#E8DFC8] text-xs font-extrabold text-[#526277] hover:text-[#1E293B] cursor-pointer"
                    data-testid="free-quota-pill"
                  >
                    <strong className="text-[#D94848]">
                      {remainingFreeAsks}/{FREE_DAILY_ASK_LIMIT}
                    </strong>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Gentle Quota Reached Notice */}
          {!canAskToday && (
            <div className="rounded-2xl bg-[#FFF7E6] border-2 border-[#FFB703]/60 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-[#1E293B]">
                <span className="font-black text-[#B45309] mr-1.5">
                  🌟 {copy.askQuotaReachedTitle}
                </span>
                <span className="text-[#526277]">{copy.askQuotaReachedBody}</span>
              </div>
              <button
                type="button"
                onClick={onOpenParentGate}
                className="btn-squishy btn-squishy-amber min-h-[42px] px-4 py-1.5 text-sm shrink-0"
              >
                <Lock className="w-4 h-4" />
                <span>{copy.parentZone}</span>
              </button>
            </div>
          )}

          {/* Toggleable Text Input Bar */}
          {showTextInput && phase === 'idle' && (
            <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder={copy.askInputPlaceholder}
                disabled={!canAskToday || isAskingAi}
                className="flex-1 min-h-[54px] px-4 rounded-2xl bg-[#FFF7E6] border-2 border-[#E8DFC8] focus:border-[#38BDF8] focus:bg-[#FFFDF7] focus:outline-none text-base sm:text-lg font-bold text-[#1E293B] placeholder:text-[#8A99AD]"
                data-testid="ask-text-input"
              />
              <button
                type="submit"
                disabled={!canAskToday || !textValue.trim() || isAskingAi}
                className="btn-squishy btn-squishy-sky min-h-[54px] px-4 sm:px-5 text-base shrink-0"
                data-testid="ask-send-btn"
              >
                <Send className="w-5 h-5" />
                <span className="hidden sm:inline">{copy.askSendBtn}</span>
              </button>
            </form>
          )}

          {/* Primary Oversized Mobile/iPad Friendly Mic Button + Keyboard Toggle */}
          {phase !== 'confirming' && (
            <div className="flex items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={handleMicButtonClick}
                disabled={!canAskToday || phase === 'transcribing' || isAskingAi}
                className={`btn-squishy relative flex-1 min-h-[66px] sm:min-h-[70px] px-5 py-3.5 text-lg sm:text-xl overflow-visible ${
                  phase === 'recording'
                    ? 'btn-squishy-mint'
                    : `btn-squishy-coral ${canAskToday && !isAskingAi ? 'animate-kai-breathe' : ''}`
                }`}
                data-testid="voice-ask-mic-btn"
              >
                {phase === 'recording' && (
                  <span
                    className="pointer-events-none absolute -inset-1.5 rounded-[28px] border-4 border-[#2EC4B6]/55 animate-pulse"
                    aria-hidden="true"
                  />
                )}

                {phase === 'recording' ? (
                  <>
                    <Square className="w-6 h-6 fill-current shrink-0" />
                    <span>
                      {isTw ? '說完了，送給老師！' : '说完了，送给老师！'}
                    </span>
                  </>
                ) : phase === 'transcribing' ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin shrink-0" />
                    <span>{isTw ? '辨識整理中...' : '识别整理中...'}</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-6 h-6 shrink-0" />
                    <span>
                      {isTw ? '點一下問老師（不搶跑）' : '点一下问老师（不抢跑）'}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowTextInput((prev) => !prev)}
                disabled={phase === 'recording' || phase === 'transcribing'}
                className="btn-squishy btn-squishy-paper min-h-[66px] sm:min-h-[70px] min-w-[64px] px-3.5 text-sm sm:text-base shrink-0"
                aria-label={showTextInput ? copy.askToggleMic : copy.askToggleKeyboard}
                data-testid="toggle-keyboard-btn"
              >
                <Keyboard className="w-6 h-6 text-[#526277]" />
                <span className="hidden sm:inline">
                  {showTextInput ? copy.askToggleMic : copy.askToggleKeyboard}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
