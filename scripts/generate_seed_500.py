"""
Expand KaiWhy base knowledge library from 202 -> 502 cards (+300 brand-new 3-10yo
high-frequency kids' "Why?" questions, 50 per theme) using Gemini 3.5 Flash-Lite
with strict responseSchema enforcement.
"""

import asyncio
import json
import os
import re
import time
from pathlib import Path

import httpx
from dotenv import load_dotenv

ROOT = Path("/Volumes/4T M2 SSD/AI Native Company OS/Kai_Why")
load_dotenv(ROOT / "server" / ".env")

API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
MODEL = os.getenv("GEMINI_TEXT_MODEL", "gemini-3.5-flash-lite").strip()
API_URL = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"

EXISTING_200_PATH = ROOT / "src" / "data" / "expandedSeedQuestions.json"
OUT_500_PATH = ROOT / "src" / "data" / "expandedSeedQuestions500.json"

THEMES_META = {
    "animals": "動物與恐龍（動物行為、海洋生物、昆蟲、鳥類、史前恐龍、寵物奧秘）",
    "space": "宇宙與太空（太陽系行星、恆星黑洞、太空人生活、火箭衛星、地球天文現象）",
    "body": "身體小秘密（器官運作、感官、牙齒骨骼、睡眠情緒、生病免疫、成長變化）",
    "nature": "自然與天氣（天氣氣候、植物花草、地質地形、水循環、四季生態）",
    "life": "生活大發現（日常物理化學、家電交通工具、食物科學、生活小物品原理）",
    "wonder": "奇思妙想與人文（音樂藝術、語言文字、時間曆法、AI科技、友誼心理、歷史文化）",
}

ILLUSTRATION_KEYS_BY_THEME: dict[str, list[str]] = {
    "animals": ["dinosaurs-extinct", "dog-wag-tail", "cat-purr", "penguin-feet"],
    "space": ["moon-shapes", "stars-twinkle", "sky-blue"],
    "body": ["why-sleep", "why-hiccup", "why-tears", "why-yawn", "too-much-sugar", "brain-freeze"],
    "nature": ["rainbow-colors", "thunder-lightning", "ocean-salty", "winter-snow", "clouds-float", "autumn-leaves", "red-sunset"],
    "life": ["airplane-fly", "brain-freeze", "rainbow-colors"],
    "wonder": ["why-people-die", "monster-under-bed", "stars-twinkle", "why-sleep"],
}

CITIES: list[dict[str, str]] = [
    {"zh-TW": "台北市", "zh-CN": "台北市"},
    {"zh-TW": "新北市", "zh-CN": "新北市"},
    {"zh-TW": "台中市", "zh-CN": "台中市"},
    {"zh-TW": "高雄市", "zh-CN": "高雄市"},
    {"zh-TW": "香港", "zh-CN": "香港"},
    {"zh-TW": "新加坡", "zh-CN": "新加坡"},
    {"zh-TW": "上海市", "zh-CN": "上海市"},
    {"zh-TW": "北京市", "zh-CN": "北京市"},
]


def load_existing_titles() -> set[str]:
    titles: set[str] = set()
    if EXISTING_200_PATH.exists():
        for item in json.loads(EXISTING_200_PATH.read_text(encoding="utf-8")):
            t = item.get("questionZh", {}).get("zh-TW", "")
            if t:
                titles.add(t)
    return titles


async def generate_new_titles_for_theme(
    client: httpx.AsyncClient,
    sem: asyncio.Semaphore,
    theme: str,
    existing_in_theme: list[str],
    count: int = 50,
) -> list[str]:
    schema = {
        "type": "ARRAY",
        "items": {"type": "STRING"},
    }
    system_prompt = (
        "你是頂尖兒童科普編輯，專門收集 3-10 歲小朋友最常問、最有趣、最能引發好奇心的「為什麼」問題。"
        "請用繁體中文（台灣用語）輸出，每個問題都以「為什麼」開頭、以「？」結尾，且絕對不可與已有題目重複或高度雷同。"
    )
    avoid_text = "\n".join(f"- {t}" for t in existing_in_theme)
    user_prompt = (
        f"主題：{THEMES_META[theme]}\n"
        f"請產出 {count} 個全新、不重複、3-10 歲小朋友超愛問的『為什麼』問題。\n"
        f"以下為已有題目，請完全避開：\n{avoid_text}"
    )
    body = {
        "systemInstruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
        "generationConfig": {
            "temperature": 0.7,
            "responseMimeType": "application/json",
            "responseSchema": schema,
        },
    }
    async with sem:
        for attempt in range(3):
            try:
                resp = await client.post(API_URL, params={"key": API_KEY}, json=body)
                if resp.status_code >= 400:
                    raise RuntimeError(f"HTTP {resp.status_code}: {resp.text[:200]}")
                text = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
                arr = json.loads(text)
                deduped = []
                seen = set(existing_in_theme)
                for q in arr:
                    q_str = str(q).strip()
                    if q_str and q_str not in seen:
                        seen.add(q_str)
                        deduped.append(q_str)
                print(f"  [TITLES] {theme}: got {len(deduped)} unique new questions")
                return deduped[:count]
            except Exception as exc:
                print(f"  [TITLE RETRY {attempt+1}] {theme}: {exc}")
                await asyncio.sleep(2)
        raise RuntimeError(f"Failed title gen for {theme}")


async def generate_card_batch(
    client: httpx.AsyncClient,
    sem: asyncio.Semaphore,
    theme: str,
    batch_idx: int,
    questions: list[str],
) -> list[dict]:
    tier_schema = {
        "type": "OBJECT",
        "properties": {
            "zhTW": {"type": "STRING"},
            "zhCN": {"type": "STRING"},
            "shortTW": {"type": "STRING"},
            "shortCN": {"type": "STRING"},
            "en": {"type": "STRING"},
        },
        "required": ["zhTW", "zhCN", "shortTW", "shortCN", "en"],
    }
    response_schema = {
        "type": "ARRAY",
        "items": {
            "type": "OBJECT",
            "properties": {
                "slug": {"type": "STRING"},
                "questionZhTW": {"type": "STRING"},
                "questionZhCN": {"type": "STRING"},
                "questionEn": {"type": "STRING"},
                "aliases": {"type": "ARRAY", "items": {"type": "STRING"}},
                "tier35": tier_schema,
                "tier68": tier_schema,
                "tier9p": tier_schema,
                "keywordsEn": {
                    "type": "ARRAY",
                    "items": {
                        "type": "OBJECT",
                        "properties": {
                            "word": {"type": "STRING"},
                            "phonetic": {"type": "STRING"},
                            "tw": {"type": "STRING"},
                            "cn": {"type": "STRING"},
                        },
                        "required": ["word", "phonetic", "tw", "cn"],
                    },
                },
                "followUps": {
                    "type": "ARRAY",
                    "items": {
                        "type": "OBJECT",
                        "properties": {
                            "tw": {"type": "STRING"},
                            "cn": {"type": "STRING"},
                        },
                        "required": ["tw", "cn"],
                    },
                },
            },
            "required": [
                "slug", "questionZhTW", "questionZhCN", "questionEn",
                "aliases", "tier35", "tier68", "tier9p", "keywordsEn", "followUps",
            ],
        },
    }

    system_prompt = """你是 KaiWhy 兒童雙語自然科普總編。
請為這組 3-10 歲「為什麼」問題產生真實科學原理 + 具體生活對比類比的雙語知識卡。
要求：
1. 嚴禁空洞童話敷衍，必須講清楚真實原因，並用孩子日常看過/摸過的物品做對比。
2. 分齡標準：3-5歲(65-95字+生活對比)、6-8歲(100-135字+因果與對比)、9+歲(135-175字+扎實科學概念)。
3. 同時提供繁體中文（台灣用語）、簡體中文、自然英文解答、2個核心英文單字（含音標）與2個延伸追問。"""

    numbered = "\n".join(f"{i+1}. {q}" for i, q in enumerate(questions))
    body = {
        "systemInstruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"role": "user", "parts": [{"text": f"主題：{theme}\n請為以下 {len(questions)} 題產生標準卡片陣列：\n{numbered}"}]}],
        "generationConfig": {
            "temperature": 0.4,
            "maxOutputTokens": 8192,
            "responseMimeType": "application/json",
            "responseSchema": response_schema,
        },
    }

    async with sem:
        for attempt in range(3):
            try:
                resp = await client.post(API_URL, params={"key": API_KEY}, json=body)
                if resp.status_code >= 400:
                    raise RuntimeError(f"HTTP {resp.status_code}: {resp.text[:200]}")
                text = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
                items = json.loads(text)
                print(f"  [OK] {theme} #{batch_idx+1}: {len(items)} cards")
                return items
            except Exception as exc:
                print(f"  [RETRY {attempt+1}] {theme} #{batch_idx+1}: {exc}")
                await asyncio.sleep(2 * (attempt + 1))
        return []


def to_question_card(raw: dict, theme: str, global_idx: int) -> dict:
    slug = re.sub(r"[^a-z0-9-]+", "-", str(raw.get("slug", f"{theme}-{global_idx}")).lower()).strip("-")
    card_id = f"seed500-{theme}-{global_idx:03d}-{slug[:22]}"
    illus_pool = ILLUSTRATION_KEYS_BY_THEME[theme]
    illus_key = illus_pool[global_idx % len(illus_pool)]
    city = CITIES[global_idx % len(CITIES)]

    kws = []
    for kw in (raw.get("keywordsEn") or [])[:2]:
        if isinstance(kw, dict) and kw.get("word"):
            kws.append({
                "word": str(kw["word"]),
                "phonetic": str(kw.get("phonetic", "")),
                "meaningZh": {
                    "zh-TW": str(kw.get("tw", kw.get("cn", ""))),
                    "zh-CN": str(kw.get("cn", kw.get("tw", ""))),
                },
            })

    def make_tier(t_obj: dict) -> dict:
        t_obj = t_obj if isinstance(t_obj, dict) else {}
        tw = str(t_obj.get("zhTW", t_obj.get("zhCN", "")))
        cn = str(t_obj.get("zhCN", t_obj.get("zhTW", "")))
        stw = str(t_obj.get("shortTW", t_obj.get("shortCN", "太棒了！你答對了！")))
        scn = str(t_obj.get("shortCN", t_obj.get("shortTW", "太棒了！你答对了！")))
        return {
            "answerZh": {"zh-TW": tw, "zh-CN": cn},
            "shortVerifyZh": {"zh-TW": stw, "zh-CN": scn},
            "answerEn": str(t_obj.get("en", "")),
            "keywordsEn": kws,
        }

    follow_ups = []
    for fu in (raw.get("followUps") or [])[:2]:
        if isinstance(fu, dict):
            tw = str(fu.get("tw", fu.get("cn", ""))).strip()
            cn = str(fu.get("cn", fu.get("tw", ""))).strip()
            if tw or cn:
                follow_ups.append({"zh-TW": tw or cn, "zh-CN": cn or tw})

    return {
        "id": card_id,
        "theme": theme,
        "questionZh": {
            "zh-TW": str(raw.get("questionZhTW", "")),
            "zh-CN": str(raw.get("questionZhCN", "")),
        },
        "questionEn": str(raw.get("questionEn", "")),
        "aliases": [str(a) for a in (raw.get("aliases") or []) if a],
        "tiers": {
            "3-5": make_tier(raw.get("tier35") or {}),
            "6-8": make_tier(raw.get("tier68") or {}),
            "9+": make_tier(raw.get("tier9p") or {}),
        },
        "followUpIds": [],
        "followUpPrompts": follow_ups,
        "illustrationKey": illus_key,
        "cityCount": 8 + ((global_idx * 13) % 92),
        "cityName": city,
        "createdAt": 1732500000000 - global_idx * 3600000,
    }


async def main():
    if not API_KEY:
        raise SystemExit("GEMINI_API_KEY missing in server/.env")

    t0 = time.time()
    existing_200 = json.loads(EXISTING_200_PATH.read_text(encoding="utf-8"))
    existing_by_theme: dict[str, list[str]] = {k: [] for k in THEMES_META}
    for c in existing_200:
        th = c.get("theme", "wonder")
        if th in existing_by_theme:
            existing_by_theme[th].append(c["questionZh"]["zh-TW"])

    sem_titles = asyncio.Semaphore(6)
    sem_cards = asyncio.Semaphore(12)

    async with httpx.AsyncClient(timeout=90.0) as client:
        print("Phase 1: Generating 300 unique new question titles (50 per theme)...")
        title_tasks = [
            (theme, generate_new_titles_for_theme(client, sem_titles, theme, existing_by_theme[theme], 50))
            for theme in THEMES_META
        ]
        title_results = await asyncio.gather(*(t[1] for t in title_tasks))

        print("Phase 2: Generating 300 full 3-tier bilingual cards in parallel...")
        batch_tasks = []
        for (theme, _), q_list in zip(title_tasks, title_results):
            for b_idx in range(0, len(q_list), 5):
                chunk = q_list[b_idx : b_idx + 5]
                batch_tasks.append((theme, generate_card_batch(client, sem_cards, theme, b_idx // 5, chunk)))

        batch_results = await asyncio.gather(*(t[1] for t in batch_tasks))

    cards = []
    global_idx = 1
    seen_titles = load_existing_titles()
    for (theme, _), items in zip(batch_tasks, batch_results):
        for raw in items:
            q_tw = str(raw.get("questionZhTW", "")).strip()
            if not q_tw or q_tw in seen_titles:
                continue
            seen_titles.add(q_tw)
            cards.append(to_question_card(raw, theme, global_idx))
            global_idx += 1

    OUT_500_PATH.write_text(json.dumps(cards, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"DONE: Generated {len(cards)} additional cards -> {OUT_500_PATH} in {time.time() - t0:.1f}s")


if __name__ == "__main__":
    asyncio.run(main())
