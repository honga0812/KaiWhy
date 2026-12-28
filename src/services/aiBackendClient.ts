import type {
  AgeTier,
  Locale,
  LocalizedText,
  QuestionCard,
  ThemeId,
  TierContent,
  UserProfile,
} from '../types/kaiwhy';

import type { QuestionCard } from '../types/kaiwhy';

export interface CommunityListResponse {
  ok: boolean;
  configured: boolean;
  cards: QuestionCard[];
}

export async function fetchCommunityCards(): Promise<CommunityListResponse> {
  try {
    const res = await fetch(`${CLOUD_GATEWAY_URL}?action=community-list`, {
      cache: 'no-store',
    });
    if (!res.ok) return { ok: false, configured: false, cards: [] };
    const data = (await res.json()) as CommunityListResponse;
    return {
      ok: Boolean(data.ok),
      configured: Boolean(data.configured),
      cards: Array.isArray(data.cards) ? data.cards : [],
    };
  } catch {
    return { ok: false, configured: false, cards: [] };
  }
}

export async function publishCommunityCard(card: QuestionCard): Promise<QuestionCard | null> {
  try {
    const res = await fetch(`${CLOUD_GATEWAY_URL}?action=community-add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ card }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; card?: QuestionCard };
    return data.ok && data.card ? data.card : null;
  } catch {
    return null;
  }
}

export async function deleteCommunityCard(id: string): Promise<void> {
  try {
    await fetch(`${CLOUD_GATEWAY_URL}?action=community-delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
  } catch {
    // Ignore network error
  }
}

export const CLOUD_GATEWAY_URL = 'https://kaispeak-ai-gateway.honga-ggai.workers.dev/';

const TEXT_MODEL = 'gemini-3.5-flash-lite';
const TTS_MODEL = 'gemini-2.5-flash-preview-tts';
const IMAGE_MODEL = 'gemini-2.5-flash-image';

const VALID_THEMES: ThemeId[] = ['animals', 'space', 'body', 'nature', 'life', 'wonder'];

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

export interface OralEvalResponse {
  childSaid: string;
  isClose: boolean;
  score: number;
  starsAwarded: number;
  feedbackText: string;
}

interface GeminiPart {
  text?: string;
  inlineData?: {
    mimeType?: string;
    data?: string;
  };
}

interface GeminiResponse {
  candidates?: {
    content?: {
      parts?: GeminiPart[];
    };
  }[];
  error?: {
    message?: string;
    code?: number;
  };
}

async function callCloudGateway(
  model: string,
  body: unknown,
  timeoutMs = 45000,
): Promise<GeminiResponse> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${CLOUD_GATEWAY_URL}?model=${encodeURIComponent(model)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Cloud Gateway (${model}) failed (${res.status}): ${errText.slice(0, 200)}`);
    }
    const data = (await res.json()) as GeminiResponse;
    if (data.error) {
      throw new Error(data.error.message || `Gemini error (${data.error.code ?? 'unknown'})`);
    }
    return data;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

function extractTextFromGemini(resp: GeminiResponse): string {
  const parts = resp.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .map((p) => p.text ?? '')
    .join('')
    .trim();
  if (!text) {
    throw new Error('Empty response from Gemini Cloud Gateway');
  }
  return text;
}

function parseGeminiJson<T>(rawText: string): T {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Failed to encode audio blob to base64'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('FileReader error reading audio blob'));
    reader.readAsDataURL(blob);
  });
}

function cleanAudioMimeType(blob: Blob): string {
  const raw = (blob.type || 'audio/webm').split(';')[0].trim().toLowerCase();
  if (raw === 'audio/mp4' || raw === 'audio/m4a' || raw === 'audio/x-m4a') return 'audio/mp4';
  if (raw === 'audio/ogg') return 'audio/ogg';
  if (raw === 'audio/wav' || raw === 'audio/wave') return 'audio/wav';
  if (raw === 'audio/mpeg' || raw === 'audio/mp3') return 'audio/mp3';
  return 'audio/webm';
}

export function pcm16ToWavObjectUrl(base64Pcm: string, sampleRate = 24000): string {
  const binary = atob(base64Pcm);
  const pcmLen = binary.length;
  const buffer = new ArrayBuffer(44 + pcmLen);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + pcmLen, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM fmt chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, 'data');
  view.setUint32(40, pcmLen, true);

  const outBytes = new Uint8Array(buffer, 44);
  for (let i = 0; i < pcmLen; i += 1) {
    outBytes[i] = binary.charCodeAt(i);
  }

  const wavBlob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(wavBlob);
}

function base64AudioToObjectUrl(base64Data: string, mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes('l16') || lower.includes('pcm')) {
    const rateMatch = lower.match(/rate=(\d+)/);
    const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
    return pcm16ToWavObjectUrl(base64Data, sampleRate);
  }
  const binary = atob(base64Data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

export async function checkBackendHealth(): Promise<BackendHealth | null> {
  return {
    status: 'ok',
    provider: 'gemini',
    llmConnected: true,
    llmBaseUrl: CLOUD_GATEWAY_URL,
    llmModel: TEXT_MODEL,
    imageModel: IMAGE_MODEL,
    imageGenEnabled: true,
    asrEngine: 'Gemini Cloud Audio ASR',
    whisperModel: TEXT_MODEL,
    ttsEngine: 'Gemini Emotional AI TTS',
  };
}

export async function transcribeAndRefineAudio(
  audioBlob: Blob,
  locale: Locale,
): Promise<AsrRefineResponse> {
  const base64Audio = await blobToBase64(audioBlob);
  const mimeType = cleanAudioMimeType(audioBlob);
  const isTW = locale === 'zh-TW';

  const systemPrompt = isTW
    ? '你是 KaiWhy 兒童語音辨識與童言理解助手。請先精準聽寫小朋友說的話（繁體中文台灣用語），若發音含糊、有奶音或表達零碎，請溫柔整理成一句完整清晰的「為什麼」問題。輸出純 JSON：{"rawTranscript":"原話","refinedQuestion":"整理後的清晰問題","confirmationPrompt":"溫柔複述確認句","wasRefined":true或false}。若錄音幾乎聽不到聲音，請將 rawTranscript 與 refinedQuestion 設為空字串。'
    : '你是 KaiWhy 儿童语音识别与童言理解助手。请先精准听写小朋友说的话（简体中文），若发音含糊、有奶音或表达零碎，请温柔整理成一句完整清晰的“为什么”问题。输出纯 JSON：{"rawTranscript":"原话","refinedQuestion":"整理后的清晰问题","confirmationPrompt":"温柔复述确认句","wasRefined":true或false}。若录音几乎听不到声音，请将 rawTranscript 与 refinedQuestion 设为空字符串。';

  const resp = await callCloudGateway(
    TEXT_MODEL,
    {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [
        {
          role: 'user',
          parts: [
            { inlineData: { mimeType, data: base64Audio } },
            {
              text: isTW
                ? '請聽寫這段小朋友的語音提問並整理成清晰的問題，只回傳 JSON。'
                : '请听写这段小朋友的语音提问并整理成清晰的问题，只返回 JSON。',
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    },
    30000,
  );

  const parsed = parseGeminiJson<Partial<AsrRefineResponse>>(extractTextFromGemini(resp));
  const rawTranscript = (parsed.rawTranscript ?? '').trim();
  const refinedQuestion = (parsed.refinedQuestion ?? rawTranscript).trim();
  const confirmationPrompt =
    (parsed.confirmationPrompt ?? '').trim() ||
    (refinedQuestion
      ? isTW
        ? `老師聽懂囉！你想問的是「${refinedQuestion}」對不對？`
        : `老师听懂啦！你想问的是“${refinedQuestion}”对不对？`
      : '');

  return {
    rawTranscript,
    refinedQuestion,
    confirmationPrompt,
    wasRefined: Boolean(parsed.wasRefined && refinedQuestion !== rawTranscript),
  };
}

export async function evaluateSpokenAnswer(params: {
  audioBlob: Blob;
  question: string;
  referenceAnswer: string;
  locale: Locale;
}): Promise<OralEvalResponse> {
  const base64Audio = await blobToBase64(params.audioBlob);
  const mimeType = cleanAudioMimeType(params.audioBlob);
  const isTW = params.locale === 'zh-TW';

  const systemPrompt = isTW
    ? `你是 KaiWhy 最溫柔、懂得鼓勵 3–8 歲小朋友的自然科學老師。
請聆聽小朋友回答問題的語音，並對照參考科普解答進行溫柔、正向的口說評點。
規則：
1. childSaid：用繁體中文精準聽寫小朋友剛剛說了什麼（若聽不清可簡短寫「（聲音有點小）」）。
2. score：0–100 的整數分數。只要小朋友有說中核心方向或關鍵原因之一，請大方給 80–100 分（isClose = true）；有嘗試思考但偏離原因給 60–79 分（isClose = false）；完全沒說或答非所問給 40–59 分（isClose = false）。
3. starsAwarded：isClose 為 true 給 2，否則給 1。
4. feedbackText：用 45–80 字繁體中文，先具體誇獎小朋友說對或勇敢思考的地方，再自然補充正確的科學小重點（口吻溫暖親切，像幼兒園老師，絕對不要批評或打擊信心）。
請只輸出純 JSON：{"childSaid":"...","isClose":true,"score":90,"starsAwarded":2,"feedbackText":"..."}`
    : `你是 KaiWhy 最温柔、懂得鼓励 3–8 岁小朋友的自然科学老师。
请聆听小朋友回答问题的语音，并对照参考科普解答进行温柔、正向的口说评点。
规则：
1. childSaid：用简体中文精准听写小朋友刚刚说了什么（若听不清可简短写“（声音有点小）”）。
2. score：0–100 的整数分数。只要小朋友有说中核心方向或关键原因之一，请大方给 80–100 分（isClose = true）；有尝试思考但偏离原因给 60–79 分（isClose = false）；完全没说或答非所问给 40–59 分（isClose = false）。
3. starsAwarded：isClose 为 true 给 2，否则给 1。
4. feedbackText：用 45–80 字简体中文，先具体夸奖小朋友说对或勇敢思考的地方，再自然补充正确的科学小重点（口吻温暖亲切，像幼儿园老师，绝对不要批评或打击信心）。
请只输出纯 JSON：{"childSaid":"...","isClose":true,"score":90,"starsAwarded":2,"feedbackText":"..."}`;

  const resp = await callCloudGateway(
    TEXT_MODEL,
    {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [
        {
          role: 'user',
          parts: [
            { inlineData: { mimeType, data: base64Audio } },
            {
              text: `題目：${params.question}\n參考科普解答：${params.referenceAnswer}\n請聽寫小朋友的回答並輸出評點 JSON。`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.35,
        responseMimeType: 'application/json',
      },
    },
    35000,
  );

  const parsed = parseGeminiJson<Partial<OralEvalResponse>>(extractTextFromGemini(resp));
  const rawScore = Number(parsed.score);
  const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 75;
  const isClose = typeof parsed.isClose === 'boolean' ? parsed.isClose : score >= 80;
  const starsAwarded = isClose ? 2 : 1;

  return {
    childSaid: (parsed.childSaid ?? '').trim() || (isTW ? '（聽到了你的聲音！）' : '（听到了你的声音！）'),
    isClose,
    score,
    starsAwarded,
    feedbackText:
      (parsed.feedbackText ?? '').trim() ||
      (isTW
        ? '你好勇敢說出自己的想法！我們一起看看圖卡裡的科學小秘密吧！'
        : '你好勇敢说出自己的想法！我们一起看看图卡里的科学小秘密吧！'),
  };
}

export async function fetchRealAiAnswer(
  question: string,
  profile: Pick<UserProfile, 'ageTier' | 'locale' | 'childName' | 'city'>,
): Promise<RealAnswerResponse> {
  const ageTier: AgeTier = profile.ageTier || '3-5';
  const ageGuide =
    ageTier === '3-5'
      ? '對象是 3–5 歲幼兒：中文回答 75–110 字，必須講出**真實科學原理 + 一個孩子聽得懂的具體生活類比**，禁止用「小精靈」「魔法」「魔杖」敷衍；英文 answerEn 為 1–2 句溫暖清晰的兒童英文。'
      : ageTier === '6-8'
        ? '對象是 6–8 歲孩童：中文回答 115–160 字，清楚呈現「現象 → 真實科學機制 → 生活例子」；英文 answerEn 為 2 句清晰科普英文。'
        : '對象是 9 歲+ 學齡兒童：中文回答 170–230 字，引入準確科學概念與原理；英文 answerEn 為 2–3 句道地科普英文。';

  const systemPrompt = `你是 KaiWhy 兒童雙語活百科的首席科普教育家與兒童安全守門員。
請針對孩子的提問先做內容安全與意義把關，再輸出嚴格 JSON：

1. moderationStatus：
   - "safe"：正常的科學、自然、動物、太空、身體、生活、人文或溫和情緒問題（shouldPersist = true）。
   - "unsafe_content"：涉及暴力、血腥、色情、自傷、危險操作或醫療處方等不適合兒童的內容（shouldPersist = false，給出溫暖、不嚇人、建議詢問爸爸媽媽的引導回答）。
   - "nonsense_or_misheard"：完全無意義亂碼或明顯錄音雜訊（shouldPersist = false，溫柔邀請孩子再說一次）。
2. theme 必須是以下六個之一："animals" | "space" | "body" | "nature" | "life" | "wonder"。
3. ${ageGuide}
4. 輸出嚴格 JSON 格式：
{
  "moderationStatus": "safe",
  "moderationReason": "",
  "shouldPersist": true,
  "theme": "nature",
  "questionZh": { "zh-TW": "繁體標準問句？", "zh-CN": "简体标准问句？" },
  "questionEn": "English question?",
  "tierContent": {
    "answerZh": { "zh-TW": "繁體科普解答", "zh-CN": "简体科普解答" },
    "shortVerifyZh": { "zh-TW": "3秒快答驗證誇獎(繁)", "zh-CN": "3秒快答验证夸奖(简)" },
    "answerEn": "Clear kid-friendly English answer.",
    "keywordsEn": [
      { "word": "Keyword1", "phonetic": "/.../", "meaningZh": { "zh-TW": "繁中意思", "zh-CN": "简中意思" } },
      { "word": "Keyword2", "phonetic": "/.../", "meaningZh": { "zh-TW": "繁中意思", "zh-CN": "简中意思" } }
    ]
  },
  "followUpPrompts": [
    { "zh-TW": "延伸好奇追問1？", "zh-CN": "延伸好奇追问1？" },
    { "zh-TW": "延伸好奇追問2？", "zh-CN": "延伸好奇追问2？" }
  ]
}`;

  const resp = await callCloudGateway(
    TEXT_MODEL,
    {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `小朋友名字：${profile.childName}\n年齡段：${ageTier}\n提問：${question}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json',
      },
    },
    40000,
  );

  const parsed = parseGeminiJson<Partial<RealAnswerResponse>>(extractTextFromGemini(resp));
  const theme: ThemeId = VALID_THEMES.includes(parsed.theme as ThemeId)
    ? (parsed.theme as ThemeId)
    : 'wonder';

  const cleanQ = question.trim().replace(/[？?]*$/, '') + '？';
  const moderationStatus = parsed.moderationStatus ?? 'safe';
  const shouldPersist =
    typeof parsed.shouldPersist === 'boolean'
      ? parsed.shouldPersist
      : moderationStatus === 'safe';

  const fallbackTier: TierContent = {
    answerZh: { 'zh-TW': cleanQ, 'zh-CN': cleanQ },
    shortVerifyZh: {
      'zh-TW': '你提出了一個很棒的科學問題！',
      'zh-CN': '你提出了一个很棒的科学问题！',
    },
    answerEn: 'What a great science question!',
    keywordsEn: [
      { word: 'Curiosity', phonetic: '/ˌkjʊə.riˈɒs.ə.ti/', meaningZh: { 'zh-TW': '好奇心', 'zh-CN': '好奇心' } },
    ],
  };

  return {
    moderationStatus,
    moderationReason: parsed.moderationReason ?? '',
    shouldPersist,
    theme,
    questionZh: parsed.questionZh ?? { 'zh-TW': cleanQ, 'zh-CN': cleanQ },
    questionEn: parsed.questionEn ?? cleanQ,
    tierContent: parsed.tierContent ?? fallbackTier,
    followUpPrompts: Array.isArray(parsed.followUpPrompts) ? parsed.followUpPrompts : [],
    modelUsed: TEXT_MODEL,
  };
}

export async function generateRealStorybookImage(params: {
  question: string;
  questionEn?: string;
  answerSummary?: string;
  theme: ThemeId;
}): Promise<string | null> {
  try {
    const prompt = [
      'Create a warm, joyful children’s picture-book watercolor and soft pastel illustration for a 3-8 year old science encyclopedia card.',
      `Topic: ${params.questionEn || params.question} (${params.question}).`,
      params.answerSummary ? `Concept to visualize clearly: ${params.answerSummary}` : '',
      `Theme palette: ${params.theme}.`,
      'Style: studio picture book art, charming rounded friendly shapes, bright cozy lighting, clean composition, NO text, NO letters, NO watermarks.',
    ]
      .filter(Boolean)
      .join(' ');

    const resp = await callCloudGateway(
      IMAGE_MODEL,
      {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ['IMAGE'],
        },
      },
      45000,
    );

    const parts = resp.candidates?.[0]?.content?.parts ?? [];
    for (const part of parts) {
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType || 'image/png';
        return `data:${mime};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch {
    return null;
  }
}

const ttsUrlCache = new Map<string, string>();

function buildTtsPrompt(text: string, locale: Locale, voiceMode: 'zh' | 'en' | 'bedtime'): string {
  if (voiceMode === 'en') {
    return `Speak in a warm, cheerful, clear children's English teacher voice (read only the text after the colon):\n${text}`;
  }
  if (voiceMode === 'bedtime') {
    return locale === 'zh-CN'
      ? `请用温柔、平稳、吐字清晰、略微放慢节奏的睡前广播姐姐正常音量语气，带一点温暖的表情自然讲述以下内容（请用正常清晰的发声，绝对不要用气音或悄悄话耳语，也不要念出指示文字，只念出冒号后的内容）：\n${text}`
      : `請用溫柔、平穩、吐字清晰、稍微放慢節奏的睡前廣播姐姐正常音量語氣，帶一點點溫暖的表情自然講述以下內容（請用正常清楚的發聲，絕對不要用氣音或悄悄話耳語，也不要唸出指示文字，只唸出冒號後的內容）：\n${text}`;
  }
  if (locale === 'zh-CN') {
    return `请用温暖亲切、自然生动、吐字清晰的幼儿园女老师讲故事口吻，以正常音量流畅念出以下内容（不要用气音，不要念出指示文字，只念出冒号后的内容）：\n${text}`;
  }
  return `請用溫暖親切、自然生動、吐字清晰的台灣幼兒園女老師口吻，以正常音量流暢唸出以下內容（不要用氣音，絕對不要唸出指示文字，只唸出冒號後的內容）：\n${text}`;
}

function isLocalhostHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export interface BedtimeSegment {
  id: string;
  kind: 'intro' | 'story' | 'outro';
  cardId?: string;
  label: string;
  script: string;
}

export interface BedtimeRadioEpisode {
  episodeTitle: string;
  themeLabel: string;
  segments: BedtimeSegment[];
}

function buildFallbackBedtimeEpisode(params: {
  cards: QuestionCard[];
  childName: string;
  ageTier: AgeTier;
  locale: Locale;
}): BedtimeRadioEpisode {
  const { cards, childName, ageTier, locale } = params;
  const isTW = locale === 'zh-TW';
  const safeCards = cards.slice(0, 3);
  const name = childName || (isTW ? '小寶貝' : '小宝贝');

  const q = (idx: number) =>
    safeCards[idx]?.questionZh[locale] ?? (isTW ? '奇妙的自然秘密' : '奇妙的自然秘密');
  const a = (idx: number) => {
    const card = safeCards[idx];
    if (!card) return '';
    const full = card.tiers[ageTier]?.answerZh[locale] ?? card.tiers['3-5'].answerZh[locale];
    return full.length > 88 ? `${full.slice(0, 86)}……` : full;
  };

  const segments: BedtimeSegment[] = [
    {
      id: 'seg-intro',
      kind: 'intro',
      label: isTW ? '🌙 晚安開場' : '🌙 晚安开场',
      script: isTW
        ? `哈囉 ${name}，鑽進軟綿綿的被窩了嗎？今晚晚安電台要帶你輕輕聽三個有趣的小秘密喔！`
        : `哈啰 ${name}，钻进软绵绵的被窝了吗？今晚晚安电台要带你轻轻听三个有趣的小秘密哦！`,
    },
    ...safeCards.map((card, idx): BedtimeSegment => {
      const bridge =
        idx === 0
          ? isTW
            ? `第一個小秘密是：${q(0)}`
            : `第一个小秘密是：${q(0)}`
          : idx === 1
            ? isTW
              ? `說到剛剛的小秘密，你一定也好奇：${q(1)}`
              : `说到刚刚的小秘密，你一定也好奇：${q(1)}`
            : isTW
              ? `最後一個睡前小發現是：${q(2)}`
              : `最后一个睡前小发现是：${q(2)}`;
      return {
        id: `seg-story-${idx + 1}`,
        kind: 'story',
        cardId: card.id,
        label: q(idx),
        script: `${bridge}${a(idx)}`,
      };
    }),
    {
      id: 'seg-outro',
      kind: 'outro',
      label: isTW ? '✨ 晚安道別' : '✨ 晚安道别',
      script: isTW
        ? `今晚的故事就說到這裡囉，${name}，閉上眼睛帶著好奇心星星甜甜入睡吧，晚安！`
        : `今晚的故事就说到这里啦，${name}，闭上眼睛带着好奇心星星甜甜入睡吧，晚安！`,
    },
  ];

  return {
    episodeTitle: isTW ? `${name}的星光好奇心晚安特輯` : `${name}的星光好奇心晚安特辑`,
    themeLabel: isTW ? '星光晚安精選' : '星光晚安精选',
    segments,
  };
}

export async function generateBedtimeRadioShow(params: {
  cards: QuestionCard[];
  childName: string;
  ageTier: AgeTier;
  locale: Locale;
}): Promise<BedtimeRadioEpisode> {
  const safeCards = params.cards.slice(0, 3);
  if (safeCards.length === 0) {
    return buildFallbackBedtimeEpisode(params);
  }

  const isTW = params.locale === 'zh-TW';
  const name = params.childName || (isTW ? '小寶貝' : '小宝贝');

  const cardSummaries = safeCards
    .map((c, idx) => {
      const q = c.questionZh[params.locale];
      const ans = c.tiers[params.ageTier]?.answerZh[params.locale] ?? c.tiers['3-5'].answerZh[params.locale];
      return `${idx + 1}. [cardId: ${c.id}] 問題：${q}\n   科學重點：${ans}`;
    })
    .join('\n');

  const systemPrompt = isTW
    ? `你是 KaiWhy 最溫柔、聲音像月光一樣療癒的「睡前十萬個為什麼」廣播電台女主播。
請將 3 個小朋友的好奇問題，編織成一集自然流暢、有起承轉合的睡前廣播節目（絕對不要像念百科條目一樣生硬列點，而是用聊天說故事的語氣把 3 個問題自然串起來！）。

嚴格要求（繁體中文台灣用語，純 JSON 輸出）：
1. episodeTitle：8–16 字溫馨節目名稱（例如「星光下的動物小秘密」）。
2. themeLabel：4–8 字今晚主題標籤。
3. segments 必須剛好 5 段（依序為 intro → story1 → story2 → story3 → outro）：
   - 第 1 段 (kind: "intro")：親切叫出「${name}」，問問有沒有蓋好暖暖的小被子，輕輕預告今晚的 3 個奇妙小發現。字數嚴格控制在 35–55 字（讓開播語音 2 秒極速出來）。
   - 第 2 段 (kind: "story", cardId 為第 1 題 id)：用溫柔說故事口吻講解第 1 題的真實科學小秘密，60–85 字。
   - 第 3 段 (kind: "story", cardId 為第 2 題 id)：必須有自然的口語銜接（例如「說到剛剛的……其實……」），順暢過渡並講解第 2 題，65–90 字。
   - 第 4 段 (kind: "story", cardId 為第 3 題 id)：自然銜接第 2 題與第 3 題並溫柔講解第 3 題，65–90 字。
   - 第 5 段 (kind: "outro")：輕柔收尾，向「${name}」道晚安祝好夢，35–50 字。

輸出格式：
{
  "episodeTitle": "...",
  "themeLabel": "...",
  "segments": [
    { "id": "seg-intro", "kind": "intro", "label": "🌙 晚安開場", "script": "..." },
    { "id": "seg-story-1", "kind": "story", "cardId": "...", "label": "短標題", "script": "..." },
    { "id": "seg-story-2", "kind": "story", "cardId": "...", "label": "短標題", "script": "..." },
    { "id": "seg-story-3", "kind": "story", "cardId": "...", "label": "短標題", "script": "..." },
    { "id": "seg-outro", "kind": "outro", "label": "✨ 晚安道別", "script": "..." }
  ]
}`
    : `你是 KaiWhy 最温柔、声音像月光一样疗愈的“睡前十万个为什么”广播电台女主播。
请将 3 个小朋友的好奇问题，编织成一集自然流畅、有起承转合的睡前广播节目（绝对不要像念百科条目一样生硬列点，而是用聊天讲故事的语气把 3 个问题自然串起来！）。

严格要求（简体中文，纯 JSON 输出）：
1. episodeTitle：8–16 字温馨节目名称（例如“星光下的动物小秘密”）。
2. themeLabel：4–8 字今晚主题标签。
3. segments 必须刚好 5 段（依序为 intro → story1 → story2 → story3 → outro）：
   - 第 1 段 (kind: "intro")：亲切叫出“${name}”，问问有没有盖好暖暖的小被子，轻轻预告今晚的 3 个奇妙小发现。字数严格控制在 35–55 字（让开播语音 2 秒极速出来）。
   - 第 2 段 (kind: "story", cardId 为第 1 题 id)：用温柔讲故事口吻讲解第 1 题的真实科学小秘密，60–85 字。
   - 第 3 段 (kind: "story", cardId 为第 2 题 id)：必须有自然的口语衔接（例如“说到刚刚的……其实……”），顺畅过渡并讲解第 2 题，65–90 字。
   - 第 4 段 (kind: "story", cardId 为第 3 题 id)：自然衔接第 2 题与第 3 题并温柔讲解第 3 题，65–90 字。
   - 第 5 段 (kind: "outro")：轻柔收尾，向“${name}”道晚安祝好梦，35–50 字。

输出格式：
{
  "episodeTitle": "...",
  "themeLabel": "...",
  "segments": [
    { "id": "seg-intro", "kind": "intro", "label": "🌙 晚安开场", "script": "..." },
    { "id": "seg-story-1", "kind": "story", "cardId": "...", "label": "短标题", "script": "..." },
    { "id": "seg-story-2", "kind": "story", "cardId": "...", "label": "短标题", "script": "..." },
    { "id": "seg-story-3", "kind": "story", "cardId": "...", "label": "短标题", "script": "..." },
    { "id": "seg-outro", "kind": "outro", "label": "✨ 晚安道别", "script": "..." }
  ]
}`;

  try {
    const resp = await callCloudGateway(
      TEXT_MODEL,
      {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `小聽眾：${name}（年齡段 ${params.ageTier}）\n今晚精選 3 題：\n${cardSummaries}\n請輸出 5 段連貫溫柔的廣播節目 JSON。`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.65,
          responseMimeType: 'application/json',
        },
      },
      25000,
    );

    const parsed = parseGeminiJson<Partial<BedtimeRadioEpisode>>(extractTextFromGemini(resp));
    if (!Array.isArray(parsed.segments) || parsed.segments.length < 3) {
      return buildFallbackBedtimeEpisode(params);
    }

    let storyIdx = 0;
    const normalizedSegments: BedtimeSegment[] = parsed.segments
      .filter((s): s is BedtimeSegment => Boolean(s && typeof s.script === 'string' && s.script.trim()))
      .map((seg, i) => {
        const kind: 'intro' | 'story' | 'outro' =
          seg.kind === 'intro' || seg.kind === 'outro' || seg.kind === 'story'
            ? seg.kind
            : i === 0
              ? 'intro'
              : i === parsed.segments!.length - 1
                ? 'outro'
                : 'story';
        let cardId = seg.cardId;
        if (kind === 'story') {
          cardId = cardId || safeCards[storyIdx]?.id;
          storyIdx += 1;
        }
        return {
          id: seg.id || `seg-${i}`,
          kind,
          cardId,
          label: seg.label || (kind === 'intro' ? (isTW ? '🌙 晚安開場' : '🌙 晚安开场') : kind === 'outro' ? (isTW ? '✨ 晚安道別' : '✨ 晚安道别') : (safeCards[Math.max(0, storyIdx - 1)]?.questionZh[params.locale] ?? '')),
          script: seg.script.trim(),
        };
      });

    if (normalizedSegments.length < 3) {
      return buildFallbackBedtimeEpisode(params);
    }

    return {
      episodeTitle:
        (parsed.episodeTitle ?? '').trim() ||
        (isTW ? `${name}的星光晚安特輯` : `${name}的星光晚安特辑`),
      themeLabel:
        (parsed.themeLabel ?? '').trim() ||
        (isTW ? 'AI 晚安主播特調' : 'AI 晚安主播特调'),
      segments: normalizedSegments,
    };
  } catch {
    return buildFallbackBedtimeEpisode(params);
  }
}

let cloudAzureTtsUnavailable = false;

export function isCloudAzureTtsAvailable(): boolean {
  return !cloudAzureTtsUnavailable;
}

export function getCachedNeuralTtsUrl(
  text: string,
  locale: Locale,
  voiceMode: 'zh' | 'en' | 'bedtime',
): string | null {
  const cacheKey = `${voiceMode}|${locale}|${text}`;
  return ttsUrlCache.get(cacheKey) ?? null;
}

/**
 * Calls the unified Cloudflare Worker Azure Neural TTS endpoint (`POST ?action=tts`).
 * Returns a cached audio/mpeg ObjectURL in ~0.3s when Azure is configured on the Worker,
 * or `null` (and caches `cloudAzureTtsUnavailable = true` for the session) if not yet configured.
 */
const PERSISTENT_TTS_CACHE_NAME = 'kaiwhy-tts-cache-v1';

async function readPersistentTtsCache(cacheKey: string): Promise<string | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    const cache = await window.caches.open(PERSISTENT_TTS_CACHE_NAME);
    const match = await cache.match(`https://tts-local.kaiwhy.internal/${encodeURIComponent(cacheKey)}`);
    if (!match) return null;
    const blob = await match.blob();
    if (blob.size <= 100) return null;
    const url = URL.createObjectURL(blob);
    ttsUrlCache.set(cacheKey, url);
    return url;
  } catch {
    return null;
  }
}

async function writePersistentTtsCache(cacheKey: string, blob: Blob): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await window.caches.open(PERSISTENT_TTS_CACHE_NAME);
    await cache.put(
      `https://tts-local.kaiwhy.internal/${encodeURIComponent(cacheKey)}`,
      new Response(blob, { headers: { 'Content-Type': blob.type || 'audio/mpeg' } }),
    );
  } catch {
    // Ignore storage quota issues
  }
}

export async function fetchCloudAzureTtsUrl(
  text: string,
  locale: Locale,
  voiceMode: 'zh' | 'en' | 'bedtime',
  timeoutMs = 8000,
): Promise<string | null> {
  const cacheKey = `${voiceMode}|${locale}|${text}`;
  const cached = ttsUrlCache.get(cacheKey);
  if (cached) return cached;

  const persistedUrl = await readPersistentTtsCache(cacheKey);
  if (persistedUrl) return persistedUrl;

  if (cloudAzureTtsUnavailable) return null;

  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${CLOUD_GATEWAY_URL}?action=tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, locale, voiceMode }),
      signal: controller.signal,
    });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (res.ok && contentType.includes('audio/')) {
      const blob = await res.blob();
      if (blob.size > 100) {
        const url = URL.createObjectURL(blob);
        ttsUrlCache.set(cacheKey, url);
        void writePersistentTtsCache(cacheKey, blob);
        return url;
      }
    }
    if (res.status === 400 || res.status === 404 || res.status === 503) {
      cloudAzureTtsUnavailable = true;
    }
    return null;
  } catch {
    return null;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

/**
 * Dedicated studio-quality emotional TTS for Bedtime Radio:
 * 1) Instant cache hit
 * 2) Fast Cloudflare Azure Neural TTS (~0.3s when Worker secret is configured)
 * 3) Gemini 2.5 Flash Preview Emotional TTS (`Aoede`, 95s timeout, PCM16 24kHz -> WAV)
 */
export async function fetchGeminiBedtimeTtsUrl(
  text: string,
  locale: Locale,
  timeoutMs = 95000,
): Promise<string> {
  const cacheKey = `bedtime|${locale}|${text}`;
  const cached = ttsUrlCache.get(cacheKey);
  if (cached) return cached;

  // Try fast Cloudflare Azure Neural TTS first (~0.3-1.5s, 8s cap so it never falls back prematurely)
  const azureUrl = await fetchCloudAzureTtsUrl(text, locale, 'bedtime', 8000);
  if (azureUrl) return azureUrl;

  // On localhost, try local /api/tts before waiting on Gemini preview TTS
  if (isLocalhostHost()) {
    const controller = new AbortController();
    const timer = globalThis.setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, locale, voiceMode: 'bedtime' }),
        signal: controller.signal,
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        ttsUrlCache.set(cacheKey, url);
        return url;
      }
    } catch {
      // Fall through to Gemini Emotional TTS
    } finally {
      globalThis.clearTimeout(timer);
    }
  }

  // Primary cloud emotional voice: Gemini 2.5 Flash Preview TTS (Aoede)
  const prompt = buildTtsPrompt(text, locale, 'bedtime');
  const resp = await callCloudGateway(
    TTS_MODEL,
    {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: 'Aoede',
            },
          },
        },
      },
    },
    timeoutMs,
  );

  const parts = resp.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.inlineData?.data) {
      const mime = part.inlineData.mimeType || 'audio/L16;codec=pcm;rate=24000';
      const url = base64AudioToObjectUrl(part.inlineData.data, mime);
      ttsUrlCache.set(cacheKey, url);
      return url;
    }
  }
  throw new Error('No audio inlineData returned by Gemini Bedtime TTS');
}

export async function fetchNeuralTtsUrl(
  text: string,
  locale: Locale,
  voiceMode: 'zh' | 'en' | 'bedtime',
  options: { timeoutMs?: number } = {},
): Promise<string> {
  const cacheKey = `${voiceMode}|${locale}|${text}`;
  const cached = ttsUrlCache.get(cacheKey);
  if (cached) return cached;

  const timeoutMs = options.timeoutMs ?? 3000;

  // 1. Try Cloudflare Azure Neural TTS (~0.3s when deployed)
  const azureUrl = await fetchCloudAzureTtsUrl(text, locale, voiceMode, timeoutMs);
  if (azureUrl) return azureUrl;

  // 2. On localhost, try fast local /api/tts (Edge Neural TTS, ~300-600ms)
  if (isLocalhostHost()) {
    const controller = new AbortController();
    const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, locale, voiceMode }),
        signal: controller.signal,
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        ttsUrlCache.set(cacheKey, url);
        return url;
      }
    } finally {
      globalThis.clearTimeout(timer);
    }
  }

  throw new Error('Fast neural TTS unavailable');
}
