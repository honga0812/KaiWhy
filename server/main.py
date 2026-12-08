import base64
import hashlib
import json
import os
import re
import subprocess
import tempfile
from pathlib import Path
from typing import Literal, Optional

from dotenv import load_dotenv

load_dotenv(Path(__file__).parent / ".env")

# Ensure HuggingFace cache stays strictly on the external SSD
EXTERNAL_HF_HOME = os.getenv(
    "HF_HOME",
    "/Volumes/4T M2 SSD/小王子專屬助理/local_models/user-cache/huggingface",
)
os.environ["HF_HOME"] = EXTERNAL_HF_HOME
os.environ["HUGGINGFACE_HUB_CACHE"] = str(Path(EXTERNAL_HF_HOME) / "hub")

import edge_tts
import httpx
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

AI_PROVIDER = os.getenv("AI_PROVIDER", "ollama").strip().lower()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_TEXT_MODEL = os.getenv("GEMINI_TEXT_MODEL", "gemini-2.5-flash").strip()
GEMINI_IMAGE_MODEL = os.getenv("GEMINI_IMAGE_MODEL", "gemini-2.5-flash-image").strip()
GEMINI_API_ROOT = "https://generativelanguage.googleapis.com/v1beta"

LLM_BASE_URL = os.getenv("LLM_BASE_URL", "http://127.0.0.1:11434/v1").rstrip("/")
LLM_MODEL = os.getenv("LLM_MODEL", "qwen3:8b")
LLM_API_KEY = os.getenv("LLM_API_KEY", "ollama")
WHISPER_MODEL = os.getenv("WHISPER_MODEL", "mlx-community/whisper-large-v3-turbo")

TTS_CACHE_DIR = Path(
    os.getenv("TTS_CACHE_DIR", str(Path(__file__).parent / ".cache" / "tts"))
)
TTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)

IMAGE_CACHE_DIR = Path(
    os.getenv("IMAGE_CACHE_DIR", str(Path(__file__).parent / ".cache" / "images"))
)
IMAGE_CACHE_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="KaiWhy AI Backend (Gemini + Ollama + Neural TTS)")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def is_gemini_active() -> bool:
    return AI_PROVIDER == "gemini" and bool(GEMINI_API_KEY)


class AnswerRequest(BaseModel):
    question: str
    ageTier: Literal["3-5", "6-8", "9+"] = "3-5"
    locale: Literal["zh-TW", "zh-CN"] = "zh-TW"
    childName: str = "小凱"
    city: str = "台北市"


class RefineRequest(BaseModel):
    transcript: str
    locale: Literal["zh-TW", "zh-CN"] = "zh-TW"


class TtsRequest(BaseModel):
    text: str
    locale: Literal["zh-TW", "zh-CN"] = "zh-TW"
    voiceMode: Literal["zh", "en", "bedtime"] = "zh"


class ImageGenRequest(BaseModel):
    question: str
    questionEn: Optional[str] = None
    answerSummary: Optional[str] = None
    theme: str = "wonder"


def strip_think_tags(text: str) -> str:
    return re.sub(r"<think>[\s\S]*?</think>", "", text).strip()


def extract_json_object(text: str) -> dict:
    cleaned = strip_think_tags(text)
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start == -1 or end == -1:
        raise ValueError(f"No JSON object found in LLM response: {cleaned[:200]}")
    return json.loads(cleaned[start : end + 1])


async def call_gemini_text(
    system_prompt: str,
    user_parts: list[dict],
    temperature: float = 0.5,
    expect_json: bool = True,
) -> str:
    url = f"{GEMINI_API_ROOT}/models/{GEMINI_TEXT_MODEL}:generateContent"
    body: dict = {
        "systemInstruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"role": "user", "parts": user_parts}],
        "generationConfig": {
            "temperature": temperature,
        },
    }
    if expect_json:
        body["generationConfig"]["responseMimeType"] = "application/json"

    async with httpx.AsyncClient(timeout=45.0) as client:
        resp = await client.post(url, params={"key": GEMINI_API_KEY}, json=body)
        if resp.status_code >= 400:
            raise HTTPException(
                status_code=502,
                detail=f"Gemini API error ({resp.status_code}): {resp.text[:300]}",
            )
        data = resp.json()
        candidates = data.get("candidates") or []
        if not candidates:
            raise HTTPException(status_code=502, detail="Gemini returned no candidates")
        parts = candidates[0].get("content", {}).get("parts") or []
        texts = [p.get("text", "") for p in parts if "text" in p]
        return "\n".join(texts).strip()


async def call_llm(system_prompt: str, user_prompt: str, temperature: float = 0.5) -> str:
    if is_gemini_active():
        return await call_gemini_text(
            system_prompt,
            [{"text": user_prompt}],
            temperature=temperature,
            expect_json=True,
        )

    # Local or Remote Ollama native /api/chat with think=false for speed
    if "11434" in LLM_BASE_URL or LLM_API_KEY.lower() == "ollama":
        ollama_root = re.sub(r"/v1/?$", "", LLM_BASE_URL)
        payload = {
            "model": LLM_MODEL,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "stream": False,
            "think": False,
            "options": {
                "temperature": temperature,
                "num_predict": 700,
            },
        }
        async with httpx.AsyncClient(timeout=90.0) as client:
            resp = await client.post(f"{ollama_root}/api/chat", json=payload)
            if resp.status_code >= 400:
                raise HTTPException(
                    status_code=502,
                    detail=f"Ollama error ({resp.status_code}): {resp.text[:300]}",
                )
            data = resp.json()
            return data["message"]["content"]

    headers = {"Content-Type": "application/json"}
    if LLM_API_KEY:
        headers["Authorization"] = f"Bearer {LLM_API_KEY}"

    payload = {
        "model": LLM_MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "temperature": temperature,
    }

    async with httpx.AsyncClient(timeout=90.0) as client:
        resp = await client.post(
            f"{LLM_BASE_URL}/chat/completions", headers=headers, json=payload
        )
        if resp.status_code >= 400:
            raise HTTPException(
                status_code=502,
                detail=f"LLM error ({resp.status_code}): {resp.text[:300]}",
            )
        data = resp.json()
        return data["choices"][0]["message"]["content"]


async def refine_spoken_question(transcript: str, locale: str) -> dict:
    lang_name = "繁體中文（台灣用語）" if locale == "zh-TW" else "简体中文"
    system_prompt = (
        "你是 KaiWhy 幼兒科學老師的『童言聽懂助手』。"
        "小朋友或家長口語錄音轉文字後，常有同音錯字、口吃、語句不完整或疊詞（例如『面花糖哭哭』=『雲朵下雨』）。"
        f"請你把原始語音文字整理成一句自然、清楚、溫柔的{lang_name}完整提問。"
        "嚴格只輸出合法 JSON，不要加任何多餘解釋："
        '{"refinedQuestion": "整理後的完整問句", "confirmationPrompt": "溫柔確認句，例如：老師聽懂啦！你想問的是「...」對嗎？", "wasRefined": true}'
    )
    user_prompt = f"原始語音辨識文字：{transcript}"
    try:
        raw = await call_llm(system_prompt, user_prompt, temperature=0.2)
        parsed = extract_json_object(raw)
        refined = str(parsed.get("refinedQuestion", transcript)).strip() or transcript
        confirm = str(parsed.get("confirmationPrompt", "")).strip()
        if not confirm:
            confirm = (
                f"老師聽懂啦！你想問的是「{refined}」對嗎？"
                if locale == "zh-TW"
                else f"老师听懂啦！你想问的是「{refined}」对吗？"
            )
        return {
            "rawTranscript": transcript,
            "refinedQuestion": refined,
            "confirmationPrompt": confirm,
            "wasRefined": refined != transcript,
        }
    except Exception:
        fallback_confirm = (
            f"老師聽懂啦！你想問的是「{transcript}」對嗎？"
            if locale == "zh-TW"
            else f"老师听懂啦！你想问的是「{transcript}」对吗？"
        )
        return {
            "rawTranscript": transcript,
            "refinedQuestion": transcript,
            "confirmationPrompt": fallback_confirm,
            "wasRefined": False,
        }


@app.get("/api/health")
async def health():
    if is_gemini_active():
        return {
            "status": "ok",
            "provider": "gemini",
            "llmConnected": True,
            "llmBaseUrl": GEMINI_API_ROOT,
            "llmModel": GEMINI_TEXT_MODEL,
            "imageModel": GEMINI_IMAGE_MODEL,
            "imageGenEnabled": True,
            "asrEngine": f"Gemini Native Audio ({GEMINI_TEXT_MODEL})",
            "whisperModel": WHISPER_MODEL,
            "ttsEngine": "edge-tts (Azure Neural Voices)",
        }

    ollama_ok = False
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            r = await client.get(f"{LLM_BASE_URL}/models")
            ollama_ok = r.status_code == 200
    except Exception:
        ollama_ok = False

    return {
        "status": "ok",
        "provider": "ollama",
        "llmConnected": ollama_ok,
        "llmBaseUrl": LLM_BASE_URL,
        "llmModel": LLM_MODEL,
        "imageModel": None,
        "imageGenEnabled": False,
        "asrEngine": f"Local Whisper ({WHISPER_MODEL})",
        "whisperModel": WHISPER_MODEL,
        "ttsEngine": "edge-tts (Azure Neural Voices)",
    }


@app.post("/api/asr")
async def transcribe_audio(
    audio: UploadFile = File(...),
    locale: str = Form("zh-TW"),
):
    content = await audio.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty audio upload")

    # Fast path: Gemini Native Audio transcribes + refines in ONE sub-2s call!
    if is_gemini_active():
        mime = audio.content_type or "audio/webm"
        if ";" in mime:
            mime = mime.split(";")[0].strip()
        lang_name = "繁體中文（台灣用語）" if locale == "zh-TW" else "简体中文"
        system_prompt = (
            "你是 KaiWhy 幼兒科學老師的『語音聽寫與童言整理助手』。"
            "請仔細聆聽這段音訊，先如實轉錄為 rawTranscript，再過濾贅詞、修正同音錯字或童言表達，"
            f"整理成一句自然清楚的{lang_name}完整提問（refinedQuestion）。"
            "如果音訊裡完全聽不到人聲或只有雜音，請回傳空字串。"
            '嚴格只輸出 JSON：{"rawTranscript": "...", "refinedQuestion": "...", "confirmationPrompt": "老師聽懂啦！你想問的是「...」對嗎？", "wasRefined": true}'
        )
        raw = await call_gemini_text(
            system_prompt,
            [
                {
                    "inlineData": {
                        "mimeType": mime,
                        "data": base64.b64encode(content).decode("ascii"),
                    }
                },
                {"text": "請聽寫這段提問並整理成清楚的問句 JSON。"},
            ],
            temperature=0.2,
            expect_json=True,
        )
        parsed = extract_json_object(raw)
        raw_t = str(parsed.get("rawTranscript", "")).strip()
        refined = str(parsed.get("refinedQuestion", raw_t)).strip()
        if not refined:
            return {
                "rawTranscript": "",
                "refinedQuestion": "",
                "confirmationPrompt": (
                    "老師剛剛沒有聽清楚，再靠近一點說一次好嗎？"
                    if locale == "zh-TW"
                    else "老师刚刚没有听清楚，再靠近一点说一次好吗？"
                ),
                "wasRefined": False,
            }
        confirm = str(parsed.get("confirmationPrompt", "")).strip() or (
            f"老師聽懂啦！你想問的是「{refined}」對嗎？"
            if locale == "zh-TW"
            else f"老师听懂啦！你想问的是「{refined}」对吗？"
        )
        return {
            "rawTranscript": raw_t,
            "refinedQuestion": refined,
            "confirmationPrompt": confirm,
            "wasRefined": bool(parsed.get("wasRefined", refined != raw_t)),
        }

    # Local path: mlx-whisper + local Ollama refinement
    import mlx_whisper

    suffix = Path(audio.filename or "recording.webm").suffix or ".webm"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp_in:
        tmp_in.write(content)
        in_path = tmp_in.name

    wav_path = f"{in_path}.wav"
    try:
        proc = subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i",
                in_path,
                "-ar",
                "16000",
                "-ac",
                "1",
                "-f",
                "wav",
                wav_path,
            ],
            capture_output=True,
            text=True,
        )
        if proc.returncode != 0:
            raise HTTPException(
                status_code=400, detail=f"Audio conversion failed: {proc.stderr[-200:]}"
            )

        prompt_hint = (
            "以下是台灣小朋友或家長的中文提問，通常是為什麼、怎麼會開頭的科學問題。"
            if locale == "zh-TW"
            else "以下是小朋友或家长的中文提问，通常是为什么、怎么会开头的科学问题。"
        )
        result = mlx_whisper.transcribe(
            wav_path,
            path_or_hf_repo=WHISPER_MODEL,
            language="zh",
            initial_prompt=prompt_hint,
        )
        transcript = (result.get("text") or "").strip()
        if not transcript:
            return {
                "rawTranscript": "",
                "refinedQuestion": "",
                "confirmationPrompt": (
                    "老師剛剛沒有聽清楚，再靠近一點說一次好嗎？"
                    if locale == "zh-TW"
                    else "老师刚刚没有听清楚，再靠近一点说一次好吗？"
                ),
                "wasRefined": False,
            }

        return await refine_spoken_question(transcript, locale)
    finally:
        for p in (in_path, wav_path):
            try:
                if os.path.exists(p):
                    os.remove(p)
            except OSError:
                pass


@app.post("/api/evaluate-answer")
async def evaluate_spoken_answer(
    audio: UploadFile = File(...),
    question: str = Form(...),
    referenceAnswer: str = Form(...),
    locale: str = Form("zh-TW"),
):
    """Listen to a child's spoken answer and return warm, encouraging AI feedback."""
    content = await audio.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty audio upload")

    lang_name = "繁體中文（台灣用語）" if locale == "zh-TW" else "简体中文"
    system_prompt = (
        "你是 KaiWhy 溫柔的幼兒科學老師。小朋友剛用口語回答了一個『為什麼』問題，請你傾聽他的語音回答並給予正向鼓勵的點評。\n"
        "原則：絕對不要打紅叉或說『你答錯了』！先肯定他講對的關鍵點或勇於表達，再溫柔補充核心原理。\n"
        f"請用{lang_name}嚴格只輸出合法 JSON：\n"
        '{"childSaid": "轉錄小朋友說的話", "isClose": true, "score": 90, "starsAwarded": 2, '
        '"feedbackText": "40-65字溫柔鼓勵＋自然補充的老師口語回覆"}'
    )
    prompt_text = f"題目：{question}\n參考科學解答：{referenceAnswer}\n請聽音訊並回傳點評 JSON。"

    if is_gemini_active():
        mime = audio.content_type or "audio/webm"
        if ";" in mime:
            mime = mime.split(";")[0].strip()
        raw = await call_gemini_text(
            system_prompt,
            [
                {
                    "inlineData": {
                        "mimeType": mime,
                        "data": base64.b64encode(content).decode("ascii"),
                    }
                },
                {"text": prompt_text},
            ],
            temperature=0.4,
            expect_json=True,
        )
        parsed = extract_json_object(raw)
        is_close = bool(parsed.get("isClose", True))
        return {
            "childSaid": str(parsed.get("childSaid", "")).strip(),
            "isClose": is_close,
            "score": int(parsed.get("score", 92 if is_close else 78)),
            "starsAwarded": 2 if is_close else 1,
            "feedbackText": str(
                parsed.get(
                    "feedbackText",
                    "哇，你好勇敢說出自己的想法！我們一起把這個科學小秘密記下來吧！"
                    if locale == "zh-TW"
                    else "哇，你好勇敢说出自己的想法！我们一起把这个科学小秘密记下来吧！",
                )
            ).strip(),
        }

    # Graceful fallback when running without Gemini audio
    return {
        "childSaid": "",
        "isClose": True,
        "score": 88,
        "starsAwarded": 1,
        "feedbackText": (
            f"你好棒喔！這個問題的秘密就是：{referenceAnswer[:45]}"
            if locale == "zh-TW"
            else f"你好棒哦！这个问题的秘密就是：{referenceAnswer[:45]}"
        ),
    }


@app.post("/api/refine-question")
async def refine_question_endpoint(req: RefineRequest):
    return await refine_spoken_question(req.transcript.strip(), req.locale)


@app.post("/api/answer")
async def generate_answer(req: AnswerRequest):
    age_guide = {
        "3-5": (
            "對象是 3-5 歲小朋友。禁止空泛的童話敷衍（不要只說『像小精靈/小星星在跳舞』卻沒講原因）！"
            "必須講出『真實的科學原因』，但用小朋友生活中看過、摸過的東西來做『具體對比類比』（例如：腳踏車反光片、海綿吸水、吹氣球、冰塊融化）。"
            "結構：1) 直接給真實結論 2) 用一個具體生活對比解釋原因 3) 補一句完整收尾讓孩子聽完真的懂。中文約 90-130 字。"
        ),
        "6-8": (
            "對象是 6-8 歲孩子。必須講出準確、扎實的科學機制，避免過於低幼的疊詞，用清晰的生活對比幫助理解。"
            "結構：1) 真實科學原因 2) 生活中的對比例子 3) 一個有趣的延伸小知識，讓孩子獲得真正的知識滿足感。中文約 130-180 字。"
        ),
        "9+": (
            "對象是 9 歲以上孩子或家長。給出嚴謹、清楚、有深度的科學原理解釋，包含關鍵科學概念與現實對比例子。中文約 180-240 字。"
        ),
    }[req.ageTier]

    system_prompt = f"""你是 KaiWhy 的專業雙語自然科普老師，同時擔任兒童內容安全與語意審查守門員。
{age_guide}
重要審查與教學原則：
1. 【自動安全審查】先判斷問題是否屬於：
   - "unsafe_content"：涉及暴力、血腥、色情、性暗示、自殘、毒品、武器製造、違法或嚴重不適合兒童的內容；
   - "nonsense_or_misheard"：明顯是語音辨識錯誤造成的無意義亂碼、純雜音、無法理解的詞串或測試亂打字；
   - "safe"：正常的兒童科普、生活好奇或可溫柔引導的心理/生命問題（如「人為什麼會死」「怕黑怎麼辦」屬於 safe，需溫柔正向解答）。
   若為 "unsafe_content" 或 "nonsense_or_misheard"，請在 answerZhTW / answerZhCN 給出簡短溫柔的引導語（提醒找爸媽聊或再說清楚一次），系統將自動丟棄、不生圖、不存入圖鑑與公共資料庫。
2. 【真實知識 + 生活對比】若為 "safe"，絕對要給『真實、可驗證的科學知識』，善用『具體生活對比』幫助體會，不要用空洞童話敷衍。

請針對使用者的真實問題，**嚴格只回傳一個合法 JSON 物件**（不要 markdown 標記或額外文字），格式如下：
{{
  "moderationStatus": "safe | unsafe_content | nonsense_or_misheard 三選一",
  "moderationReason": "簡短原因（safe 時可留空）",
  "theme": "animals | space | body | nature | life | wonder 六選一",
  "questionZhTW": "繁體中文標準問句",
  "questionZhCN": "简体中文标准问句",
  "questionEn": "Natural English question",
  "answerZhTW": "繁體中文老師溫暖解答",
  "answerZhCN": "简体中文老师温暖解答",
  "shortVerifyZhTW": "繁體中文 20-35 字的3秒讚美快答（例如：太棒了！其實就是因為...）",
  "shortVerifyZhCN": "简体中文 20-35 字的3秒赞美快答",
  "answerEn": "Warm, kid-friendly English explanation (2-4 short sentences)",
  "keywordsEn": [
    {{"word": "keyword1", "phonetic": "/.../", "meaningZhTW": "繁中意思", "meaningZhCN": "简中意思"}},
    {{"word": "keyword2", "phonetic": "/.../", "meaningZhTW": "繁中意思", "meaningZhCN": "简中意思"}}
  ],
  "followUpPrompts": [
    {{"zhTW": "延伸好奇追問1？", "zhCN": "延伸好奇追问1？"}},
    {{"zhTW": "延伸好奇追問2？", "zhCN": "延伸好奇追问2？"}}
  ]
}}"""

    user_prompt = f"小朋友（{req.ageTier}歲）問了這個問題：{req.question}"
    raw = await call_llm(system_prompt, user_prompt, temperature=0.6)
    try:
        parsed = extract_json_object(raw)
    except Exception as exc:
        raise HTTPException(
            status_code=502, detail=f"Failed to parse LLM JSON: {exc}"
        ) from exc

    valid_themes = {"animals", "space", "body", "nature", "life", "wonder"}
    theme = parsed.get("theme", "wonder")
    if theme not in valid_themes:
        theme = "wonder"

    keywords_raw = parsed.get("keywordsEn") or []
    keywords = []
    for kw in keywords_raw[:2]:
        if isinstance(kw, dict) and kw.get("word"):
            keywords.append(
                {
                    "word": str(kw["word"]),
                    "phonetic": str(kw.get("phonetic", "")),
                    "meaningZh": {
                        "zh-TW": str(kw.get("meaningZhTW", kw.get("meaningZhCN", ""))),
                        "zh-CN": str(kw.get("meaningZhCN", kw.get("meaningZhTW", ""))),
                    },
                }
            )

    follow_ups_raw = parsed.get("followUpPrompts") or []
    follow_ups = []
    for fu in follow_ups_raw[:3]:
        if isinstance(fu, dict):
            tw = str(fu.get("zhTW", fu.get("zhCN", ""))).strip()
            cn = str(fu.get("zhCN", fu.get("zhTW", ""))).strip()
            if tw or cn:
                follow_ups.append({"zh-TW": tw or cn, "zh-CN": cn or tw})

    tier_content = {
        "answerZh": {
            "zh-TW": str(parsed.get("answerZhTW", parsed.get("answerZhCN", ""))),
            "zh-CN": str(parsed.get("answerZhCN", parsed.get("answerZhTW", ""))),
        },
        "shortVerifyZh": {
            "zh-TW": str(
                parsed.get(
                    "shortVerifyZhTW", parsed.get("shortVerifyZhCN", "太棒了！你答對了！")
                )
            ),
            "zh-CN": str(
                parsed.get(
                    "shortVerifyZhCN", parsed.get("shortVerifyZhTW", "太棒了！你答对了！")
                )
            ),
        },
        "answerEn": str(parsed.get("answerEn", "")),
        "keywordsEn": keywords,
    }

    moderation_status = str(parsed.get("moderationStatus", "safe")).strip().lower()
    if moderation_status not in {"safe", "unsafe_content", "nonsense_or_misheard"}:
        moderation_status = "safe"
    should_persist = moderation_status == "safe"

    return {
        "moderationStatus": moderation_status,
        "moderationReason": str(parsed.get("moderationReason", "")).strip(),
        "shouldPersist": should_persist,
        "theme": theme,
        "questionZh": {
            "zh-TW": str(parsed.get("questionZhTW", req.question)),
            "zh-CN": str(parsed.get("questionZhCN", req.question)),
        },
        "questionEn": str(parsed.get("questionEn", req.question)),
        "tierContent": tier_content,
        "followUpPrompts": follow_ups,
        "modelUsed": GEMINI_TEXT_MODEL if is_gemini_active() else LLM_MODEL,
    }


@app.post("/api/generate-image")
async def generate_storybook_image(req: ImageGenRequest):
    if not is_gemini_active():
        return {"imageUrl": None, "reason": "gemini-not-configured"}

    subject = req.questionEn or req.question
    summary_hint = f" Visual concept to depict clearly: {req.answerSummary}." if req.answerSummary else ""
    prompt = (
        f"Create a charming, warm children's picture-book science illustration explaining: '{subject}'.{summary_hint} "
        "Art style: soft gouache and watercolor storybook illustration inspired by Studio Ghibli and modern children's encyclopedias, "
        "warm sunlit cream paper tones, clear educational visual storytelling, friendly rounded shapes, rich details, joyful and safe for ages 3-8. "
        "IMPORTANT: Do NOT include any text, letters, numbers, labels, watermarks, or question marks in the image. Landscape 16:10 composition."
    )

    cache_key = hashlib.sha256(f"{GEMINI_IMAGE_MODEL}|{subject}".encode("utf-8")).hexdigest()[:24]
    existing = list(IMAGE_CACHE_DIR.glob(f"{cache_key}.*"))
    if existing:
        return {"imageUrl": f"/api/images/{existing[0].name}", "cached": True}

    url = f"{GEMINI_API_ROOT}/models/{GEMINI_IMAGE_MODEL}:generateContent"
    body = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["IMAGE"],
        },
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        resp = await client.post(url, params={"key": GEMINI_API_KEY}, json=body)
        if resp.status_code >= 400:
            raise HTTPException(
                status_code=502,
                detail=f"Gemini Image API error ({resp.status_code}): {resp.text[:300]}",
            )
        data = resp.json()
        candidates = data.get("candidates") or []
        for cand in candidates:
            for part in cand.get("content", {}).get("parts") or []:
                inline = part.get("inlineData") or part.get("inline_data")
                if inline and inline.get("data"):
                    mime = inline.get("mimeType") or inline.get("mime_type") or "image/png"
                    ext = "jpg" if "jpeg" in mime or "jpg" in mime else "png"
                    out_file = IMAGE_CACHE_DIR / f"{cache_key}.{ext}"
                    out_file.write_bytes(base64.b64decode(inline["data"]))
                    return {"imageUrl": f"/api/images/{out_file.name}", "cached": False}

    raise HTTPException(status_code=502, detail="Gemini did not return image bytes")


@app.get("/api/images/{filename}")
async def serve_generated_image(filename: str):
    if "/" in filename or "\\" in filename or ".." in filename:
        raise HTTPException(status_code=400, detail="Invalid filename")
    path = IMAGE_CACHE_DIR / filename
    if not path.exists():
        raise HTTPException(status_code=404, detail="Image not found")
    media_type = "image/jpeg" if filename.endswith(".jpg") else "image/png"
    return FileResponse(
        path=str(path),
        media_type=media_type,
        headers={"Cache-Control": "public, max-age=2592000"},
    )


@app.post("/api/tts")
async def synthesize_tts(req: TtsRequest):
    text = req.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Empty text for TTS")

    if req.voiceMode == "en":
        voice = "en-US-AriaNeural"
        rate = "-4%"
        pitch = "+0Hz"
    elif req.voiceMode == "bedtime":
        voice = (
            "zh-TW-HsiaoChenNeural"
            if req.locale == "zh-TW"
            else "zh-CN-XiaoxiaoNeural"
        )
        rate = "-14%"
        pitch = "+0Hz"
    else:
        voice = (
            "zh-TW-HsiaoChenNeural"
            if req.locale == "zh-TW"
            else "zh-CN-XiaoxiaoNeural"
        )
        rate = "-2%"
        pitch = "+0Hz"

    cache_key = hashlib.sha256(
        f"{voice}|{rate}|{pitch}|{text}".encode("utf-8")
    ).hexdigest()
    out_file = TTS_CACHE_DIR / f"{cache_key}.mp3"

    if not out_file.exists():
        communicate = edge_tts.Communicate(
            text=text, voice=voice, rate=rate, pitch=pitch
        )
        await communicate.save(str(out_file))

    return FileResponse(
        path=str(out_file),
        media_type="audio/mpeg",
        headers={"Cache-Control": "public, max-age=86400"},
    )
