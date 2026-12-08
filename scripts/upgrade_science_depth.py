"""
Audit & upgrade science depth across ALL 502 KaiWhy cards:
1. Upgrades ALL 22 core cards in src/data/seedQuestions.ts (3-5 & 6-8 tiers).
2. Scans all 480 cards in src/data/expandedSeedQuestions.json &
   src/data/expandedSeedQuestions500.json for short answers (<65 chars for 3-5,
   <95 chars for 6-8) or fairy-tale fluff, and upgrades them in parallel batches
   using Gemini 3.5 Flash-Lite with strict responseSchema.
"""

import asyncio
import json
import os
import re
import time
from pathlib import Path
from typing import Any

import httpx
from dotenv import load_dotenv

ROOT = Path("/Volumes/4T M2 SSD/AI Native Company OS/Kai_Why")
load_dotenv(ROOT / "server" / ".env")

API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
MODEL = os.getenv("GEMINI_TEXT_MODEL", "gemini-3.5-flash-lite").strip()
API_URL = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"

CORE_TS_PATH = ROOT / "src" / "data" / "seedQuestions.ts"
EXP_200_PATH = ROOT / "src" / "data" / "expandedSeedQuestions.json"
EXP_500_PATH = ROOT / "src" / "data" / "expandedSeedQuestions500.json"

FLUFF_TERMS = [
    "小精靈",
    "小精灵",
    "精靈",
    "精灵",
    "小魔法",
    "魔法",
    "魔杖",
    "仙子",
    "在跳舞",
    "小仙子",
]

BATCH_SIZE = 5
CONCURRENCY = 12

RESPONSE_SCHEMA = {
    "type": "ARRAY",
    "items": {
        "type": "OBJECT",
        "properties": {
            "id": {"type": "STRING"},
            "tier35": {
                "type": "OBJECT",
                "properties": {
                    "answerZhTW": {"type": "STRING"},
                    "answerZhCN": {"type": "STRING"},
                    "shortVerifyZhTW": {"type": "STRING"},
                    "shortVerifyZhCN": {"type": "STRING"},
                    "answerEn": {"type": "STRING"},
                },
                "required": [
                    "answerZhTW",
                    "answerZhCN",
                    "shortVerifyZhTW",
                    "shortVerifyZhCN",
                    "answerEn",
                ],
            },
            "tier68": {
                "type": "OBJECT",
                "properties": {
                    "answerZhTW": {"type": "STRING"},
                    "answerZhCN": {"type": "STRING"},
                    "shortVerifyZhTW": {"type": "STRING"},
                    "shortVerifyZhCN": {"type": "STRING"},
                    "answerEn": {"type": "STRING"},
                },
                "required": [
                    "answerZhTW",
                    "answerZhCN",
                    "shortVerifyZhTW",
                    "shortVerifyZhCN",
                    "answerEn",
                ],
            },
        },
        "required": ["id", "tier35", "tier68"],
    },
}

SYSTEM_PROMPT = """你是頂尖兒童科普教育家，正在為 KaiWhy（面向 3–8 歲雙語家庭的活百科）升級科普回答品質。

核心原則（必須嚴格遵守）：
1. 每個回答都必須講出**真實、準確的科學原理或自然/心理機制**，並搭配**一個具體、貼近孩子日常生活的類比**（例如像手電筒照球、像冰杯外壁冒水珠、像彈簧回彈、像濾網篩沙子）。
2. **嚴禁空洞童話敷衍**！絕對不可出現以下詞彙：「小精靈」「精靈」「小魔法」「魔法」「魔杖」「仙子」「在跳舞」「太陽公公」「開派對」。
3. 對於敏感/心理類問題（如死亡、怕黑/怪獸），保持溫暖、誠實、去恐懼化，同時講出真實的自然循環或視覺/大腦原理。
4. 嚴格符合字數與分齡標準：
   - tier35（3–5 歲）：answerZhTW 與 answerZhCN 皆須 **75–110 字**，語氣親切溫暖、用孩子聽得懂的具體生活比喻講清真實原因；shortVerifyZhTW/CN 約 28–45 字，是孩子說「我知道！」時的 3 秒快答誇獎與重點複述；answerEn 為 1–2 句自然清晰的兒童英文。
   - tier68（6–8 歲）：answerZhTW 與 answerZhCN 皆須 **115–160 字**，結構清晰呈現「現象 → 真實科學機制 → 生活例子」；shortVerifyZhTW/CN 約 30–50 字；answerEn 為 2 句準確清晰的兒童科普英文。
5. zh-TW 須使用道地台灣繁體中文用語，zh-CN 須使用道地大陸簡體中文用語，不可混雜。
6. 輸出 JSON 陣列，每筆物件的 `id` 必須與輸入完全一致。"""


def needs_upgrade(card: dict[str, Any]) -> bool:
    t35 = card["tiers"]["3-5"]
    t68 = card["tiers"]["6-8"]
    a35_tw = t35["answerZh"]["zh-TW"]
    a35_cn = t35["answerZh"]["zh-CN"]
    a68_tw = t68["answerZh"]["zh-TW"]
    a68_cn = t68["answerZh"]["zh-CN"]
    if len(a35_tw) < 65 or len(a35_cn) < 65 or len(a68_tw) < 95 or len(a68_cn) < 95:
        return True
    blob = (
        a35_tw
        + a35_cn
        + a68_tw
        + a68_cn
        + t35["shortVerifyZh"]["zh-TW"]
        + t68["shortVerifyZh"]["zh-TW"]
    )
    return any(term in blob for term in FLUFF_TERMS)


async def upgrade_batch(
    client: httpx.AsyncClient,
    sem: asyncio.Semaphore,
    batch: list[dict[str, str]],
    batch_idx: int,
) -> list[dict[str, Any]]:
    lines = []
    for item in batch:
        lines.append(
            f"- id: {item['id']}\n"
            f"  問題(繁): {item['questionTW']}\n"
            f"  問題(英): {item['questionEn']}\n"
            f"  主題: {item['theme']}\n"
            f"  參考9+科普: {item['ref9plus'][:180]}"
        )
    user_prompt = (
        f"請為以下 {len(batch)} 題升級 `tier35` 與 `tier68` 的真實科普內容（真實科學原因 + 具體生活類比，絕不使用精靈/魔法等敷衍語）：\n\n"
        + "\n".join(lines)
    )
    body = {
        "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
        "generationConfig": {
            "temperature": 0.35,
            "responseMimeType": "application/json",
            "responseSchema": RESPONSE_SCHEMA,
        },
    }
    async with sem:
        for attempt in range(3):
            try:
                resp = await client.post(API_URL, params={"key": API_KEY}, json=body)
                if resp.status_code == 200:
                    data = resp.json()
                    text = data["candidates"][0]["content"]["parts"][0]["text"]
                    parsed = json.loads(text)
                    if isinstance(parsed, list) and len(parsed) > 0:
                        return parsed
                else:
                    print(f"[batch {batch_idx}] HTTP {resp.status_code}: {resp.text[:160]}")
            except Exception as e:
                print(f"[batch {batch_idx}] attempt {attempt + 1} error: {e}")
            await asyncio.sleep(1.2 * (attempt + 1))
    return []


def extract_core_cards_meta(ts_text: str) -> list[dict[str, str]]:
    """Extract the 22 core cards' id, theme, questionTW, questionEn, and 9+ answerZh as reference."""
    core_start = ts_text.index("const CORE_SEED_QUESTIONS")
    core_end = ts_text.index("export const SEED_QUESTIONS")
    core_section = ts_text[core_start:core_end]

    # Split by card id markers
    id_matches = list(re.finditer(r"^\s+id:\s*'([^']+)',", core_section, re.MULTILINE))
    cards: list[dict[str, str]] = []
    for idx, m in enumerate(id_matches):
        start = m.start()
        end = id_matches[idx + 1].start() if idx + 1 < len(id_matches) else len(core_section)
        block = core_section[start:end]
        cid = m.group(1)
        theme_m = re.search(r"theme:\s*'([^']+)'", block)
        qtw_m = re.search(r"questionZh:\s*\{\s*'zh-TW':\s*'([^']+)'", block)
        qen_m = re.search(r"questionEn:\s*'([^']+)'", block)
        ref9_m = re.search(r"'9\+':\s*\{[\s\S]*?'zh-TW':\s*'([^']+)'", block)
        cards.append(
            {
                "id": cid,
                "theme": theme_m.group(1) if theme_m else "wonder",
                "questionTW": qtw_m.group(1) if qtw_m else cid,
                "questionEn": qen_m.group(1) if qen_m else cid,
                "ref9plus": ref9_m.group(1) if ref9_m else "",
            }
        )
    return cards


def ts_str(val: str) -> str:
    """Serialize string as safe single-quoted or double-quoted JS string literal."""
    return json.dumps(val, ensure_ascii=False)


def patch_tier_block(tier_block: str, upgraded: dict[str, str]) -> str:
    """Replace answerZh, shortVerifyZh, and answerEn inside a single tier block ('3-5' or '6-8')."""
    new_block = re.sub(
        r"(answerZh:\s*\{\s*\n\s*'zh-TW':\s*)(?:'(?:\\.|[^'])*'|\"(?:\\.|[^\"])*\")(\s*,\s*\n\s*'zh-CN':\s*)(?:'(?:\\.|[^'])*'|\"(?:\\.|[^\"])*\")",
        lambda m: f"{m.group(1)}{ts_str(upgraded['answerZhTW'])}{m.group(2)}{ts_str(upgraded['answerZhCN'])}",
        tier_block,
        count=1,
    )
    new_block = re.sub(
        r"(shortVerifyZh:\s*\{\s*\n\s*'zh-TW':\s*)(?:'(?:\\.|[^'])*'|\"(?:\\.|[^\"])*\")(\s*,\s*\n\s*'zh-CN':\s*)(?:'(?:\\.|[^'])*'|\"(?:\\.|[^\"])*\")",
        lambda m: f"{m.group(1)}{ts_str(upgraded['shortVerifyZhTW'])}{m.group(2)}{ts_str(upgraded['shortVerifyZhCN'])}",
        new_block,
        count=1,
    )
    new_block = re.sub(
        r"(answerEn:\s*\n?\s*)(?:'(?:\\.|[^'])*'|\"(?:\\.|[^\"])*\")",
        lambda m: f"{m.group(1)}{ts_str(upgraded['answerEn'])}",
        new_block,
        count=1,
    )
    return new_block


def patch_core_ts(ts_text: str, upgraded_by_id: dict[str, dict[str, Any]]) -> tuple[str, int]:
    core_start = ts_text.index("const CORE_SEED_QUESTIONS")
    core_end = ts_text.index("export const SEED_QUESTIONS")
    prefix = ts_text[:core_start]
    core_section = ts_text[core_start:core_end]
    suffix = ts_text[core_end:]

    id_matches = list(re.finditer(r"^\s+id:\s*'([^']+)',", core_section, re.MULTILINE))
    rebuilt_parts: list[str] = []
    last_pos = 0
    patched_count = 0

    for idx, m in enumerate(id_matches):
        start = m.start()
        end = id_matches[idx + 1].start() if idx + 1 < len(id_matches) else len(core_section)
        rebuilt_parts.append(core_section[last_pos:start])
        block = core_section[start:end]
        cid = m.group(1)

        if cid in upgraded_by_id:
            up = upgraded_by_id[cid]
            t35_m = re.search(r"'3-5':\s*\{", block)
            t68_m = re.search(r"'6-8':\s*\{", block)
            t9_m = re.search(r"'9\+':\s*\{", block)
            if t35_m and t68_m and t9_m:
                part_before = block[: t35_m.start()]
                block_35 = patch_tier_block(block[t35_m.start() : t68_m.start()], up["tier35"])
                block_68 = patch_tier_block(block[t68_m.start() : t9_m.start()], up["tier68"])
                part_after = block[t9_m.start() :]
                block = part_before + block_35 + block_68 + part_after
                patched_count += 1

        rebuilt_parts.append(block)
        last_pos = end

    rebuilt_parts.append(core_section[last_pos:])
    return prefix + "".join(rebuilt_parts) + suffix, patched_count


def apply_json_upgrades(path: Path, upgraded_by_id: dict[str, dict[str, Any]]) -> int:
    cards = json.loads(path.read_text(encoding="utf-8"))
    updated = 0
    for c in cards:
        cid = c["id"]
        if cid in upgraded_by_id:
            up = upgraded_by_id[cid]
            c["tiers"]["3-5"]["answerZh"] = {
                "zh-TW": up["tier35"]["answerZhTW"],
                "zh-CN": up["tier35"]["answerZhCN"],
            }
            c["tiers"]["3-5"]["shortVerifyZh"] = {
                "zh-TW": up["tier35"]["shortVerifyZhTW"],
                "zh-CN": up["tier35"]["shortVerifyZhCN"],
            }
            c["tiers"]["3-5"]["answerEn"] = up["tier35"]["answerEn"]

            c["tiers"]["6-8"]["answerZh"] = {
                "zh-TW": up["tier68"]["answerZhTW"],
                "zh-CN": up["tier68"]["answerZhCN"],
            }
            c["tiers"]["6-8"]["shortVerifyZh"] = {
                "zh-TW": up["tier68"]["shortVerifyZhTW"],
                "zh-CN": up["tier68"]["shortVerifyZhCN"],
            }
            c["tiers"]["6-8"]["answerEn"] = up["tier68"]["answerEn"]
            updated += 1
    path.write_text(json.dumps(cards, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return updated


async def main() -> None:
    if not API_KEY:
        raise RuntimeError("GEMINI_API_KEY not found in server/.env")

    t0 = time.time()
    ts_text = CORE_TS_PATH.read_text(encoding="utf-8")
    core_meta = extract_core_cards_meta(ts_text)
    print(f"Found {len(core_meta)} core cards in seedQuestions.ts (upgrading ALL).")

    exp200 = json.loads(EXP_200_PATH.read_text(encoding="utf-8"))
    exp500 = json.loads(EXP_500_PATH.read_text(encoding="utf-8"))

    flagged_200 = [
        {
            "id": c["id"],
            "theme": c["theme"],
            "questionTW": c["questionZh"]["zh-TW"],
            "questionEn": c["questionEn"],
            "ref9plus": c["tiers"]["9+"]["answerZh"]["zh-TW"],
        }
        for c in exp200
        if needs_upgrade(c)
    ]
    flagged_500 = [
        {
            "id": c["id"],
            "theme": c["theme"],
            "questionTW": c["questionZh"]["zh-TW"],
            "questionEn": c["questionEn"],
            "ref9plus": c["tiers"]["9+"]["answerZh"]["zh-TW"],
        }
        for c in exp500
        if needs_upgrade(c)
    ]

    print(
        f"Audit flagged: core={len(core_meta)}, expanded200={len(flagged_200)}/{len(exp200)}, "
        f"expanded500={len(flagged_500)}/{len(exp500)}"
    )

    all_targets = core_meta + flagged_200 + flagged_500
    batches = [all_targets[i : i + BATCH_SIZE] for i in range(0, len(all_targets), BATCH_SIZE)]
    print(f"Running {len(batches)} parallel batches (model={MODEL}, concurrency={CONCURRENCY})...")

    sem = asyncio.Semaphore(CONCURRENCY)
    upgraded_by_id: dict[str, dict[str, Any]] = {}

    async with httpx.AsyncClient(timeout=60.0) as client:
        tasks = [upgrade_batch(client, sem, b, i) for i, b in enumerate(batches)]
        results = await asyncio.gather(*tasks)
        for batch_res in results:
            for item in batch_res:
                if isinstance(item, dict) and item.get("id"):
                    upgraded_by_id[item["id"]] = item

    print(f"Received {len(upgraded_by_id)}/{len(all_targets)} upgraded cards in {time.time() - t0:.1f}s.")

    new_ts, core_patched = patch_core_ts(ts_text, upgraded_by_id)
    CORE_TS_PATH.write_text(new_ts, encoding="utf-8")

    u200 = apply_json_upgrades(EXP_200_PATH, upgraded_by_id)
    u500 = apply_json_upgrades(EXP_500_PATH, upgraded_by_id)

    print(
        f"DONE! Patched core={core_patched}/{len(core_meta)}, "
        f"expanded200={u200}/{len(flagged_200)}, expanded500={u500}/{len(flagged_500)} "
        f"(total upgraded={core_patched + u200 + u500})."
    )


if __name__ == "__main__":
    asyncio.run(main())
