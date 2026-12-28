/**
 * KaiQuest Unified Cloudflare Worker Gateway (Gemini AI + Multilingual Azure Neural TTS)
 * 100% backwards-compatible with KaiSpeak + full KaiWhy zh-TW / zh-CN / en-US Neural TTS.
 *
 * Environment Secrets (Cloudflare Dashboard -> Worker -> Settings -> Variables & Secrets):
 *   1. GEMINI_API_KEY      : Google Gemini API Key (existing)
 *   2. AZURE_SPEECH_KEY    : Microsoft Azure AI Speech Key (F0 Free Tier: 500,000 chars/month)
 *   3. AZURE_SPEECH_REGION : e.g. "eastasia" or "eastus" (matches your Azure Speech resource)
 *   4. OPENAI_API_KEY      : (Optional fallback) OpenAI API Key for gpt-4o-mini-tts / tts-1
 *
 * Routes:
 *   - GET  /?action=tts&text=Hello&role=kai&rate=160                       (KaiSpeak compatible)
 *   - GET  /?action=tts&text=...&lang=zh-TW|zh-CN|en-US&mode=zh|en|bedtime (KaiWhy GET)
 *   - POST /?action=tts  { text, locale, voiceMode, role?, rate? }         (KaiWhy POST - long stories)
 *   - POST /?model=gemini-3.5-flash-lite                                   (Gemini AI Proxy)
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function mapKaiSpeakRoleToAzureVoice(role) {
  switch ((role || "").toLowerCase()) {
    case "dad":
    case "grandpa":
      return "en-US-GuyNeural";
    case "kai":
    case "kid":
    case "boy":
      return "en-US-AnaNeural";
    case "mom":
    case "grandma":
    case "teacher":
    default:
      return "en-US-AriaNeural";
  }
}

function mapKaiSpeakRateToProsody(rate) {
  const r = Number(rate) || 160;
  if (r < 130) return "-20%";
  if (r < 150) return "-10%";
  if (r > 185) return "+8%";
  return "-4%";
}

function resolveVoiceConfig({ lang, locale, mode, voiceMode, role, rate }) {
  const effectiveMode = String(voiceMode || mode || "").trim().toLowerCase();
  const effectiveLang = String(lang || locale || "").trim();
  const lowerLang = effectiveLang.toLowerCase();

  // KaiWhy explicit multilingual modes
  if (effectiveMode === "en" || lowerLang === "en-us" || lowerLang === "en") {
    const voice = role ? mapKaiSpeakRoleToAzureVoice(role) : "en-US-AriaNeural";
    const prosodyRate = rate ? mapKaiSpeakRateToProsody(rate) : effectiveMode === "bedtime" ? "-14%" : "-4%";
    return { voice, xmlLang: "en-US", prosodyRate, openAiVoice: role === "dad" || role === "grandpa" ? "onyx" : "nova" };
  }

  if (lowerLang === "zh-cn" || lowerLang === "zh_cn") {
    return {
      voice: "zh-CN-XiaoxiaoNeural",
      xmlLang: "zh-CN",
      prosodyRate: effectiveMode === "bedtime" ? "-16%" : "-2%",
      openAiVoice: "nova",
    };
  }

  if (lowerLang === "zh-tw" || lowerLang === "zh_tw" || effectiveMode === "zh" || effectiveMode === "bedtime") {
    return {
      voice: "zh-TW-HsiaoChenNeural",
      xmlLang: "zh-TW",
      prosodyRate: effectiveMode === "bedtime" ? "-16%" : "-2%",
      openAiVoice: "nova",
    };
  }

  // Default KaiSpeak backwards-compatible English role mapping
  return {
    voice: mapKaiSpeakRoleToAzureVoice(role || "kai"),
    xmlLang: "en-US",
    prosodyRate: mapKaiSpeakRateToProsody(rate || 160),
    openAiVoice: role === "dad" || role === "grandpa" ? "onyx" : "nova",
  };
}

async function sha256Hex(input) {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function handleNeuralTts(request, env, ctx, url) {
  let text = "";
  let lang = "";
  let locale = "";
  let mode = "";
  let voiceMode = "";
  let role = "";
  let rate = "";

  if (request.method === "POST") {
    try {
      const body = await request.json();
      text = String(body.text || "").trim().slice(0, 1500);
      lang = String(body.lang || "");
      locale = String(body.locale || "");
      mode = String(body.mode || "");
      voiceMode = String(body.voiceMode || "");
      role = String(body.role || "");
      rate = body.rate != null ? String(body.rate) : "";
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body for TTS" }), {
        status: 400,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }
  } else {
    text = (url.searchParams.get("text") || "").trim().slice(0, 1500);
    lang = url.searchParams.get("lang") || "";
    locale = url.searchParams.get("locale") || "";
    mode = url.searchParams.get("mode") || "";
    voiceMode = url.searchParams.get("voiceMode") || "";
    role = url.searchParams.get("role") || "";
    rate = url.searchParams.get("rate") || "";
  }

  if (!text) {
    return new Response(JSON.stringify({ error: "Missing text parameter" }), {
      status: 400,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  const { voice, xmlLang, prosodyRate, openAiVoice } = resolveVoiceConfig({
    lang,
    locale,
    mode,
    voiceMode,
    role,
    rate,
  });

  // 1. Cloudflare Edge Cache (fast per-PoP cache, keyed by SHA-256 of voice + xmlLang + rate + text)
  const cache = caches.default;
  const hash = await sha256Hex(`${voice}|${xmlLang}|${prosodyRate}|${text}`);
  const cacheKey = new Request(`https://tts-cache.kaiquest.internal/${hash}.mp3`, {
    method: "GET",
  });
  const cachedResp = await cache.match(cacheKey);
  if (cachedResp) {
    const hitHeaders = new Headers(cachedResp.headers);
    Object.entries(CORS_HEADERS).forEach(([k, v]) => hitHeaders.set(k, v));
    hitHeaders.set("X-KaiQuest-TTS-Cache", "EDGE-HIT");
    hitHeaders.set("X-KaiQuest-TTS-Voice", voice);
    return new Response(cachedResp.body, { status: 200, headers: hitHeaders });
  }

  // 1b. Permanent Global R2 Storage (if AUDIO_BUCKET R2 binding is attached in Cloudflare)
  const r2Key = `tts/${hash}.mp3`;
  if (env.AUDIO_BUCKET) {
    try {
      const r2Obj = await env.AUDIO_BUCKET.get(r2Key);
      if (r2Obj) {
        const r2Headers = {
          ...CORS_HEADERS,
          "Content-Type": "audio/mpeg",
          "Cache-Control": "public, max-age=31536000, immutable",
          "X-KaiQuest-TTS-Cache": "R2-PERMANENT-HIT",
          "X-KaiQuest-TTS-Voice": voice,
        };
        const r2Resp = new Response(r2Obj.body, { status: 200, headers: r2Headers });
        ctx.waitUntil(cache.put(cacheKey, r2Resp.clone()));
        return r2Resp;
      }
    } catch {
      // Ignore R2 read error and fall through to TTS generation
    }
  }

  let audioBuffer = null;

  // 2. Primary: Microsoft Azure AI Speech (500,000 chars/month FREE F0 tier)
  if (env.AZURE_SPEECH_KEY && env.AZURE_SPEECH_REGION) {
    const ssml = `<speak version='1.0' xml:lang='${xmlLang}'><voice xml:lang='${xmlLang}' name='${voice}'><prosody rate='${prosodyRate}'>${escapeXml(
      text
    )}</prosody></voice></speak>`;

    const azureResp = await fetch(
      `https://${env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`,
      {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": env.AZURE_SPEECH_KEY,
          "Content-Type": "application/ssml+xml",
          "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
          "User-Agent": "KaiQuest-Cloudflare-TTS",
        },
        body: ssml,
      }
    );

    if (azureResp.ok) {
      audioBuffer = await azureResp.arrayBuffer();
    }
  }

  // 3. Fallback: OpenAI TTS (gpt-4o-mini-tts -> tts-1) if OPENAI_API_KEY is configured
  if (!audioBuffer && env.OPENAI_API_KEY) {
    const isBedtime = (voiceMode || mode).toLowerCase() === "bedtime";
    const speed = isBedtime ? 0.84 : Number(rate) && Number(rate) < 140 ? 0.86 : 0.96;
    for (const modelName of ["gpt-4o-mini-tts", "tts-1"]) {
      const oaResp = await fetch("https://api.openai.com/v1/audio/speech", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: modelName,
          voice: openAiVoice,
          input: text,
          response_format: "mp3",
          speed,
        }),
      });
      if (oaResp.ok) {
        audioBuffer = await oaResp.arrayBuffer();
        break;
      }
    }
  }

  if (!audioBuffer || audioBuffer.byteLength < 100) {
    return new Response(
      JSON.stringify({
        error: "Neural TTS not configured or upstream unavailable",
        hint: "Set AZURE_SPEECH_KEY + AZURE_SPEECH_REGION (or OPENAI_API_KEY) in Cloudflare Worker Secrets.",
      }),
      {
        status: 503,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      }
    );
  }

  const outHeaders = {
    ...CORS_HEADERS,
    "Content-Type": "audio/mpeg",
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-KaiQuest-TTS-Cache": "MISS",
    "X-KaiQuest-TTS-Voice": voice,
  };

  const response = new Response(audioBuffer, { status: 200, headers: outHeaders });
  ctx.waitUntil(cache.put(cacheKey, response.clone()));
  if (env.AUDIO_BUCKET) {
    ctx.waitUntil(
      env.AUDIO_BUCKET.put(r2Key, audioBuffer, {
        httpMetadata: { contentType: "audio/mpeg" },
      }).catch(() => {})
    );
  }
  return response;
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const action = url.searchParams.get("action") || "";

    // Multilingual Neural TTS Route (GET or POST)
    if (action === "tts" || url.pathname.endsWith("/tts")) {
      return handleNeuralTts(request, env, ctx, url);
    }

    // Existing Gemini AI Proxy Route
    if (request.method === "POST") {
      const model = url.searchParams.get("model") || "gemini-3.5-flash-lite";
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY || "")}`;

      const upstream = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: await request.text(),
      });

      const respHeaders = new Headers(upstream.headers);
      Object.entries(CORS_HEADERS).forEach(([k, v]) => respHeaders.set(k, v));
      return new Response(upstream.body, {
        status: upstream.status,
        headers: respHeaders,
      });
    }

    return new Response(
      JSON.stringify({
        status: "ok",
        service: "KaiQuest Unified AI & Multilingual Neural TTS Gateway",
        ttsConfigured: Boolean((env.AZURE_SPEECH_KEY && env.AZURE_SPEECH_REGION) || env.OPENAI_API_KEY),
      }),
      {
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      }
    );
  },
};
