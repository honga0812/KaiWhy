import { AGE_TIER_LABELS } from '../data/i18n';
import type { LocalizedText, QuestionCard, ThemeId, UserProfile } from '../types/kaiwhy';
import { generateProceduralStorybookSvg } from './cardArtGenerator';

export interface AskResult {
  matched: boolean;
  isSafetyRedirect?: boolean;
  babyTalkClarification?: LocalizedText;
  card: QuestionCard;
  latencyMs: number;
  similarity: number;
}

const TRAD_TO_SIMP_MAP: Record<string, string> = {
  為: '为',
  麼: '么',
  藍: '蓝',
  龍: '龙',
  滅: '灭',
  絕: '绝',
  雲: '云',
  電: '电',
  閃: '闪',
  鳥: '鸟',
  貓: '猫',
  覺: '觉',
  鹹: '咸',
  飛: '飞',
  機: '机',
  圓: '圆',
  彎: '弯',
  紅: '红',
  種: '种',
  顏: '颜',
  變: '变',
  會: '会',
  裡: '里',
  頭: '头',
  發: '发',
  點: '点',
  樣: '样',
  這: '这',
  個: '个',
  嗎: '吗',
  呢: '呢',
  學: '学',
  歲: '岁',
  體: '体',
  齒: '齿',
  氣: '气',
  陽: '阳',
  熱: '热',
  風: '风',
  樹: '树',
  車: '车',
  魚: '鱼',
  龜: '龟',
  鵝: '鹅',
  獸: '兽',
  離: '离',
  開: '开',
  關: '关',
  動: '动',
  物: '物',
  國: '国',
  臺: '台',
  北: '北',
  問: '问',
  題: '题',
  時: '时',
  間: '间',
  還: '还',
  沒: '没',
  有: '有',
  無: '无',
  聲: '声',
  聽: '听',
  說: '说',
  話: '话',
  給: '给',
  讓: '让',
  畫: '画',
  圖: '图',
  書: '书',
  歡: '欢',
  樂: '乐',
  愛: '爱',
  搖: '摇',
  嚕: '噜',
  傳: '传',
  染: '染',
  塊: '块',
  凍: '冻',
  腳: '脚',
};

function foldChinese(input: string): string {
  let out = '';
  for (const ch of input.toLowerCase()) {
    out += TRAD_TO_SIMP_MAP[ch] ?? ch;
  }
  return out
    .replace(/[？?！!。，,、~～"'“”‘’（）()\s]+/g, '')
    .trim();
}

const BABY_TALK_RULES: {
  patterns: string[];
  normalized: string;
  clarification: LocalizedText;
}[] = [
  {
    patterns: ['棉花糖云哭', '棉花糖哭', '云哭哭', '云朵哭'],
    normalized: '为什么云朵不会掉下来',
    clarification: {
      'zh-TW': '老師聽懂囉！你是在問「為什麼天上的雲朵會飄在空中、又會變成雨掉下來」對不對？',
      'zh-CN': '老师听懂啦！你是在问“为什么天上的云朵会飘在空中、又会变成雨掉下来”对不对？',
    },
  },
  {
    patterns: ['天为啥蓝蓝', '天为什么蓝蓝', '天空蓝蓝'],
    normalized: '为什么天空是蓝色的',
    clarification: {
      'zh-TW': '好可愛的問法！你是在問「為什麼天空是藍色的」對不對？',
      'zh-CN': '好可爱的问法！你是在问“为什么天空是蓝色的”对不对？',
    },
  },
  {
    patterns: ['天上打鼓', '轰隆隆打鼓'],
    normalized: '为什么会打雷和闪电',
    clarification: {
      'zh-TW': '老師懂你喔！你是在問「為什麼天上會轟隆隆打雷和閃電」對不對？',
      'zh-CN': '老师懂你哦！你是在问“为什么天上会轰隆隆打雷和闪电”对不对？',
    },
  },
  {
    patterns: ['月亮变香蕉', '月亮变瘦'],
    normalized: '月亮为什么会变圆又变弯',
    clarification: {
      'zh-TW': '哇好有想像力！你是在問「月亮為什麼會變圓又變彎」對不對？',
      'zh-CN': '哇好有想象力！你是在问“月亮为什么会变圆又变弯”对不对？',
    },
  },
];

export function normalizeBabyTalk(raw: string): {
  normalized: string;
  clarification?: LocalizedText;
} {
  const folded = foldChinese(raw);
  for (const rule of BABY_TALK_RULES) {
    if (rule.patterns.some((p) => folded.includes(p))) {
      return { normalized: rule.normalized, clarification: rule.clarification };
    }
  }
  return { normalized: raw.trim() };
}

const UNSAFE_KEYWORDS = [
  '自杀',
  '杀人',
  '暴力',
  '血腥',
  '色情',
  '赌博',
  '毒品',
  '吃药剂量',
  '开药',
  '武器制造',
  '炸弹',
  '伤害自己',
];

export function checkSafetyGuardrail(rawQuery: string): {
  safe: boolean;
  gentleCard?: QuestionCard;
} {
  const folded = foldChinese(rawQuery);
  const hitUnsafe = UNSAFE_KEYWORDS.some((kw) => folded.includes(kw));
  if (!hitUnsafe) {
    return { safe: true };
  }

  const gentleCard: QuestionCard = {
    id: `safety-${Date.now()}`,
    theme: 'wonder',
    questionZh: {
      'zh-TW': '這個問題，我們一起請教爸爸媽媽吧！',
      'zh-CN': '这个问题，我们一起请教爸爸妈妈吧！',
    },
    questionEn: 'Let’s ask Mom and Dad together!',
    aliases: [],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': '謝謝你願意跟老師說出心裡的想法！這個問題比較特別，需要最愛你的爸爸媽媽抱著你一起聊。晚上我們一起問問爸爸媽媽，現在先去探索一個開心的自然小秘密吧！',
          'zh-CN': '谢谢你愿意跟老师说出心里的想法！这个问题比较特别，需要最爱你的爸爸妈妈抱着你一起聊。晚上我们一起问问爸爸妈妈，现在先去探索一个开心的自然小秘密吧！',
        },
        shortVerifyZh: {
          'zh-TW': '遇到特別的問題，找爸爸媽媽一起聊是最安全又溫暖的方式喔！',
          'zh-CN': '遇到特别的问题，找爸爸妈妈一起聊是最安全又温暖的方式哦！',
        },
        answerEn:
          'Thank you for sharing! This is a special grown-up question that is best talked about together with Mom or Dad. Let’s explore a fun nature wonder next!',
        keywordsEn: [
          { word: 'Family', phonetic: '/ˈfæm.əl.i/', meaningZh: { 'zh-TW': '家人', 'zh-CN': '家人' } },
          { word: 'Safe', phonetic: '/seɪf/', meaningZh: { 'zh-TW': '安全', 'zh-CN': '安全' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': '你的好奇心老師收到了！不過這個話題超出了小百科的安全範圍，最適合由爸爸媽媽或老師當面為你細心解答。記得隨時可以和信任的大人討論任何讓你疑惑的事喔！',
          'zh-CN': '你的好奇心老师收到了！不过这个话题超出了小百科的安全范围，最适合由爸爸妈妈或老师当面为你细心解答。记得随时可以和信任的大人讨论任何让你疑惑的事哦！',
        },
        shortVerifyZh: {
          'zh-TW': '這個話題需要由爸爸媽媽當面陪你解答，我們一起守護安全與好奇心！',
          'zh-CN': '这个话题需要由爸爸妈妈当面陪你解答，我们一起守护安全与好奇心！',
        },
        answerEn:
          'That topic is best explored with a trusted parent or teacher in person. KaiWhy keeps every discovery safe and kid-friendly!',
        keywordsEn: [
          { word: 'Trust', phonetic: '/trʌst/', meaningZh: { 'zh-TW': '信任', 'zh-CN': '信任' } },
          { word: 'Care', phonetic: '/keər/', meaningZh: { 'zh-TW': '關愛', 'zh-CN': '关爱' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '這個問題涉及安全或專業照護領域，KaiWhy 的兒童安全護欄建議你與家長、監護人或專業人士面對面討論，我們不會將此提問收入公共知識庫。',
          'zh-CN': '这个问题涉及安全或专业照护领域，KaiWhy 的儿童安全护栏建议你与家长、监护人或专业人士面对面讨论，我们不会将此提问收入公共知识库。',
        },
        shortVerifyZh: {
          'zh-TW': '此類問題建議與家長或專業人員討論，並受到隱私與安全保護。',
          'zh-CN': '此类问题建议与家长或专业人员讨论，并受到隐私与安全保护。',
        },
        answerEn:
          'This topic falls outside our children’s encyclopedia guardrails. Please discuss it directly with a parent or trusted adult. It is never stored in our public library.',
        keywordsEn: [
          { word: 'Guardrail', phonetic: '/ˈɡɑːrd.reɪl/', meaningZh: { 'zh-TW': '安全護欄', 'zh-CN': '安全护栏' } },
        ],
      },
    },
    followUpIds: ['sky-blue', 'rainbow-colors'],
    followUpPrompts: [
      { 'zh-TW': '為什麼天空是藍色的？', 'zh-CN': '为什么天空是蓝色的？' },
      { 'zh-TW': '彩虹為什麼有七種顏色？', 'zh-CN': '彩虹为什么有七种颜色？' },
    ],
    illustrationKey: 'why-people-die',
    cityCount: 0,
    cityName: { 'zh-TW': '安全守護', 'zh-CN': '安全守护' },
    createdAt: Date.now(),
  };

  return { safe: false, gentleCard };
}

function stripQuestionNoise(folded: string): string {
  return folded
    .replace(/^(为什么|为啥|怎么会|请问|老师|我想问|你知道|那)/g, '')
    .replace(/(吗|呢|呀|啊|哦|喔|的|了|呀)$/g, '');
}

function getBigrams(str: string): Set<string> {
  const set = new Set<string>();
  if (str.length < 2) {
    if (str.length === 1) set.add(str);
    return set;
  }
  for (let i = 0; i < str.length - 1; i += 1) {
    set.add(str.slice(i, i + 2));
  }
  return set;
}

function computeSimilarity(aRaw: string, bRaw: string): number {
  const a = stripQuestionNoise(foldChinese(aRaw));
  const b = stripQuestionNoise(foldChinese(bRaw));
  if (!a || !b) return 0;
  if (a === b) return 1;

  // Only treat substring as a strong match when both strings are nearly the same length
  // (prevents short aliases like "彩虹" from hijacking "為什麼彩虹糖這麼甜")
  if (a.includes(b) || b.includes(a)) {
    const ratio = Math.min(a.length, b.length) / Math.max(a.length, b.length);
    if (ratio >= 0.72) {
      return 0.75 + 0.25 * ratio;
    }
  }

  const bigramsA = getBigrams(a);
  const bigramsB = getBigrams(b);
  let intersection = 0;
  for (const bg of bigramsA) {
    if (bigramsB.has(bg)) intersection += 1;
  }
  const union = bigramsA.size + bigramsB.size - intersection;
  return union > 0 ? intersection / union : 0;
}

function inferTheme(foldedQuery: string): ThemeId {
  const rules: { theme: ThemeId; words: string[] }[] = [
    { theme: 'animals', words: ['企鹅', '恐龙', '狗', '猫', '鸟', '鱼', '蝴蝶', '大象', '狮子', '蚂蚁', '动物', '虫', '熊', '兔', '鲸'] },
    { theme: 'space', words: ['宇宙', '太空', '月亮', '太阳', '星星', '火星', '地球', '火箭', '黑洞', '银河', '外星'] },
    { theme: 'body', words: ['睡觉', '打嗝', '糖', '牙', '肚子', '眼睛', '心跳', '流泪', '梦', '发烧', '身体', '头发', '指甲'] },
    { theme: 'nature', words: ['天', '雨', '云', '雪', '海', '彩虹', '雷', '电', '风', '火山', '地震', '花', '树', '叶', '冰'] },
    { theme: 'life', words: ['飞机', '汽车', '电', '冰激凌', '冰淇淋', '冰箱', '手机', '电梯', '船', '火车', '晚霞', '肥皂', '泡泡'] },
  ];

  for (const rule of rules) {
    if (rule.words.some((w) => foldedQuery.includes(w))) {
      return rule.theme;
    }
  }
  return 'wonder';
}

function buildNovelCard(rawQuery: string, profile: UserProfile): QuestionCard {
  const cleanQuery = rawQuery.trim().replace(/[？?]*$/, '') + '？';
  const folded = foldChinese(cleanQuery);
  const theme = inferTheme(folded);
  const ageNumber = AGE_TIER_LABELS[profile.ageTier]?.displayAge ?? 5;
  const city = profile.city || '台北市';
  const childName = profile.childName || '小凱';

  // Special extra-delightful response for our quick-ask novel demo chip ("为什么企鹅不怕冰块冻脚丫？")
  const isPenguinFoot = folded.includes('企鹅') && (folded.includes('脚') || folded.includes('冷') || folded.includes('冰'));

  const discovererLabel: LocalizedText = {
    'zh-TW': `由 ${ageNumber} 歲的${childName} · ${city} 首次發現`,
    'zh-CN': `由 ${ageNumber} 岁的${childName} · ${city} 首次发现`,
  };

  if (isPenguinFoot) {
    return {
      id: `novel-${Date.now()}`,
      theme: 'animals',
      questionZh: { 'zh-TW': '為什麼企鵝不怕冰塊凍腳丫？', 'zh-CN': '为什么企鹅不怕冰块冻脚丫？' },
      questionEn: 'Why don’t penguins’ feet freeze on ice?',
      aliases: [cleanQuery],
      tiers: {
        '3-5': {
          answerZh: {
            'zh-TW': '哇，你發現了超級酷的南極小秘密！企鵝的腳丫裡藏著神奇的「省電小暖爐」，流下去的暖血會先幫冷血加熱，讓腳丫剛好保持在不會結冰的涼涼溫度，所以踩在冰塊上也不怕凍傷喔！',
            'zh-CN': '哇，你发现了超级酷的南极小秘密！企鹅的脚丫里藏着神奇的“省电小暖炉”，流下去的暖血会先帮冷血加热，让脚丫刚好保持在不会结冰的凉凉温度，所以踩在冰块上也不怕冻伤哦！',
          },
          shortVerifyZh: {
            'zh-TW': '太厲害了！企鵝腳丫有神奇的保暖血管，能剛好維持在不結冰的溫度！',
            'zh-CN': '太厉害了！企鹅脚丫有神奇的保暖血管，能刚好维持在不结冰的温度！',
          },
          answerEn:
            'What a cool discovery! Penguins have special blood vessels in their legs that warm up cold blood from their feet, keeping them just above freezing on the ice!',
          keywordsEn: [
            { word: 'Penguin', phonetic: '/ˈpeŋ.ɡwɪn/', meaningZh: { 'zh-TW': '企鵝', 'zh-CN': '企鹅' } },
            { word: 'Antarctica', phonetic: '/ænˈtɑːrk.tɪ.kə/', meaningZh: { 'zh-TW': '南極洲', 'zh-CN': '南极洲' } },
          ],
        },
        '6-8': {
          answerZh: {
            'zh-TW': '企鵝腿部有精密的「逆流熱交換系統」！往下流的溫暖動脈血會把熱量傳給往上流的冰冷靜脈血，既減少身體熱量流失，又讓腳掌溫度剛好維持在攝氏 1–2 度不結冰。加上企鵝會把腳跟翹起、用尾巴撐著站立，就能輕鬆在南極冰原散步！',
            'zh-CN': '企鹅腿部有精密的“逆流热交换系统”！往下流的温暖动脉血会把热量传给往上流的冰冷静脉血，既减少身体热量流失，又让脚掌温度刚好维持在摄氏 1–2 度不结冰。加上企鹅会把脚跟翘起、用尾巴撑着站立，就能轻松在南极冰原散步！',
          },
          shortVerifyZh: {
            'zh-TW': '答對了！企鵝靠腿部的「逆流熱交換」減少熱量流失，讓腳掌剛好不結冰！',
            'zh-CN': '答对了！企鹅靠腿部的“逆流热交换”减少热量流失，让脚掌刚好不结冰！',
          },
          answerEn:
            'Penguins use countercurrent heat exchange in their legs: warm arteries heat up cold returning veins, keeping feet just above 0°C without wasting body warmth.',
          keywordsEn: [
            { word: 'Heat exchange', phonetic: '/hiːt ɪksˈtʃeɪndʒ/', meaningZh: { 'zh-TW': '熱交換', 'zh-CN': '热交换' } },
            { word: 'Adaptation', phonetic: '/ˌæd.æpˈteɪ.ʃən/', meaningZh: { 'zh-TW': '生物適應', 'zh-CN': '生物适应' } },
          ],
        },
        '9+': {
          answerZh: {
            'zh-TW': '企鵝演化出高效「逆流熱交換（Countercurrent Heat Exchange）」血管網，動脈與靜脈緊密交錯，使流向腳部的血液降溫以減少對冰面的熱散失，同時回心血液被預熱。配合細微血管流量調節與肌腱驅動（腳掌肌肉少、不易凍傷），使其在 -40°C 環境依然行動自如。',
            'zh-CN': '企鹅演化出高效“逆流热交换（Countercurrent Heat Exchange）”血管网，动脉与静脉紧密交错，使流向脚部的血液降温以减少对冰面的热散失，同时回心血液被预热。配合细微血管流量调节与肌腱驱动，使其在 -40°C 环境依然行动自如。',
          },
          shortVerifyZh: {
            'zh-TW': '超專業！逆流熱交換血管網與細微血流調節，讓企鵝在極寒冰面既保暖又不凍傷。',
            'zh-CN': '超专业！逆流热交换血管网与细微血流调节，让企鹅在极寒冰面既保暖又不冻伤。',
          },
          answerEn:
            'Penguins rely on countercurrent heat exchange between intertwined arteries and veins, minimizing heat loss to ice while finely regulating blood flow so feet stay just above freezing.',
          keywordsEn: [
            { word: 'Countercurrent', phonetic: '/ˈkaʊn.tərˌkʌr.ənt/', meaningZh: { 'zh-TW': '逆流交換', 'zh-CN': '逆流交换' } },
            { word: 'Insulation', phonetic: '/ˌɪn.sjʊˈleɪ.ʃən/', meaningZh: { 'zh-TW': '隔熱保暖', 'zh-CN': '隔热保暖' } },
          ],
        },
      },
      followUpIds: ['winter-snow', 'birds-fly'],
      followUpPrompts: [
        { 'zh-TW': '為什麼冬天會下雪？', 'zh-CN': '为什么冬天会下雪？' },
        { 'zh-TW': '小鳥為什麼能在天空飛？', 'zh-CN': '小鸟为什么能在天空飞？' },
      ],
      illustrationKey: `novel-penguin-${Date.now()}`,
      cityCount: 1,
      cityName: { 'zh-TW': city, 'zh-CN': city },
      isFirstDiscoverer: true,
      discovererLabel,
      createdAt: Date.now(),
    };
  }

  return {
    id: `novel-${Date.now()}`,
    theme,
    questionZh: { 'zh-TW': cleanQuery, 'zh-CN': cleanQuery },
    questionEn: `Wonder Discovery: ${cleanQuery}`,
    aliases: [cleanQuery],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': `哇！你問了一個雲端圖鑑裡還沒有的全新問題：「${cleanQuery}」！大自然和生活裡每一個神奇現象背後，都有能量、空氣或小生命在悄悄合作。你是第一位發現這個問題的小小科學家，快把這張閃亮的發現卡收藏起來吧！`,
          'zh-CN': `哇！你问了一个云端图鉴里还没有的全新问题：“${cleanQuery}”！大自然和生活里每一个神奇现象背后，都有能量、空气或小生命在悄悄合作。你是第一位发现这个问题的小小科学家，快把这张闪亮的发现卡收藏起来吧！`,
        },
        shortVerifyZh: {
          'zh-TW': '太酷了！這是你親手發現的全新好奇心卡片，小小科學家加油！',
          'zh-CN': '太酷了！这是你亲手发现的全新好奇心卡片，小小科学家加油！',
        },
        answerEn:
          'Wow, you asked a brand-new question nobody in our cloud library had asked before! Every everyday wonder has hidden science working behind the scenes—great job, First Discoverer!',
        keywordsEn: [
          { word: 'Discover', phonetic: '/dɪˈskʌv.ər/', meaningZh: { 'zh-TW': '發現', 'zh-CN': '发现' } },
          { word: 'Curiosity', phonetic: '/ˌkjʊə.riˈɒs.ə.ti/', meaningZh: { 'zh-TW': '好奇心', 'zh-CN': '好奇心' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': `恭喜你解鎖了全新詞條「${cleanQuery}」！科學家在研究這類問題時，會先仔細觀察現象、提出假設，再從物理力量、生物演化或日常原理中找出因果關係。你已經具備小小探索家的眼光，我們已經把這張專屬發現卡收錄進雲端圖鑑囉！`,
          'zh-CN': `恭喜你解锁了全新词条“${cleanQuery}”！科学家在研究这类问题时，会先仔细观察现象、提出假设，再从物理力量、生物演化或日常原理中找出因果关系。你已经具备小小探索家的眼光，我们已经把这张专属发现卡收录进云端图鉴啦！`,
        },
        shortVerifyZh: {
          'zh-TW': '好棒的提問！觀察現象、尋找因果，正是成為科學家的第一步！',
          'zh-CN': '好棒的提问！观察现象、寻找因果，正是成为科学家的第一步！',
        },
        answerEn:
          'You unlocked a brand-new curiosity card! Scientists answer questions like this by observing carefully, forming a hypothesis, and testing how nature’s rules work together.',
        keywordsEn: [
          { word: 'Observe', phonetic: '/əbˈzɜːrv/', meaningZh: { 'zh-TW': '觀察', 'zh-CN': '观察' } },
          { word: 'Science', phonetic: '/ˈsaɪ.əns/', meaningZh: { 'zh-TW': '科學', 'zh-CN': '科学' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': `你提出了一個原創探索問題「${cleanQuery}」！面對未知現象時，科學方法強調「觀察 → 假說 → 實驗驗證 → 歸納原理」。你的這個提問已被標記為「首位發現家」詞條並納入知識庫，未來其他小朋友問到相似問題時，也能共享你的發現！`,
          'zh-CN': `你提出了一个原创探索问题“${cleanQuery}”！面对未知现象时，科学方法强调“观察 → 假说 → 实验验证 → 归纳原理”。你的这个提问已被标记为“首位发现家”词条并纳入知识库，未来其他小朋友问到相似问题时，也能共享你的发现！`,
        },
        shortVerifyZh: {
          'zh-TW': '超讚的原創問題！透過觀察、假說與驗證，我們一步步揭開世界的奧秘。',
          'zh-CN': '超赞的原创问题！通过观察、假说与验证，我们一步步揭开世界的奥秘。',
        },
        answerEn:
          'This is an original discovery entry! Using the scientific method—observation, hypothesis, and testing—turns everyday curiosity into lasting knowledge shared across the community.',
        keywordsEn: [
          { word: 'Hypothesis', phonetic: '/haɪˈpɒθ.ə.sɪs/', meaningZh: { 'zh-TW': '假說', 'zh-CN': '假说' } },
          { word: 'Experiment', phonetic: '/ɪkˈsper.ɪ.mənt/', meaningZh: { 'zh-TW': '實驗', 'zh-CN': '实验' } },
        ],
      },
    },
    followUpIds: ['sky-blue', 'dinosaurs-extinct', 'moon-shapes'],
    followUpPrompts: [
      { 'zh-TW': '為什麼天空是藍色的？', 'zh-CN': '为什么天空是蓝色的？' },
      { 'zh-TW': '恐龍為什麼會滅絕？', 'zh-CN': '恐龙为什么会灭绝？' },
    ],
    illustrationKey: `novel-${theme}-${Date.now()}`,
    cityCount: 1,
    cityName: { 'zh-TW': city, 'zh-CN': city },
    isFirstDiscoverer: true,
    discovererLabel,
    createdAt: Date.now(),
  };
}

const MATCH_THRESHOLD = 0.78;

export function matchOrCreateQuestion(
  rawQuery: string,
  library: QuestionCard[],
  profile: UserProfile,
): AskResult {
  const safety = checkSafetyGuardrail(rawQuery);
  if (!safety.safe && safety.gentleCard) {
    return {
      matched: false,
      isSafetyRedirect: true,
      card: safety.gentleCard,
      latencyMs: 260,
      similarity: 0,
    };
  }

  const { normalized, clarification } = normalizeBabyTalk(rawQuery);
  let bestCard: QuestionCard | null = null;
  let bestScore = 0;

  for (const card of library) {
    const candidates = [
      card.questionZh['zh-TW'],
      card.questionZh['zh-CN'],
      card.questionEn,
      ...card.aliases,
    ];
    for (const candidate of candidates) {
      const score = Math.max(
        computeSimilarity(normalized, candidate),
        computeSimilarity(rawQuery, candidate),
      );
      if (score > bestScore) {
        bestScore = score;
        bestCard = card;
      }
    }
  }

  if (bestCard && bestScore >= MATCH_THRESHOLD) {
    return {
      matched: true,
      babyTalkClarification: clarification,
      card: bestCard,
      latencyMs: 300,
      similarity: Number(bestScore.toFixed(2)),
    };
  }

  const novelCard = buildNovelCard(rawQuery, profile);
  return {
    matched: false,
    babyTalkClarification: clarification,
    card: novelCard,
    latencyMs: 450,
    similarity: Number(bestScore.toFixed(2)),
  };
}

export function generateIllustrationAsync(card: QuestionCard, delayMs = 2400): Promise<string> {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      const svg = generateProceduralStorybookSvg(card.questionZh['zh-TW'], card.theme);
      resolve(svg);
    }, delayMs);
  });
}
