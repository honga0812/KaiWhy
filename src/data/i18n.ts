import type { AgeTier, Locale, LocalizedText, ThemeId } from '../types/kaiwhy';

export interface ThemeMeta {
  id: ThemeId;
  emoji: string;
  label: LocalizedText;
  shortLabel: LocalizedText;
  color: string;
  bgColor: string;
  borderColor: string;
  accentGradient: string;
  weekendTopic: LocalizedText;
  weekendExperiment: LocalizedText;
}

export const THEMES: ThemeMeta[] = [
  {
    id: 'animals',
    emoji: '🦕',
    label: { 'zh-TW': '動物與恐龍', 'zh-CN': '动物与恐龙' },
    shortLabel: { 'zh-TW': '動物', 'zh-CN': '动物' },
    color: '#2D9D6F',
    bgColor: '#E9FBF2',
    borderColor: '#A7E8CB',
    accentGradient: 'linear-gradient(135deg, #52D19A 0%, #2D9D6F 100%)',
    weekendTopic: {
      'zh-TW': '如果家裡可以養一隻迷你恐龍，你想幫牠準備什麼食物和小床呢？',
      'zh-CN': '如果家里可以养一只迷你恐龙，你想帮它准备什么食物和小床呢？',
    },
    weekendExperiment: {
      'zh-TW': '【5 分鐘動物腳印偵探】用黏土或麵糰壓出家裡玩具小動物的腳印，猜猜誰的腳掌最適合跑步、誰最適合游泳！',
      'zh-CN': '【5 分钟动物脚印侦探】用黏土或面团压出家里玩具小动物的脚印，猜猜谁的脚掌最适合跑步、谁最适合游泳！',
    },
  },
  {
    id: 'space',
    emoji: '🚀',
    label: { 'zh-TW': '宇宙與太空', 'zh-CN': '宇宙与太空' },
    shortLabel: { 'zh-TW': '太空', 'zh-CN': '太空' },
    color: '#5B6BE1',
    bgColor: '#EEF0FF',
    borderColor: '#C5CCFF',
    accentGradient: 'linear-gradient(135deg, #7C8BFF 0%, #5B6BE1 100%)',
    weekendTopic: {
      'zh-TW': '如果我們搭太空船去月球野餐，你覺得在月球上跳起來會有多高？',
      'zh-CN': '如果我们搭太空船去月球野餐，你觉得在月球上跳起来会有多高？',
    },
    weekendExperiment: {
      'zh-TW': '【5 分鐘手電筒月相秀】關掉房間燈，用手電筒當太陽、橘子當月亮，慢慢轉圈看看月亮怎麼變圓又變彎！',
      'zh-CN': '【5 分钟手电筒月相秀】关掉房间灯，用手电筒当太阳、橘子当月亮，慢慢转圈看看月亮怎么变圆又变弯！',
    },
  },
  {
    id: 'body',
    emoji: '🫀',
    label: { 'zh-TW': '身體小秘密', 'zh-CN': '身体小秘密' },
    shortLabel: { 'zh-TW': '身體', 'zh-CN': '身体' },
    color: '#E55B6E',
    bgColor: '#FFF0F2',
    borderColor: '#FFC2CA',
    accentGradient: 'linear-gradient(135deg, #FF7E8F 0%, #E55B6E 100%)',
    weekendTopic: {
      'zh-TW': '晚上睡覺時，身體裡的哪一個小器官其實還在偷偷加班保護我們呢？',
      'zh-CN': '晚上睡觉时，身体里的哪一个小器官其实还在偷偷加班保护我们呢？',
    },
    weekendExperiment: {
      'zh-TW': '【5 分鐘心跳小聽診】先安靜摸摸胸口數 10 秒心跳，再原地開合跳 20 下重新數一次，感受小馬達加速！',
      'zh-CN': '【5 分钟心跳小听诊】先安静摸摸胸口数 10 秒心跳，再原地开合跳 20 下重新数一次，感受小马达加速！',
    },
  },
  {
    id: 'nature',
    emoji: '🌈',
    label: { 'zh-TW': '自然與天氣', 'zh-CN': '自然与天气' },
    shortLabel: { 'zh-TW': '自然', 'zh-CN': '自然' },
    color: '#2B8FD6',
    bgColor: '#EBF6FF',
    borderColor: '#B5DEFF',
    accentGradient: 'linear-gradient(135deg, #56B4F9 0%, #2B8FD6 100%)',
    weekendTopic: {
      'zh-TW': '雲朵看起來白白軟軟像棉花糖，如果它們真的下雨了，雨滴是去哪裡旅行再回來的？',
      'zh-CN': '云朵看起来白白软软像棉花糖，如果它们真的下雨了，雨滴是去哪里旅行再回来的？',
    },
    weekendExperiment: {
      'zh-TW': '【5 分鐘杯子裡造彩虹】把小鏡子斜放進裝滿水的透明杯子，對著陽光或手電筒，在白紙上變出一道小彩虹！',
      'zh-CN': '【5 分钟杯子里造彩虹】把小镜子斜放进装满水的透明杯子，对着阳光或手电筒，在白纸上变出一道小彩虹！',
    },
  },
  {
    id: 'life',
    emoji: '✈️',
    label: { 'zh-TW': '生活大發現', 'zh-CN': '生活大发现' },
    shortLabel: { 'zh-TW': '生活', 'zh-CN': '生活' },
    color: '#E08B1F',
    bgColor: '#FFF7E8',
    borderColor: '#FFD99E',
    accentGradient: 'linear-gradient(135deg, #FFB347 0%, #E08B1F 100%)',
    weekendTopic: {
      'zh-TW': '家裡有哪些東西每天都在幫我們省力氣？如果沒有電，我們會怎麼煮飯和照明呢？',
      'zh-CN': '家里有哪些东西每天都在帮我们省力气？如果没有电，我们会怎么煮饭和照明呢？',
    },
    weekendExperiment: {
      'zh-TW': '【5 分鐘紙飛機氣流賽】折兩架不同翅膀寬度的紙飛機，比比看哪一架飛得最久，觀察空氣怎麼托起翅膀！',
      'zh-CN': '【5 分钟纸飞机气流赛】折两架不同翅膀宽度的纸飞机，比比看哪一架飞得最久，观察空气怎么托起翅膀！',
    },
  },
  {
    id: 'wonder',
    emoji: '✨',
    label: { 'zh-TW': '奇思妙想', 'zh-CN': '奇思妙想' },
    shortLabel: { 'zh-TW': '奇想', 'zh-CN': '奇想' },
    color: '#9B5DE5',
    bgColor: '#F6EEFF',
    borderColor: '#DEC2FF',
    accentGradient: 'linear-gradient(135deg, #B682F8 0%, #9B5DE5 100%)',
    weekendTopic: {
      'zh-TW': '今天有沒有一個讓你覺得「哇，好神奇喔」的瞬間？跟爸爸媽媽分享你的奇思妙想吧！',
      'zh-CN': '今天有没有一个让你觉得“哇，好神奇哦”的瞬间？跟爸爸妈妈分享你的奇思妙想吧！',
    },
    weekendExperiment: {
      'zh-TW': '【5 分鐘影子劇場】晚上拿手電筒照牆壁，用雙手變出小狗、蝴蝶和大恐龍，發現原本黑黑的影子其實超好玩！',
      'zh-CN': '【5 分钟影子剧场】晚上拿手电筒照墙壁，用双手变出小狗、蝴蝶和大恐龙，发现原本黑黑的影子其实超好玩！',
    },
  },
];

export const THEME_MAP: Record<ThemeId, ThemeMeta> = THEMES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ThemeId, ThemeMeta>,
);

export const AGE_TIER_LABELS: Record<
  AgeTier,
  { label: LocalizedText; subtitle: LocalizedText; emoji: string; displayAge: number }
> = {
  '3-5': {
    label: { 'zh-TW': '3–5 歲 · 萌芽期', 'zh-CN': '3–5 岁 · 萌芽期' },
    subtitle: { 'zh-TW': '溫柔擬人比喻 + 1 個英文詞', 'zh-CN': '温柔拟人比喻 + 1 个英文词' },
    emoji: '🌱',
    displayAge: 5,
  },
  '6-8': {
    label: { 'zh-TW': '6–8 歲 · 探索期', 'zh-CN': '6–8 岁 · 探索期' },
    subtitle: { 'zh-TW': '因果小科普 + 雙語短句', 'zh-CN': '因果小科普 + 双语短句' },
    emoji: '🔭',
    displayAge: 7,
  },
  '9+': {
    label: { 'zh-TW': '9 歲+ · 求知期', 'zh-CN': '9 岁+ · 求知期' },
    subtitle: { 'zh-TW': '科學原理 + 學科術語', 'zh-CN': '科学原理 + 学科术语' },
    emoji: '🎓',
    displayAge: 10,
  },
};

export const CITY_OPTIONS: { value: string; label: LocalizedText }[] = [
  { value: '台北市', label: { 'zh-TW': '台北市', 'zh-CN': '台北市' } },
  { value: '新北市', label: { 'zh-TW': '新北市', 'zh-CN': '新北市' } },
  { value: '台中市', label: { 'zh-TW': '台中市', 'zh-CN': '台中市' } },
  { value: '高雄市', label: { 'zh-TW': '高雄市', 'zh-CN': '高雄市' } },
  { value: '上海市', label: { 'zh-TW': '上海市', 'zh-CN': '上海市' } },
  { value: '北京市', label: { 'zh-TW': '北京市', 'zh-CN': '北京市' } },
  { value: '深圳市', label: { 'zh-TW': '深圳市', 'zh-CN': '深圳市' } },
  { value: '杭州市', label: { 'zh-TW': '杭州市', 'zh-CN': '杭州市' } },
  { value: '新加坡', label: { 'zh-TW': '新加坡', 'zh-CN': '新加坡' } },
  { value: '舊金山', label: { 'zh-TW': '舊金山', 'zh-CN': '旧金山' } },
];

export interface UiCopy {
  appName: string;
  tagline: string;
  navHome: string;
  navMuseum: string;
  bedtimeRadio: string;
  parentZone: string;
  starsLabel: string;
  dailyQuizBadge: string;
  dailyQuizTitle: string;
  btnKnowIt: string;
  btnTellMe: string;
  btnNextQuestion: string;
  knowItCelebrate: string;
  knowItStarEarned: string;
  nearbyTitle: string;
  nearbySubtitle: string;
  nearbyPrivacyNote: string;
  askButtonIdle: string;
  askButtonListening: string;
  askInputPlaceholder: string;
  askSendBtn: string;
  askToggleKeyboard: string;
  askToggleMic: string;
  askQuotaRemaining: string;
  askQuotaUnlimited: string;
  askQuotaReachedTitle: string;
  askQuotaReachedBody: string;
  quickAskChips: string[];
  answerCacheHitBadge: string;
  answerFirstDiscovererBadge: string;
  answerDrawingShimmer: string;
  answerDrawingSub: string;
  answerTeacherZh: string;
  answerTeacherEn: string;
  answerReplayVoice: string;
  answerStopVoice: string;
  answerKeywordsTitle: string;
  answerFollowUpTitle: string;
  answerCollectedBadge: string;
  answerMasteredBtn: string;
  answerUnmasteredBtn: string;
  museumTitle: string;
  museumSubtitle: string;
  museumAllThemes: string;
  museumCollectedCount: string;
  museumMasteredCount: string;
  museumEmptyTitle: string;
  museumEmptySub: string;
  museumFreeLimitNotice: string;
  museumUnlockProBtn: string;
  radioTitle: string;
  radioSubtitle: string;
  radioSleepTimer: string;
  radioEyeCareMode: string;
  radioEyeCareHint: string;
  radioNowPlaying: string;
  radioUpNext: string;
  radioMinutes: string;
  parentGateTitle: string;
  parentGateSubtitle: string;
  parentGateWrong: string;
  parentReportTitle: string;
  parentReportSubtitle: string;
  parentInterestRadar: string;
  parentVocabList: string;
  parentWeekendTitle: string;
  parentPosterBtn: string;
  parentPosterTitle: string;
  parentKaiEcosystem: string;
  proBadge: string;
  freeBadge: string;
  close: string;
}

export const UI_COPY: Record<Locale, UiCopy> = {
  'zh-TW': {
    appName: 'KaiWhy',
    tagline: '孩子的好奇心活百科',
    navHome: '探索首頁',
    navMuseum: '好奇心圖鑑',
    bedtimeRadio: '晚安電台',
    parentZone: '家長專區',
    starsLabel: '好奇星',
    dailyQuizBadge: '今日你知道嗎？',
    dailyQuizTitle: '來考考聰明的小腦袋！',
    btnKnowIt: '我知道！',
    btnTellMe: '不知道，告訴我！',
    btnNextQuestion: '換一題',
    knowItCelebrate: '太棒了！小百科達人！',
    knowItStarEarned: '+1 顆好奇心星星',
    nearbyTitle: '同城好奇心雷達',
    nearbySubtitle: '看看同齡小朋友今天也在問什麼',
    nearbyPrivacyNote: '匿名區域統計 · 不收集定位與個資',
    askButtonIdle: '我也有個為什麼！',
    askButtonListening: '老師正在認真聽你說...',
    askInputPlaceholder: '輸入你想問的「為什麼」...',
    askSendBtn: '問老師',
    askToggleKeyboard: '打字問',
    askToggleMic: '語音問',
    askQuotaRemaining: '今日免費提問剩餘',
    askQuotaUnlimited: 'Pro 暢問模式',
    askQuotaReachedTitle: '今天的小腦袋裝滿星星啦！',
    askQuotaReachedBody: '免費版每日可自由提問 5 次。切換至 KaiWhy Pro 即可暢問無限並永久珍藏所有圖鑑！',
    quickAskChips: [
      '天為啥藍藍的？',
      '棉花糖雲為什麼會哭哭？',
      '為什麼企鵝不怕冰塊凍腳丫？',
    ],
    answerCacheHitBadge: '⚡ 雲端知識庫秒出',
    answerFirstDiscovererBadge: '🏆 首位發現家',
    answerDrawingShimmer: '魔法畫筆繪製中...',
    answerDrawingSub: 'AI 繪本畫師正在為你畫專屬圖卡',
    answerTeacherZh: '中文老師講解',
    answerTeacherEn: 'Pure English Teacher',
    answerReplayVoice: '再聽一次',
    answerStopVoice: '暫停講解',
    answerKeywordsTitle: '今日英文小單字（點一下聽發音）',
    answerFollowUpTitle: '你會想知道這個原因嗎？',
    answerCollectedBadge: '已收入圖鑑',
    answerMasteredBtn: '已掌握 ⭐',
    answerUnmasteredBtn: '標記已掌握',
    museumTitle: '我的好奇心圖鑑',
    museumSubtitle: '每一個為什麼，都是一顆閃亮的探索星星',
    museumAllThemes: '全部主題',
    museumCollectedCount: '已收集',
    museumMasteredCount: '已掌握',
    museumEmptyTitle: '這個主題還沒有收集到卡片喔！',
    museumEmptySub: '回首頁點一下麥克風，問出你的第一個為什麼吧！',
    museumFreeLimitNotice: '免費版可回顧最近 30 張圖鑑，升級 Pro 解鎖永久無限收藏與艾賓浩斯複習！',
    museumUnlockProBtn: '了解 KaiWhy Pro',
    radioTitle: '睡前十萬個為什麼 · 晚安電台',
    radioSubtitle: '放慢語速、不用看螢幕，陪寶貝安心入睡',
    radioSleepTimer: '定時關閉',
    radioEyeCareMode: '護眼息屏模式',
    radioEyeCareHint: '輕點螢幕任意處即可喚醒畫面',
    radioNowPlaying: '正在溫柔播講',
    radioUpNext: '接下來會講',
    radioMinutes: '分鐘',
    parentGateTitle: '家長專區驗證',
    parentGateSubtitle: '請回答簡單算術題以保護兒童使用安全',
    parentGateWrong: '答案不太對喔，再試一次吧',
    parentReportTitle: '每週好奇心成長週報',
    parentReportSubtitle: '看見孩子這週最著迷的探索領域與雙語收穫',
    parentInterestRadar: '六大主題興趣分佈',
    parentVocabList: '本週接觸的英文關鍵詞',
    parentWeekendTitle: '週末餐桌延伸話題 & 5 分鐘家庭小實驗',
    parentPosterBtn: '生成金句分享海報',
    parentPosterTitle: '今天我家寶貝的奇思妙想',
    parentKaiEcosystem: 'Kai 全系列生態聯動',
    proBadge: 'KaiWhy Pro',
    freeBadge: '免費版',
    close: '關閉',
  },
  'zh-CN': {
    appName: 'KaiWhy',
    tagline: '孩子的好奇心活百科',
    navHome: '探索首页',
    navMuseum: '好奇心图鉴',
    bedtimeRadio: '晚安电台',
    parentZone: '家长专区',
    starsLabel: '好奇星',
    dailyQuizBadge: '今日你知道吗？',
    dailyQuizTitle: '来考考聪明的小脑袋！',
    btnKnowIt: '我知道！',
    btnTellMe: '不知道，告诉我！',
    btnNextQuestion: '换一题',
    knowItCelebrate: '太棒了！小百科达人！',
    knowItStarEarned: '+1 颗好奇心星星',
    nearbyTitle: '同城好奇心雷达',
    nearbySubtitle: '看看同龄小朋友今天也在问什么',
    nearbyPrivacyNote: '匿名区域统计 · 不收集定位与隐私',
    askButtonIdle: '我也有个为什么！',
    askButtonListening: '老师正在认真听你说...',
    askInputPlaceholder: '输入你想问的“为什么”...',
    askSendBtn: '问老师',
    askToggleKeyboard: '打字问',
    askToggleMic: '语音问',
    askQuotaRemaining: '今日免费提问剩余',
    askQuotaUnlimited: 'Pro 畅问模式',
    askQuotaReachedTitle: '今天的小脑袋装满星星啦！',
    askQuotaReachedBody: '免费版每日可自由提问 5 次。切换至 KaiWhy Pro 即可畅问无限并永久珍藏所有图鉴！',
    quickAskChips: [
      '天为啥蓝蓝的？',
      '棉花糖云为什么会哭哭？',
      '为什么企鹅不怕冰块冻脚丫？',
    ],
    answerCacheHitBadge: '⚡ 云端知识库秒出',
    answerFirstDiscovererBadge: '🏆 首位发现家',
    answerDrawingShimmer: '魔法画笔绘制中...',
    answerDrawingSub: 'AI 绘本画师正在为你画专属图卡',
    answerTeacherZh: '中文老师讲解',
    answerTeacherEn: 'Pure English Teacher',
    answerReplayVoice: '再听一次',
    answerStopVoice: '暂停讲解',
    answerKeywordsTitle: '今日英文小单词（点一下听发音）',
    answerFollowUpTitle: '你会想知道这个原因吗？',
    answerCollectedBadge: '已收入图鉴',
    answerMasteredBtn: '已掌握 ⭐',
    answerUnmasteredBtn: '标记已掌握',
    museumTitle: '我的好奇心图鉴',
    museumSubtitle: '每一个为什么，都是一颗闪亮的探索星星',
    museumAllThemes: '全部主题',
    museumCollectedCount: '已收集',
    museumMasteredCount: '已掌握',
    museumEmptyTitle: '这个主题还没有收集到卡片哦！',
    museumEmptySub: '回首页点一下麦克风，问出你的第一个为什么吧！',
    museumFreeLimitNotice: '免费版可回顾最近 30 张图鉴，升级 Pro 解锁永久无限收藏与艾宾浩斯复习！',
    museumUnlockProBtn: '了解 KaiWhy Pro',
    radioTitle: '睡前十万个为什么 · 晚安电台',
    radioSubtitle: '放慢语速、不用看屏幕，陪宝贝安心入睡',
    radioSleepTimer: '定时关闭',
    radioEyeCareMode: '护眼息屏模式',
    radioEyeCareHint: '轻点屏幕任意处即可唤醒画面',
    radioNowPlaying: '正在温柔播讲',
    radioUpNext: '接下来会讲',
    radioMinutes: '分钟',
    parentGateTitle: '家长专区验证',
    parentGateSubtitle: '请回答简单算术题以保护儿童使用安全',
    parentGateWrong: '答案不太对哦，再试一次吧',
    parentReportTitle: '每周好奇心成长周报',
    parentReportSubtitle: '看见孩子这周最着迷的探索领域与双语收获',
    parentInterestRadar: '六大主题兴趣分布',
    parentVocabList: '本周接触的英文关键词',
    parentWeekendTitle: '周末餐桌延伸话题 & 5 分钟家庭小实验',
    parentPosterBtn: '生成金句分享海报',
    parentPosterTitle: '今天我家宝贝的奇思妙想',
    parentKaiEcosystem: 'Kai 全系列生态联动',
    proBadge: 'KaiWhy Pro',
    freeBadge: '免费版',
    close: '关闭',
  },
};

export function t(text: LocalizedText, locale: Locale): string {
  return text[locale] ?? text['zh-TW'];
}

export function getCopy(locale: Locale): UiCopy {
  return UI_COPY[locale] ?? UI_COPY['zh-TW'];
}
