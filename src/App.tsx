import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AiProgressOverlay } from './components/AiProgressOverlay';
import { AnswerModal } from './components/AnswerModal';
import { BedtimeRadioModal } from './components/BedtimeRadioModal';
import { FriendsModal } from './components/FriendsModal';
import { HomeView } from './components/HomeView';
import { LeaderboardModal } from './components/LeaderboardModal';
import { MuseumView } from './components/MuseumView';
import { ParentGateModal } from './components/ParentGateModal';
import { ParentReportModal } from './components/ParentReportModal';
import { PaywallModal } from './components/PaywallModal';
import { ProfilePickerModal } from './components/ProfilePickerModal';
import { SplashWelcome } from './components/SplashWelcome';
import { TopBar, type ActiveTab } from './components/TopBar';
import { VoiceAskDock } from './components/VoiceAskDock';
import { useKaiWhyStore } from './hooks/useKaiWhyStore';
import { checkBackendHealth, type BackendHealth, type OralEvalResponse } from './services/aiBackendClient';
import type { AskResult } from './services/semanticEngine';
import { speechService } from './services/speechService';
import type { QuestionCard } from './types/kaiwhy';

export function App() {
  const {
    profile,
    children,
    activeChildId,
    autoEnterChildId,
    setAutoEnterChildId,
    selectChild,
    addChildProfile,
    updateChildProfile,
    communityTotalQuestions,
    aiIllustratedCount,
    questions,
    friends,
    challenges,
    pendingIncomingChallengesCount,
    collectedCards,
    masteredCount,
    weeklyDiscoveriesCount,
    remainingFreeAsks,
    canAskToday,
    askQuestion,
    redeemMagicArtCard,
    awardMagicArtCards,
    addFriendByCode,
    sendChallengeToFriend,
    completeIncomingChallenge,
    deleteCard,
    lastInteractedCardId,
    markKnowIt,
    markMasteredFromOral,
    collectCard,
    toggleMastered,
    updateProfile,
    resetDemo,
    getCardById,
    getRecordById,
    getDailyQuizCard,
    getNearbyQuestions,
    getBedtimePlaylist,
  } = useKaiWhyStore();

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [seenQuizIds, setSeenQuizIds] = useState<string[]>([]);
  const [currentQuizCardId, setCurrentQuizCardId] = useState<string>(
    () => getDailyQuizCard([]).id,
  );
  const lastQuizChildIdRef = useRef<string>(activeChildId);
  const [showSplash, setShowSplash] = useState(true);
  const [isProfilePickerOpen, setIsProfilePickerOpen] = useState(false);
  const [isBlockingLaunchPicker, setIsBlockingLaunchPicker] = useState(false);

  const [activeCard, setActiveCard] = useState<QuestionCard | null>(null);
  const [activeAskResult, setActiveAskResult] = useState<AskResult | null>(null);
  const [activeOralEval, setActiveOralEval] = useState<OralEvalResponse | null>(null);

  const [isParentGateOpen, setIsParentGateOpen] = useState(false);
  const [isFriendsOpen, setIsFriendsOpen] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [isPaywallOpen, setIsPaywallOpen] = useState(false);
  const [paywallHighlight, setPaywallHighlight] = useState<string | null>(null);
  const [isBedtimeRadioOpen, setIsBedtimeRadioOpen] = useState(false);
  const [bedtimeSeed, setBedtimeSeed] = useState<number>(() => Date.now());
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isAskingAi, setIsAskingAi] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState('');
  const [backendHealth, setBackendHealth] = useState<BackendHealth | null>(null);
  const askingLockRef = useRef(false);

  useEffect(() => {
    void checkBackendHealth().then((info) => setBackendHealth(info));
  }, []);

  const collectedIds = useMemo(
    () => new Set(collectedCards.map((item) => item.card.id)),
    [collectedCards],
  );

  // Only re-pick the Daily Quiz card when switching to a different child (never when records update on KnowIt/OralEval)
  useEffect(() => {
    if (lastQuizChildIdRef.current !== activeChildId) {
      lastQuizChildIdRef.current = activeChildId;
      setSeenQuizIds([]);
      setCurrentQuizCardId(getDailyQuizCard([]).id);
    }
  }, [activeChildId, getDailyQuizCard]);

  const dailyQuizCard = useMemo(
    () => getCardById(currentQuizCardId) ?? questions[0] ?? getDailyQuizCard([]),
    [currentQuizCardId, getCardById, questions, getDailyQuizCard],
  );

  const nearby = useMemo(() => getNearbyQuestions(8), [getNearbyQuestions]);

  const bedtimePlaylist = useMemo(
    () => getBedtimePlaylist(12, bedtimeSeed),
    [getBedtimePlaylist, bedtimeSeed],
  );

  const handleToggleLocale = useCallback(() => {
    updateProfile({ locale: profile.locale === 'zh-TW' ? 'zh-CN' : 'zh-TW' });
  }, [profile.locale, updateProfile]);

  const handleNextQuiz = useCallback(() => {
    const nextSeen =
      seenQuizIds.length + 1 >= questions.length
        ? []
        : [...seenQuizIds, dailyQuizCard.id];
    setSeenQuizIds(nextSeen);
    const nextCard = getDailyQuizCard(nextSeen);
    setCurrentQuizCardId(nextCard.id);
  }, [seenQuizIds, dailyQuizCard.id, questions.length, getDailyQuizCard]);

  const handleKnowIt = useCallback(
    (card: QuestionCard) => {
      markKnowIt(card.id);
    },
    [markKnowIt],
  );

  const handleOralEvaluated = useCallback(
    (card: QuestionCard, evalRes: OralEvalResponse) => {
      if (askingLockRef.current) return;
      markMasteredFromOral(card.id, evalRes.isClose);
      setActiveAskResult(null);
      setActiveOralEval(evalRes);
      setActiveCard(card);
    },
    [markMasteredFromOral],
  );

  const handleOpenExistingCard = useCallback(
    (card: QuestionCard) => {
      if (askingLockRef.current) return;
      speechService.stop();
      collectCard(card.id);
      setActiveAskResult(null);
      setActiveOralEval(null);
      setActiveCard(card);
    },
    [collectCard],
  );

  const handleAsk = useCallback(
    async (rawQuery: string) => {
      if (askingLockRef.current) return;
      const cleaned = rawQuery.trim();
      if (!cleaned) return;
      askingLockRef.current = true;
      speechService.stop();
      setPendingQuestion(cleaned);
      setIsAskingAi(true);
      try {
        const outcome = await askQuestion(cleaned);
        if (outcome.quotaExceeded) {
          setPaywallHighlight(
            profile.locale === 'zh-TW'
              ? '今日免費提問次數已用完！分享親友立刻領 +3 次，或免費試用 Pro 暢問！'
              : '今日免费提问次数已用完！分享亲友立刻领 +3 次，或免费试用 Pro 畅问！',
          );
          setIsPaywallOpen(true);
          return;
        }
        if (outcome.result) {
          setActiveOralEval(null);
          setActiveAskResult(outcome.result);
          setActiveCard(outcome.result.card);
        }
      } finally {
        askingLockRef.current = false;
        setIsAskingAi(false);
        setPendingQuestion('');
      }
    },
    [askQuestion],
  );

  const handleAskFollowUp = useCallback(
    (questionText: string, followUpCardId?: string) => {
      if (askingLockRef.current) return;
      speechService.stop();
      if (followUpCardId) {
        const linkedCard = getCardById(followUpCardId);
        if (linkedCard) {
          collectCard(linkedCard.id);
          setActiveOralEval(null);
          setActiveAskResult({
            matched: true,
            isSafetyRedirect: false,
            card: linkedCard,
            latencyMs: 180,
            similarity: 1,
          });
          setActiveCard(linkedCard);
          return;
        }
      }
      void handleAsk(questionText);
    },
    [getCardById, collectCard, handleAsk],
  );

  const handleCloseAnswer = useCallback(() => {
    speechService.stop();
    setActiveCard(null);
    setActiveAskResult(null);
    setActiveOralEval(null);
  }, []);

  const handleOpenBedtimeRadio = useCallback(() => {
    speechService.stop();
    setActiveCard(null);
    setActiveAskResult(null);
    setActiveOralEval(null);
    setBedtimeSeed(Date.now());
    setIsBedtimeRadioOpen(true);
  }, []);

  const handleResetQuota = useCallback(() => {
    updateProfile({ dailyAskedCount: 0, dailyQuizCount: 0 });
  }, [updateProfile]);

  const handleOpenPaywall = useCallback((feature?: string) => {
    speechService.stop();
    setPaywallHighlight(feature ?? null);
    setIsPaywallOpen(true);
  }, []);

  const handleClaimShareBonus = useCallback(() => {
    updateProfile({
      dailyAskedCount: Math.max(0, profile.dailyAskedCount - 3),
    });
  }, [profile.dailyAskedCount, updateProfile]);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
    if (!autoEnterChildId) {
      setIsBlockingLaunchPicker(true);
      setIsProfilePickerOpen(true);
    }
  }, [autoEnterChildId]);

  const handleSelectChild = useCallback(
    (id: string) => {
      speechService.stop();
      selectChild(id);
      setSeenQuizIds([]);
      setIsProfilePickerOpen(false);
      setIsBlockingLaunchPicker(false);
    },
    [selectChild],
  );

  const activeCardMastered = activeCard
    ? Boolean(getRecordById(activeCard.id)?.mastered)
    : false;

  return (
    <div className="min-h-screen bg-[#FFFDF7] text-[#1E293B] relative">
      {/* Warm subtle sunlit background decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#FFB703]/10 blur-3xl" />
        <div className="absolute top-1/3 -left-24 w-72 h-72 rounded-full bg-[#38BDF8]/10 blur-3xl" />
        <div className="absolute bottom-20 right-1/4 w-72 h-72 rounded-full bg-[#2EC4B6]/10 blur-3xl" />
      </div>

      <TopBar
        profile={profile}
        activeTab={activeTab}
        collectedCount={collectedCards.length}
        pendingChallengesCount={pendingIncomingChallengesCount}
        onChangeTab={setActiveTab}
        onToggleLocale={handleToggleLocale}
        onOpenFriends={() => setIsFriendsOpen(true)}
        onOpenLeaderboard={() => setIsLeaderboardOpen(true)}
        onOpenPaywall={() => handleOpenPaywall()}
        onOpenParentGate={() => setIsParentGateOpen(true)}
        onOpenBedtimeRadio={handleOpenBedtimeRadio}
        onOpenProfilePicker={() => {
          setIsBlockingLaunchPicker(false);
          setIsProfilePickerOpen(true);
        }}
        onReplaySplash={() => setShowSplash(true)}
      />

      {backendHealth?.llmConnected && (
        <div className="max-w-4xl mx-auto px-4 pt-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#2EC4B6]/45 text-xs font-extrabold text-[#169C8F]">
            <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
            <span>
              {backendHealth.provider === 'gemini'
                ? profile.locale === 'zh-TW'
                  ? 'Gemini 雲端 AI 已連線 · 擬真情感老師語音 · 雲端語音辨識 & 生圖'
                  : 'Gemini 云端 AI 已连接 · 拟真情感老师语音 · 云端语音识别 & 生图'
                : profile.locale === 'zh-TW'
                  ? `本地 AI 已連線：${backendHealth.llmModel} · Whisper 語音 · 自然中文老師`
                  : `本地 AI 已连接：${backendHealth.llmModel} · Whisper 语音 · 自然中文老师`}
            </span>
          </div>
        </div>
      )}

      {activeTab === 'home' ? (
        <HomeView
          profile={profile}
          dailyQuizCard={dailyQuizCard}
          nearby={nearby}
          totalQuestions={communityTotalQuestions}
          aiIllustratedCount={aiIllustratedCount}
          collectedCount={collectedCards.length}
          masteredCount={masteredCount}
          collectedIds={collectedIds}
          onKnowIt={handleKnowIt}
          onOralEvaluated={handleOralEvaluated}
          onTellMe={handleOpenExistingCard}
          onNextQuiz={handleNextQuiz}
          onSelectCard={handleOpenExistingCard}
          onOpenMuseum={() => setActiveTab('museum')}
          onOpenBedtimeRadio={handleOpenBedtimeRadio}
        />
      ) : (
        <MuseumView
          profile={profile}
          allQuestions={questions}
          collectedCards={collectedCards}
          totalQuestionsCount={questions.length}
          masteredCount={masteredCount}
          lastInteractedCardId={lastInteractedCardId}
          onSelectCard={handleOpenExistingCard}
          onToggleMastered={toggleMastered}
          onDeleteCard={deleteCard}
          onOpenParentGate={() =>
            handleOpenPaywall(
              profile.locale === 'zh-TW'
                ? '升級 Pro 解鎖無限圖鑑永久收藏與年底匯出 PDF 紀念繪本！'
                : '升级 Pro 解锁无限图鉴永久收藏与年底导出 PDF 纪念绘本！',
            )
          }
          onGoHome={() => setActiveTab('home')}
        />
      )}

      {/* Fixed Bottom Voice Ask Dock on Home View */}
      {activeTab === 'home' && (
        <VoiceAskDock
          locale={profile.locale}
          isPro={profile.isPro}
          remainingFreeAsks={remainingFreeAsks}
          canAskToday={canAskToday}
          isAskingAi={isAskingAi}
          backendModel={backendHealth?.llmModel ?? null}
          onAsk={handleAsk}
          onOpenParentGate={() => handleOpenPaywall()}
        />
      )}

      {/* Global Blocking Progress Overlay while AI generates an answer */}
      <AiProgressOverlay
        isOpen={isAskingAi}
        question={pendingQuestion}
        locale={profile.locale}
        modelName={backendHealth?.llmModel ?? null}
      />

      {/* Modals */}
      <AnswerModal
        card={activeCard}
        askResult={activeAskResult}
        oralEvalResult={activeOralEval}
        locale={profile.locale}
        ageTier={profile.ageTier}
        isPro={profile.isPro}
        magicArtCards={profile.magicArtCards ?? 0}
        friends={friends}
        isMastered={activeCardMastered}
        getCardById={getCardById}
        onClose={handleCloseAnswer}
        onAskFollowUp={handleAskFollowUp}
        onToggleMastered={toggleMastered}
        onDeleteCard={deleteCard}
        onRedeemMagicArtCard={redeemMagicArtCard}
        onSendFriendChallenge={sendChallengeToFriend}
        onOpenPaywall={handleOpenPaywall}
      />

      <FriendsModal
        isOpen={isFriendsOpen}
        profile={profile}
        friends={friends}
        challenges={challenges}
        onClose={() => setIsFriendsOpen(false)}
        onAddFriend={addFriendByCode}
        onOpenChallengeCard={(ch) => {
          completeIncomingChallenge(ch.id);
          setIsFriendsOpen(false);
          const card = getCardById(ch.questionId);
          if (card) handleOpenExistingCard(card);
        }}
        onQuickQuizFriend={(fr) => {
          const sampleCard = collectedCards[0]?.card ?? questions[0];
          if (sampleCard) {
            sendChallengeToFriend(fr.id, sampleCard);
          }
        }}
        getCardById={getCardById}
      />

      <LeaderboardModal
        isOpen={isLeaderboardOpen}
        profile={profile}
        friends={friends}
        weeklyDiscoveriesCount={weeklyDiscoveriesCount}
        onClose={() => setIsLeaderboardOpen(false)}
        onClaimWeeklyReward={() => awardMagicArtCards(3)}
        onOpenFriends={() => setIsFriendsOpen(true)}
      />

      <PaywallModal
        isOpen={isPaywallOpen}
        profile={profile}
        remainingFreeAsks={remainingFreeAsks}
        highlightFeature={paywallHighlight}
        onClose={() => setIsPaywallOpen(false)}
        onTogglePro={(nextPro) => updateProfile({ isPro: nextPro })}
        onClaimShareBonus={handleClaimShareBonus}
      />

      <BedtimeRadioModal
        isOpen={isBedtimeRadioOpen}
        onClose={() => setIsBedtimeRadioOpen(false)}
        profile={profile}
        playlist={bedtimePlaylist}
        onRefreshEpisode={() => setBedtimeSeed(Date.now())}
        onOpenParentGate={() => {
          setIsBedtimeRadioOpen(false);
          setIsParentGateOpen(true);
        }}
      />

      <ParentGateModal
        isOpen={isParentGateOpen}
        profile={profile}
        onClose={() => setIsParentGateOpen(false)}
        onUpdateProfile={updateProfile}
        onResetQuota={handleResetQuota}
        onResetDemo={resetDemo}
        onOpenReport={() => setIsReportOpen(true)}
      />

      <ParentReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        profile={profile}
        collectedCards={collectedCards}
        allQuestions={questions}
        masteredCount={masteredCount}
        onTogglePro={() => updateProfile({ isPro: !profile.isPro })}
      />

      {/* Multi-Child Profile Picker & Photo Upload Stage */}
      <ProfilePickerModal
        isOpen={isProfilePickerOpen}
        isBlockingLaunch={isBlockingLaunchPicker}
        locale={profile.locale}
        isPro={profile.isPro}
        childrenList={children}
        activeChildId={activeChildId}
        autoEnterChildId={autoEnterChildId}
        onSelectChild={handleSelectChild}
        onSetAutoEnter={setAutoEnterChildId}
        onAddChild={addChildProfile}
        onUpdateChild={updateChildProfile}
        onOpenPaywall={(feature) => {
          setIsProfilePickerOpen(false);
          setIsBlockingLaunchPicker(false);
          handleOpenPaywall(feature);
        }}
        onClose={() => {
          setIsProfilePickerOpen(false);
          setIsBlockingLaunchPicker(false);
        }}
      />

      {/* Option A Storybook Pop & Spark Splash Welcome */}
      {showSplash && (
        <SplashWelcome
          locale={profile.locale}
          onComplete={handleSplashComplete}
        />
      )}
    </div>
  );
}

export default App;
