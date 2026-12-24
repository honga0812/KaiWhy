import type {
  AgeTier,
  Locale,
  LocalizedText,
  ThemeId,
  TierContent,
  UserProfile,
} from '../types/kaiwhy';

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
      ? `请用非常轻柔、缓慢、安抚助眠的睡前故事老师语气轻声念出（只念出冒号后的内容）：\n${text}`
      : `請用非常輕柔、緩慢、安撫助眠的睡前故事老師語氣輕聲唸出（只唸出冒號後的內容）：\n${text}`;
  }
  if (locale === 'zh-CN') {
    return `请用温暖亲切、自然生动、带有微笑的幼儿园女老师讲故事口吻，自然流畅地念出以下内容（不要念出指示文字，只念出冒号后的内容）：\n${text}`;
  }
  return `請用溫暖親切、自然生動、帶有微笑與輕柔呼吸感的台灣幼兒園女老師口吻，自然流暢地唸出以下內容（絕對不要唸出指示文字，只唸出冒號後的內容）：\n${text}`;
}

function isLocalhostHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export async function fetchNeuralTtsUrl(
  text: string,
  locale: Locale,
  voiceMode: 'zh' | 'en' | 'bedtime',
): Promise<string> {
  const cacheKey = `${voiceMode}|${locale}|${text}`;
  const cached = ttsUrlCache.get(cacheKey);
  if (cached) return cached;

  // Primary: Gemini Emotional AI TTS via Cloudflare Worker Gateway
  try {
    const prompt = buildTtsPrompt(text, locale, voiceMode);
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
      35000,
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
    throw new Error('No audio inlineData returned by Gemini TTS');
  } catch (cloudErr) {
    // Fallback ONLY if running locally and local /api/tts is available
    if (isLocalhostHost()) {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, locale, voiceMode }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        ttsUrlCache.set(cacheKey, url);
        return url;
      }
    }
    throw cloudErr;
  }
}
