import type {
  AgeTier,
  Locale,
  LocalizedText,
  ThemeId,
  TierContent,
  UserProfile,
} from '../types/kaiwhy';

export interface BackendHealth {
  status: string;
  provider?: 'gemini' | 'ollama';
  llmConnected: boolean;
  llmBaseUrl: string;
  llmModel: string;
  imageModel?: string | null;
  imageGenEnabled?: boolean;
  asrEngine?: string;
  whisperModel: string;
  ttsEngine: string;
}

export async function generateRealStorybookImage(params: {
  question: string;
  questionEn?: string;
  answerSummary?: string;
  theme: ThemeId;
}): Promise<string | null> {
  try {
    const res = await fetch('/api/generate-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { imageUrl?: string | null };
    return data.imageUrl ?? null;
  } catch {
    return null;
  }
}

export interface AsrRefineResponse {
  rawTranscript: string;
  refinedQuestion: string;
  confirmationPrompt: string;
  wasRefined: boolean;
}

export interface RealAnswerResponse {
  moderationStatus?: 'safe' | 'unsafe_content' | 'nonsense_or_misheard';
  moderationReason?: string;
  shouldPersist?: boolean;
  theme: ThemeId;
  questionZh: LocalizedText;
  questionEn: string;
  tierContent: TierContent;
  followUpPrompts: LocalizedText[];
  modelUsed: string;
}

export async function checkBackendHealth(): Promise<BackendHealth | null> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return null;
    return (await res.json()) as BackendHealth;
  } catch {
    return null;
  }
}

export async function transcribeAndRefineAudio(
  audioBlob: Blob,
  locale: Locale,
): Promise<AsrRefineResponse> {
  const form = new FormData();
  const ext = audioBlob.type.includes('mp4')
    ? 'm4a'
    : audioBlob.type.includes('ogg')
      ? 'ogg'
      : 'webm';
  form.append('audio', audioBlob, `question.${ext}`);
  form.append('locale', locale);

  const res = await fetch('/api/asr', {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`ASR failed (${res.status}): ${errText}`);
  }
  return (await res.json()) as AsrRefineResponse;
}

export interface OralEvalResponse {
  childSaid: string;
  isClose: boolean;
  score: number;
  starsAwarded: number;
  feedbackText: string;
}

export async function evaluateSpokenAnswer(params: {
  audioBlob: Blob;
  question: string;
  referenceAnswer: string;
  locale: Locale;
}): Promise<OralEvalResponse> {
  const form = new FormData();
  const ext = params.audioBlob.type.includes('mp4')
    ? 'm4a'
    : params.audioBlob.type.includes('ogg')
      ? 'ogg'
      : 'webm';
  form.append('audio', params.audioBlob, `answer.${ext}`);
  form.append('question', params.question);
  form.append('referenceAnswer', params.referenceAnswer);
  form.append('locale', params.locale);

  const res = await fetch('/api/evaluate-answer', {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    throw new Error(`Evaluate answer failed (${res.status})`);
  }
  return (await res.json()) as OralEvalResponse;
}

export async function fetchRealAiAnswer(
  question: string,
  profile: Pick<UserProfile, 'ageTier' | 'locale' | 'childName' | 'city'>,
): Promise<RealAnswerResponse> {
  const res = await fetch('/api/answer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question,
      ageTier: profile.ageTier as AgeTier,
      locale: profile.locale,
      childName: profile.childName,
      city: profile.city,
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Answer API failed (${res.status}): ${errText}`);
  }
  return (await res.json()) as RealAnswerResponse;
}

const ttsUrlCache = new Map<string, string>();

export async function fetchNeuralTtsUrl(
  text: string,
  locale: Locale,
  voiceMode: 'zh' | 'en' | 'bedtime',
): Promise<string> {
  const cacheKey = `${voiceMode}|${locale}|${text}`;
  const cached = ttsUrlCache.get(cacheKey);
  if (cached) return cached;

  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, locale, voiceMode }),
  });
  if (!res.ok) {
    throw new Error(`TTS API failed (${res.status})`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  ttsUrlCache.set(cacheKey, url);
  return url;
}
