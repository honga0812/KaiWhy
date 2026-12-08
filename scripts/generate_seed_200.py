"""
Generate 180 curated, non-overlapping children's science "Why?" Q&A cards (ages 3-10)
across all 6 KaiWhy themes using Gemini 3.5 Flash-Lite, yielding 202 total base cards
when combined with the original 22 SEED_QUESTIONS.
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
OUT_PATH = ROOT / "src" / "data" / "expandedSeedQuestions.json"

EXISTING_TITLES = [
    "為什麼天空是藍色的？", "恐龍為什麼滅絕了？", "人為什麼要睡覺？",
    "彩虹為什麼有七種顏色？", "為什麼會打雷和閃電？", "月亮為什麼會變圓又變彎？",
    "為什麼不能吃太多糖？", "人為什麼會打嗝？", "為什麼海洋的水是鹹的？",
    "為什麼冬天會下雪？", "小狗為什麼喜歡搖尾巴？", "為什麼雲朵不會掉下來？",
    "人為什麼會死？", "為什麼晚霞是紅色的？", "為什麼飛機這麼重還能飛上天？",
    "為什麼星星會一閃一閃的？", "床底下會有怪獸嗎？", "貓咪為什麼會發出呼嚕呼嚕的聲音？",
    "為什麼我們會流眼淚？", "為什麼冰淇淋吃太快會頭痛？", "為什麼樹葉到了秋天會變黃變紅？",
    "為什麼打哈欠會傳染？",
]

# 180 hand-curated, high-frequency 3-10yo kids' "Why?" questions (30 per theme)
CURATED_QUESTIONS: dict[str, list[str]] = {
    "animals": [
        "為什麼長頸鹿的脖子那麼長？",
        "為什麼大象的鼻子那麼長？",
        "為什麼斑馬身上有黑白條紋？",
        "為什麼貓咪半夜眼睛會發亮？",
        "為什麼變色龍會變換顏色？",
        "為什麼企鵝不怕冰塊凍腳丫？",
        "為什麼魚在水裡不會溺水？",
        "為什麼蜜蜂會採花蜜釀蜂蜜？",
        "為什麼螞蟻走路總是要排隊？",
        "為什麼青蛙會呱呱叫？",
        "為什麼烏龜要背著重重的殼？",
        "為什麼袋鼠肚子前面有個袋子？",
        "為什麼蝴蝶小時候是毛毛蟲？",
        "為什麼螢火蟲的屁股會發光？",
        "為什麼蝙蝠喜歡倒吊著睡覺？",
        "為什麼貓頭鷹的頭可以轉來轉去？",
        "為什麼駱駝可以在沙漠很久不喝水？",
        "為什麼壁虎的尾巴斷了還會長出來？",
        "為什麼蝸牛爬過的地方會亮亮的？",
        "為什麼蜘蛛不會被自己的網黏住？",
        "為什麼企鵝有翅膀卻不會飛？",
        "為什麼海豚睡覺時只閉一隻眼睛？",
        "為什麼小狗熱的時候會伸出舌頭喘氣？",
        "為什麼孔雀要把尾巴展開來？",
        "為什麼蛇沒有腳卻能爬得那麼快？",
        "為什麼鯨魚頭頂會噴水柱？",
        "為什麼公雞早上天亮會喔喔叫？",
        "為什麼熊冬天要躲起來冬眠？",
        "為什麼螃蟹總是橫著走路？",
        "為什麼鸚鵡可以學人類說話？",
    ],
    "space": [
        "為什麼太陽每天早上從東邊升起？",
        "為什麼地球是圓的我們卻不會掉下去？",
        "為什麼宇宙太空看起來是黑色的？",
        "為什麼火星看起來紅紅的？",
        "為什麼土星外面有一圈漂亮的光環？",
        "為什麼太空人在太空裡會飄起來？",
        "為什麼會有流星從天上劃過去？",
        "為什麼白天看不到天上的星星？",
        "為什麼月亮上面看起來黑黑的像兔子？",
        "為什麼太陽那麼熱卻不會燒完？",
        "為什麼會有日蝕把太陽遮住？",
        "為什麼會有月蝕讓月亮變紅？",
        "為什麼地球會有春夏秋冬四個季節？",
        "為什麼火箭要噴出那麼多火才能飛上太空？",
        "為什麼太空人要穿厚厚的太空衣？",
        "為什麼太空裡聽不到任何聲音？",
        "為什麼北極星好像都不會動？",
        "為什麼會有黑洞把東西吸進去？",
        "為什麼彗星後面拖著長長的尾巴？",
        "為什麼木星是太陽系裡最大的行星？",
        "為什麼地球上會有白天和黑夜？",
        "為什麼太陽西下時看起來特別大？",
        "為什麼月球上沒有風也沒有雨？",
        "為什麼人造衛星不會從天上掉下來？",
        "為什麼我們感覺不到地球在高速旋轉？",
        "為什麼銀河看起來像一條發光的帶子？",
        "為什麼水星離太陽最近卻不是最熱的？",
        "為什麼太陽能照亮離我們這麼遠的地球？",
        "為什麼星星有不同的顏色？",
        "為什麼外太空這麼冷？",
    ],
    "body": [
        "為什麼人的血是紅色的？",
        "為什麼跑步完心臟會碰碰跳得很快？",
        "為什麼我們會有乳牙還會換恆牙？",
        "為什麼肚子餓的時候會咕嚕咕嚕叫？",
        "為什麼人會放屁而且有時候很臭？",
        "為什麼剪頭髮和剪指甲不會痛？",
        "為什麼切洋蔥的時候眼睛會流淚？",
        "為什麼受傷結痂會覺得癢癢的？",
        "為什麼我們睡覺時會做夢？",
        "為什麼流汗的時候皮膚會鹹鹹的？",
        "為什麼感冒發燒時身體會燙燙的？",
        "為什麼天氣冷的時候會發抖起雞皮疙瘩？",
        "為什麼鼻孔裡會有鼻涕和鼻屎？",
        "為什麼我們會打噴嚏？",
        "為什麼每個人的指紋都不一樣？",
        "為什麼坐車看書有時候會暈車？",
        "為什麼吃太飽或喝汽水容易打飽嗝？",
        "為什麼泡澡太久手指會皺皺的？",
        "為什麼人的眼睛有兩個卻只看到一個畫面？",
        "為什麼舌頭能嘗出酸甜苦辣？",
        "為什麼我們要每天刷牙？",
        "為什麼跌倒撞到會出現瘀青？",
        "為什麼我們會有肚臍眼？",
        "為什麼老爺爺老奶奶的頭髮會變白？",
        "為什麼坐太久腳會麻麻的？",
        "為什麼耳朵能幫我們保持平衡？",
        "為什麼人哭的時候鼻子也會跟著流鼻水？",
        "為什麼害羞的時候臉會紅紅的？",
        "為什麼我們需要喝這麼多水？",
        "為什麼笑的時候肚子會痛？",
    ],
    "nature": [
        "為什麼冰塊會浮在水面上？",
        "為什麼會刮風？",
        "為什麼火山會噴出滾燙的岩漿？",
        "為什麼會發生地震？",
        "為什麼夏天比冬天熱？",
        "為什麼清晨的葉子上會有露珠？",
        "為什麼會起大霧看不清楚前面？",
        "為什麼高山上比平地冷很多？",
        "為什麼海水會漲潮和退潮？",
        "為什麼植物需要曬太陽才能長大？",
        "為什麼花朵會有這麼多顏色和香味？",
        "為什麼仙人掌身上長滿了刺？",
        "為什麼向日葵喜歡跟著太陽轉？",
        "為什麼大樹的樹幹裡有一圈一圈的年輪？",
        "為什麼會下冰雹？",
        "為什麼海邊的沙子那麼細？",
        "為什麼石頭沉在水底木頭卻會浮起來？",
        "為什麼影子有時候長有時候短？",
        "為什麼會有龍捲風？",
        "為什麼海浪會一波一波打上岸？",
        "為什麼有些葉子掉在水上不會濕？",
        "為什麼雨後泥土會有一股特別的香味？",
        "為什麼含羞草一碰葉子就會合起來？",
        "為什麼森林裡空氣特別清新？",
        "為什麼河水最後都會流進大海裡？",
        "為什麼會有溫泉從地底冒出熱水？",
        "為什麼冬天呼氣會看到白色的煙？",
        "為什麼沙漠裡幾乎不下雨？",
        "為什麼種子埋在土裡澆水就會發芽？",
        "為什麼極地會有美麗的極光？",
    ],
    "life": [
        "為什麼輪船是鐵做的卻不會沉進海裡？",
        "為什麼熱氣球可以飛上天空？",
        "為什麼冰箱裡面可以一直冰冰的？",
        "為什麼肥皂洗完手泡泡能帶走髒東西？",
        "為什麼吹出來的肥皂泡泡總是圓圓的？",
        "為什麼磁鐵只會吸鐵不會吸木頭？",
        "為什麼冬天脫毛衣會劈啪起靜電？",
        "為什麼鏡子可以照出我們的樣子？",
        "為什麼吸管可以把飲料吸進嘴巴裡？",
        "為什麼汽水打開會有氣泡衝出來？",
        "為什麼微波爐幾十秒就能把飯變熱？",
        "為什麼手機不用接電線也能講電話？",
        "為什麼紅綠燈要用紅黃綠三種顏色？",
        "為什麼汽車輪胎都是黑色的？",
        "為什麼不倒翁推倒了還是會站起來？",
        "為什麼迴聲會在山谷裡重複出現？",
        "為什麼高鐵和火車要走在鐵軌上？",
        "為什麼爆米花受熱會砰一聲爆開？",
        "為什麼麵包烤起來會鬆鬆軟軟的？",
        "為什麼蘋果切開放一下會變咖啡色？",
        "為什麼鉛筆寫錯字橡皮擦能擦掉？",
        "為什麼冰水杯外面會冒出一顆顆水珠？",
        "為什麼腳踏車騎起來不會倒停下來卻會倒？",
        "為什麼電梯可以把我們輕鬆載上高樓？",
        "為什麼雨傘可以擋住雨水不滲進來？",
        "為什麼潛水艇可以沉到海底又浮上來？",
        "為什麼電池可以讓玩具動起來？",
        "為什麼鬧鐘會準時響起來？",
        "為什麼拉鍊一拉就能把衣服合起來？",
        "為什麼水燒開的時候會冒出好多大泡泡？",
    ],
    "wonder": [
        "為什麼音樂聽起來會讓人開心或想睡覺？",
        "為什麼時間只會往前走不會倒退？",
        "為什麼每個人喜歡吃的東西不一樣？",
        "為什麼我們會記得昨天的事卻忘記很久以前？",
        "為什麼生氣的時候會想大叫？",
        "為什麼看到別人笑我們也會跟著想笑？",
        "為什麼不同國家的人講不一樣的語言？",
        "為什麼會有星期一到星期天共七天？",
        "為什麼一年有十二個月？",
        "為什麼我們要遵守排隊和紅綠燈規則？",
        "為什麼好朋友吵架後道歉可以和好？",
        "為什麼黑黑的房間容易讓人覺得害怕？",
        "為什麼我們能用畫畫表達心裡的想法？",
        "為什麼讀故事書腦海裡會出現畫面？",
        "為什麼人會有不同的膚色和頭髮顏色？",
        "為什麼每個人長大後會變高變壯？",
        "為什麼練習很多次事情就會變簡單？",
        "為什麼分享玩具給別人會覺得快樂？",
        "為什麼古時候沒有手機人們怎麼聯絡？",
        "為什麼錢可以拿來買東西？",
        "為什麼我們需要去上學認識新朋友？",
        "為什麼世界上有這麼多不同的節日？",
        "為什麼機器人可以幫人類做事情？",
        "為什麼AI可以聽懂我們說的話並回答問題？",
        "為什麼書本上的字可以保存幾千年？",
        "為什麼我們會對未知的事物感到好奇？",
        "為什麼做錯事承認比藏起來更勇敢？",
        "為什麼睡前聽故事會覺得特別安心？",
        "為什麼不同樂器彈同一個音聽起來不一樣？",
        "為什麼幫助別人自己也會覺得暖暖的？",
    ],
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


def extract_json_array(text: str) -> list:
    cleaned = re.sub(r"<think>[\s\S]*?</think>", "", text).strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    start = cleaned.find("[")
    end = cleaned.rfind("]")
    if start == -1 or end == -1:
        raise ValueError(f"No JSON array found: {cleaned[:200]}")
    snippet = cleaned[start : end + 1]
    # Remove accidental trailing commas before } or ]
    snippet = re.sub(r",\s*([}\]])", r"\1", snippet)
    return json.loads(snippet)


async def generate_batch(
    client: httpx.AsyncClient,
    sem: asyncio.Semaphore,
    theme: str,
    batch_idx: int,
    questions: list[str],
) -> list[dict]:
    system_prompt = """你是 KaiWhy 兒童雙語自然科普總編。
請為這組 3-10 歲小朋友常見的「為什麼」問題，產生高品質、真實科學原理 + 具體生活對比類比的雙語知識卡。
要求：
1. 嚴禁空洞童話敷衍，必須講清楚真實原因，並用孩子生活中看過/摸過的物品做對比。
2. 每個問題都要包含 3-5歲、6-8歲、9+歲 的分齡版本：
   - 3-5歲：65-95字，親切溫柔＋一個具體生活對比。
   - 6-8歲：100-135字，清楚因果＋生活對比。
   - 9+歲：135-175字，扎實科學概念＋生活連結。
3. 同時提供繁體中文（台灣用語）與簡體中文，以及自然道地的英文解答與 2 個核心英文單字（含音標與中譯）。
4. 嚴格只輸出 JSON 陣列（array），陣列長度必須與輸入問題數量完全一致，格式如下：
[
  {
    "slug": "short-english-slug",
    "questionZhTW": "繁體中文問句",
    "questionZhCN": "简体中文问句",
    "questionEn": "Natural English question?",
    "aliases": ["口語問法1", "口語問法2"],
    "tier35": {"zhTW": "...", "zhCN": "...", "shortTW": "20-32字讚美快答", "shortCN": "...", "en": "2 short sentences"},
    "tier68": {"zhTW": "...", "zhCN": "...", "shortTW": "...", "shortCN": "...", "en": "2-3 sentences"},
    "tier9p": {"zhTW": "...", "zhCN": "...", "shortTW": "...", "shortCN": "...", "en": "2-3 sentences"},
    "keywordsEn": [
      {"word": "Word1", "phonetic": "/.../", "tw": "繁中", "cn": "简中"},
      {"word": "Word2", "phonetic": "/.../", "tw": "繁中", "cn": "简中"}
    ],
    "followUps": [
      {"tw": "延伸問題1？", "cn": "延伸问题1？"},
      {"tw": "延伸問題2？", "cn": "延伸问题2？"}
    ]
  }
]"""

    numbered = "\n".join(f"{i+1}. {q}" for i, q in enumerate(questions))
    user_prompt = f"主題：{theme}\n請為以下 {len(questions)} 個問題產生標準 JSON 陣列：\n{numbered}"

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
                "slug",
                "questionZhTW",
                "questionZhCN",
                "questionEn",
                "aliases",
                "tier35",
                "tier68",
                "tier9p",
                "keywordsEn",
                "followUps",
            ],
        },
    }

    body = {
        "systemInstruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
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
                data = resp.json()
                text = data["candidates"][0]["content"]["parts"][0]["text"]
                items = extract_json_array(text)
                if len(items) < len(questions) - 1:
                    raise RuntimeError(f"Expected {len(questions)} items, got {len(items)}")
                print(f"  [OK] {theme} batch {batch_idx+1}: {len(items)} cards")
                return items
            except Exception as exc:
                print(f"  [RETRY {attempt+1}] {theme} batch {batch_idx+1}: {exc}")
                await asyncio.sleep(2 * (attempt + 1))
        raise RuntimeError(f"Failed {theme} batch {batch_idx+1} after 3 retries")


def to_question_card(raw: dict, theme: str, global_idx: int) -> dict:
    slug = re.sub(r"[^a-z0-9-]+", "-", str(raw.get("slug", f"{theme}-{global_idx}")).lower()).strip("-")
    card_id = f"seed200-{theme}-{global_idx:03d}-{slug[:24]}"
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
        "cityCount": 12 + ((global_idx * 17) % 88),
        "cityName": city,
        "createdAt": 1733500000000 - global_idx * 3600000,
    }


async def main():
    if not API_KEY:
        raise SystemExit("GEMINI_API_KEY missing in server/.env")

    t0 = time.time()
    tasks = []
    sem = asyncio.Semaphore(10)
    batch_size = 5

    async with httpx.AsyncClient(timeout=90.0) as client:
        for theme, q_list in CURATED_QUESTIONS.items():
            for b_idx in range(0, len(q_list), batch_size):
                chunk = q_list[b_idx : b_idx + batch_size]
                tasks.append((theme, b_idx // batch_size, generate_batch(client, sem, theme, b_idx // batch_size, chunk)))

        results = await asyncio.gather(*(t[2] for t in tasks))

    cards = []
    global_idx = 1
    for (theme, _, _), items in zip(tasks, results):
        for raw in items:
            if not raw.get("questionZhTW"):
                continue
            cards.append(to_question_card(raw, theme, global_idx))
            global_idx += 1

    OUT_PATH.write_text(json.dumps(cards, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"DONE: Generated {len(cards)} new cards -> {OUT_PATH} in {time.time() - t0:.1f}s")


if __name__ == "__main__":
    asyncio.run(main())
