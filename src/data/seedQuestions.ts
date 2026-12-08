import type { QuestionCard } from '../types/kaiwhy';
import expandedSeedQuestionsJson from './expandedSeedQuestions.json';
import expandedSeedQuestions500Json from './expandedSeedQuestions500.json';

const EXPANDED_SEED_QUESTIONS = expandedSeedQuestionsJson as unknown as QuestionCard[];
const EXPANDED_SEED_QUESTIONS_500 = expandedSeedQuestions500Json as unknown as QuestionCard[];

const NOW = Date.now();
const DAY = 24 * 60 * 60 * 1000;

const CORE_SEED_QUESTIONS: QuestionCard[] = [
  // 1. nature - sky-blue
  {
    id: 'sky-blue',
    theme: 'nature',
    questionZh: { 'zh-TW': '為什麼天空是藍色的？', 'zh-CN': '为什么天空是蓝色的？' },
    questionEn: 'Why is the sky blue?',
    aliases: ['天为啥蓝蓝的', '天為什麼是藍的', '为什么天是蓝的', '天空怎么是蓝色', '天為啥藍藍的'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "太陽光看起來是白色的，其實藏著各種顏色。當光線穿過地球大氣層時，藍色光波比較調皮，撞到空氣中的氣體分子後會到處亂撞、散開，就像彈珠打在滿地小石子上一樣四處彈跳，所以我們的眼睛就看到滿天的藍色囉！",
          'zh-CN': "太阳光看起来是白色的，其实藏着各种颜色。当光线穿过地球大气层时，蓝色光波比较调皮，撞到空气中的气体分子后会到处乱撞、散开，就像弹珠打在满地小石子上一样四处弹跳，所以我们的眼睛就看到满天的蓝色啦！",
        },
        shortVerifyZh: {
          'zh-TW': "我知道！藍色光波像彈珠一樣撞到氣體到處彈開，所以天空就變成藍色的了！",
          'zh-CN': "我知道！蓝色光波像弹珠一样撞到气体到处弹开，所以天空就变成蓝色的啦！",
        },
        answerEn:
          "Sunlight has many colors. Blue light scatters in all directions when it hits air molecules, like tiny balls bouncing around, making the sky look blue!",
        keywordsEn: [
          { word: 'Sunlight', phonetic: '/ˈsʌn.laɪt/', meaningZh: { 'zh-TW': '太陽光', 'zh-CN': '太阳光' } },
          { word: 'Blue sky', phonetic: '/bluː skaɪ/', meaningZh: { 'zh-TW': '藍天', 'zh-CN': '蓝天' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "天空呈現藍色是由於「瑞利散射」物理現象。太陽光是由不同波長的色光組成的複合光，其中藍紫光的波長較短。當陽光射入大氣層時，波長較短的藍光撞擊氮氣和氧氣分子，其散射強度遠大於紅光。就像水流通過密集的濾網時水花四濺，加上人眼對藍光特別敏感，因此晴朗的天空看起來就是蔚藍色的。",
          'zh-CN': "天空呈现蓝色是由于“瑞利散射”物理现象。太阳光是由不同波长的色光组成的复合光，其中蓝紫光的波长较短。当阳光射入大气层时，波长较短的蓝光撞击氮气和氧气分子，其散射强度远大于红光。就像水流通过密集的滤网时水花四溅，加上人眼对蓝光特别敏感，因此晴朗的天空看起来就是蔚蓝色的。",
        },
        shortVerifyZh: {
          'zh-TW': "太棒了！因為波長較短的藍光撞到大氣分子會強烈散射，加上人眼對藍光敏感，所以我們看到了藍色天空。",
          'zh-CN': "太棒了！因为波长较短的蓝光撞到大气分子会强烈散射，加上人眼对蓝光敏感，所以我们看到了蓝色天空。",
        },
        answerEn:
          "The sky is blue because short blue light waves scatter off air molecules more easily than other colors, much like water splashing through a fine sieve.",
        keywordsEn: [
          { word: 'Atmosphere', phonetic: '/ˈæt.məs.fɪər/', meaningZh: { 'zh-TW': '大氣層', 'zh-CN': '大气层' } },
          { word: 'Scatter', phonetic: '/ˈskæt.ər/', meaningZh: { 'zh-TW': '散射', 'zh-CN': '散射' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '這種現象在物理學上稱為「瑞利散射（Rayleigh Scattering）」。太陽光屬於複合可見光，不同色光波長不同；藍紫光波長較短，撞擊大氣中的氮氣與氧氣分子時散射強度遠高於紅光。又因為人眼對藍光比紫光更敏感，因此晴朗的天空呈現蔚藍色。',
          'zh-CN': '这种现象在物理学上称为“瑞利散射（Rayleigh Scattering）”。太阳光属于复合可见光，不同色光波长不同；蓝紫光波长较短，撞击大气中的氮气与氧气分子时散射强度远高于红光。又因为人眼对蓝光比紫光更敏感，因此晴朗的天空呈现蔚蓝色。',
        },
        shortVerifyZh: {
          'zh-TW': '完全正確！這就是瑞利散射，短波長的藍光在大氣層中被強烈散射所致。',
          'zh-CN': '完全正确！这就是瑞利散射，短波长的蓝光在大气层中被强烈散射所致。',
        },
        answerEn:
          'This is called Rayleigh scattering. Shorter blue wavelengths scatter much more strongly off nitrogen and oxygen molecules than longer red wavelengths, making the daytime sky look blue.',
        keywordsEn: [
          { word: 'Wavelength', phonetic: '/ˈweɪv.leŋθ/', meaningZh: { 'zh-TW': '波長', 'zh-CN': '波长' } },
          { word: 'Scattering', phonetic: '/ˈskæt.ər.ɪŋ/', meaningZh: { 'zh-TW': '散射現象', 'zh-CN': '散射现象' } },
        ],
      },
    },
    followUpIds: ['sunset-red', 'space-dark', 'rainbow-colors'],
    followUpPrompts: [
      { 'zh-TW': '那為什麼傍晚的晚霞是紅色的？', 'zh-CN': '那为什么傍晚的晚霞是红色的？' },
      { 'zh-TW': '宇宙為什麼是黑漆漆的？', 'zh-CN': '宇宙为什么是黑漆漆的？' },
      { 'zh-TW': '彩虹為什麼有七種顏色？', 'zh-CN': '彩虹为什么有七种颜色？' },
    ],
    illustrationKey: 'sky-blue',
    cityCount: 24,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 12 * DAY,
  },

  // 2. nature - rainbow-colors
  {
    id: 'rainbow-colors',
    theme: 'nature',
    questionZh: { 'zh-TW': '彩虹為什麼有七種顏色？', 'zh-CN': '彩虹为什么有七种颜色？' },
    questionEn: 'Why does a rainbow have seven colors?',
    aliases: ['彩虹怎么有颜色', '彩虹为什么这么漂亮', '雨后为什么有彩虹', '彩虹為啥有七個顏色'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "彩虹是陽光和小水滴合作變出來的魔術！當太陽光穿進飄在空中的小雨滴時，光線會在水滴裡面轉彎並反彈，就像光線掉進三稜鏡玩具裡一樣，把原本混在一起的顏色通通拆開來，排成一座七顏六色的美麗大圓弧。",
          'zh-CN': "彩虹是阳光和小水滴合作变出来的光影把戏！当太阳光穿进飘在空中的小雨滴时，光线会在水滴里面转弯并反弹，就像光线掉进三棱镜玩具里一样，把原本混在一起的颜色通通拆开来，排成一座七颜六色美丽的大圆弧。",
        },
        shortVerifyZh: {
          'zh-TW': "我知道！光線穿進雨滴轉彎反彈，被拆開成七種顏色，就變成彩虹了！",
          'zh-CN': "我知道！光线穿进雨滴转弯反弹，被拆开成七种颜色，就变成彩虹啦！",
        },
        answerEn:
          "Rainbows form when sunlight enters raindrops, bends, and reflects inside them, separating the mixed light into seven different colored bands.",
        keywordsEn: [
          { word: 'Rainbow', phonetic: '/ˈreɪn.boʊ/', meaningZh: { 'zh-TW': '彩虹', 'zh-CN': '彩虹' } },
          { word: 'Raindrop', phonetic: '/ˈreɪn.drɒp/', meaningZh: { 'zh-TW': '小雨滴', 'zh-CN': '小雨滴' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "彩虹是因為光的「色散」現象產生的。當太陽光射入球形雨滴時，會先發生一次折射，接著在水滴內壁反射，最後離開水滴時再折射一次。因為不同顏色的光波長不同，紅光的折射率最小、紫光的折射率最大，光譜便在特定角度展開。就像光線穿過透明的水晶三稜鏡，將陽光分解成七道美麗的弧形光譜。",
          'zh-CN': "彩虹是因为光的“色散”现象产生的。当太阳光射入球形雨滴时，会先发生一次折射，接着在水滴内壁反射，最后离开水滴时再折射一次。因为不同颜色的光波长不同，红光的折射率最小、紫光的折射率最大，光谱便在特定角度展开。就像光线穿过透明的水晶三棱镜，将阳光分解成七道美丽的弧形光谱。",
        },
        shortVerifyZh: {
          'zh-TW': "答對了！陽光在雨滴內經過折射與反射，因為不同色光折射率不同而被分離成七色弧線。",
          'zh-CN': "答对了！阳光在雨滴内经过折射与反射，因为不同色光折射率不同而被分离成七色弧线。",
        },
        answerEn:
          "Rainbows happen through light dispersion. Sunlight refracts, reflects inside raindrops, and refracts again, separating into a spectrum because different colors bend at different angles.",
        keywordsEn: [
          { word: 'Refract', phonetic: '/rɪˈfrækt/', meaningZh: { 'zh-TW': '折射', 'zh-CN': '折射' } },
          { word: 'Prism', phonetic: '/ˈprɪz.əm/', meaningZh: { 'zh-TW': '三稜鏡', 'zh-CN': '三棱镜' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '彩虹源於光的「色散（Dispersion）」現象。陽光進入球形水滴時先折射，再於水滴內壁全反射，離開時再次折射。由於紅光折射率最小、紫光折射率最大，連續光譜便在水滴出射角約 40°–42° 處展開成七色弧線。',
          'zh-CN': '彩虹源于光的“色散（Dispersion）”现象。阳光进入球形水滴时先折射，再于水滴内壁反射，离开时再次折射。由于红光折射率最小、紫光折射率最大，连续光谱便在水滴出射角约 40°–42° 处展开成七色弧线。',
        },
        shortVerifyZh: {
          'zh-TW': '超專業！水滴讓不同波長的色光產生色散，形成約 42 度角的光譜弧線。',
          'zh-CN': '超专业！水滴让不同波长的色光产生色散，形成约 42 度角的光谱弧线。',
        },
        answerEn:
          'Rainbows form through optical dispersion: sunlight refracts into raindrops, reflects off the back, and refracts out again, separating wavelengths into a continuous spectrum.',
        keywordsEn: [
          { word: 'Spectrum', phonetic: '/ˈspek.trəm/', meaningZh: { 'zh-TW': '光譜', 'zh-CN': '光谱' } },
          { word: 'Dispersion', phonetic: '/dɪˈspɜːr.ʒən/', meaningZh: { 'zh-TW': '色散', 'zh-CN': '色散' } },
        ],
      },
    },
    followUpIds: ['sky-blue', 'clouds-float', 'sunset-red'],
    followUpPrompts: [
      { 'zh-TW': '為什麼天空是藍色的？', 'zh-CN': '为什么天空是蓝色的？' },
      { 'zh-TW': '為什麼雲朵不會掉下來？', 'zh-CN': '为什么云朵不会掉下来？' },
    ],
    illustrationKey: 'rainbow-colors',
    cityCount: 19,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 11 * DAY,
  },

  // 3. nature - thunder-lightning
  {
    id: 'thunder-lightning',
    theme: 'nature',
    questionZh: { 'zh-TW': '為什麼會打雷和閃電？', 'zh-CN': '为什么会打雷和闪电？' },
    questionEn: 'Why do we have thunder and lightning?',
    aliases: ['为啥天上打鼓', '为什么会打雷', '闪电怎么来的', '打雷好可怕为什么会打雷'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "打雷和閃電是雲朵在生氣吵架啦！大雲朵裡面的冰塊和雨滴上上下下碰撞，摩擦出強大的電。當電太多通通擠在一起時，就會像脫衣時出現的靜電火花一樣，突然「轟」一聲把空氣劃破，放出超大的亮光和聲音。",
          'zh-CN': "打雷和闪电是云朵在生气吵架啦！大云朵里面的冰块和雨滴上下上下碰撞，摩擦出强大的电。当电太多通通挤在一起时，就会像脱衣服时出现的静电火花一样，突然轰一声把空气划破，放出超大的亮光和声音。",
        },
        shortVerifyZh: {
          'zh-TW': "我知道！雲裡的冰塊碰撞產生電，放電時就會發出刺眼閃電和轟隆隆的雷聲！",
          'zh-CN': "我知道！云里的冰块碰撞产生电，放电时就会发出刺眼闪电和轰隆隆的雷声！",
        },
        answerEn:
          "Lightning and thunder happen when ice and water bump inside a storm cloud, building up static electricity that releases a bright spark and a loud boom.",
        keywordsEn: [
          { word: 'Lightning', phonetic: '/ˈlaɪt.nɪŋ/', meaningZh: { 'zh-TW': '閃電', 'zh-CN': '闪电' } },
          { word: 'Thunder', phonetic: '/ˈθʌn.dər/', meaningZh: { 'zh-TW': '打雷', 'zh-CN': '打雷' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "閃電與雷鳴是由於雲層內部電荷累積與瞬間放電造成的。積雨雲內的強烈對流讓冰晶與霰粒互相碰撞摩擦而起電，使雲頂帶正電、雲底帶負電。當電壓高到極限，就會瞬間擊穿空氣形成高溫放電通道，這就是閃電；高溫會讓周圍空氣瞬間劇烈膨脹，產生震波傳到我們的耳朵，就成了轟隆隆的雷聲。",
          'zh-CN': "闪电与雷鸣是由于云层内部电荷积累与瞬间放电造成的。积雨云内的强烈对流让冰晶与霰粒互相碰撞摩擦而起电，使云顶带正电、云底带负电。当电压高到极限，就会瞬间击穿空气形成高温放电通道，这就是闪电；高温会让周围空气瞬间剧烈膨胀，产生震波传到我们的耳朵，就成了轰隆隆的雷声。",
        },
        shortVerifyZh: {
          'zh-TW': "太棒了！冰晶碰撞累積電荷造成空氣瞬間放電形成閃電，高溫膨脹的空氣震波則形成了雷聲。",
          'zh-CN': "太棒了！冰晶碰撞积累电荷造成空气瞬间放电形成闪电，高温膨胀的空气震波则形成了雷声。",
        },
        answerEn:
          "Storm clouds build up static charge through colliding ice particles. When the charge discharges, it creates a super-hot lightning flash, and the rapidly expanding air makes the thunder boom.",
        keywordsEn: [
          { word: 'Electricity', phonetic: '/ɪˌlekˈtrɪs.ə.ti/', meaningZh: { 'zh-TW': '電流', 'zh-CN': '电流' } },
          { word: 'Thunderstorm', phonetic: '/ˈθʌn.dər.stɔːrm/', meaningZh: { 'zh-TW': '雷雨', 'zh-CN': '雷雨' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '積雨雲內部的強烈對流會造成冰晶與霰粒碰撞起電，雲頂帶正電、雲底帶負電。當電場強度超過空氣絕緣極限，就會擊穿空氣產生高達數萬度的放電通道（閃電），通道內空氣劇烈膨脹形成衝擊波，傳到耳中便是雷鳴。',
          'zh-CN': '积雨云内部的强烈对流会造成冰晶与霰粒碰撞起电，云顶带正电、云底带负电。当电场强度超过空气绝缘极限，就会击穿空气产生高达数万度的放电通道（闪电），通道内空气剧烈膨胀形成冲击波，传到耳中便是雷鸣。',
        },
        shortVerifyZh: {
          'zh-TW': '精準滿分！積雨雲電荷分離擊穿空氣形成閃電，高溫衝擊波就是雷聲。',
          'zh-CN': '精准满分！积雨云电荷分离击穿空气形成闪电，高温冲击波就是雷声。',
        },
        answerEn:
          'Charge separation inside cumulonimbus clouds breaks down air insulation, creating a superheated plasma channel—lightning—whose shockwave travels outward as thunder.',
        keywordsEn: [
          { word: 'Static charge', phonetic: '/ˈstæt.ɪk tʃɑːrdʒ/', meaningZh: { 'zh-TW': '靜電荷', 'zh-CN': '静电荷' } },
          { word: 'Shockwave', phonetic: '/ˈʃɒk.weɪv/', meaningZh: { 'zh-TW': '衝擊波', 'zh-CN': '冲击波' } },
        ],
      },
    },
    followUpIds: ['clouds-float', 'rainbow-colors', 'winter-snow'],
    followUpPrompts: [
      { 'zh-TW': '為什麼雲朵不會掉下來？', 'zh-CN': '为什么云朵不会掉下来？' },
      { 'zh-TW': '彩虹為什麼有七種顏色？', 'zh-CN': '彩虹为什么有七种颜色？' },
    ],
    illustrationKey: 'thunder-lightning',
    cityCount: 15,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 10 * DAY,
  },

  // 4. nature - clouds-float
  {
    id: 'clouds-float',
    theme: 'nature',
    questionZh: { 'zh-TW': '為什麼雲朵不會掉下來？', 'zh-CN': '为什么云朵不会掉下来？' },
    questionEn: 'Why do clouds float in the sky?',
    aliases: ['棉花糖云哭哭', '云为什么会下雨', '为什么天上的棉花糖会哭哭', '云朵为啥飘在天上', '棉花糖雲為什麼會哭哭'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "你可能會覺得雲很大一朵一定很重，但其實它是無數超級微小的水滴和冰晶組成的哦！這些小水滴輕得像灰塵一樣，下面的上升熱氣流就像巨大的吹風機，輕輕把牠們托在半空中，所以牠們才不會掉下來。",
          'zh-CN': "你可能会觉得云很大一朵一定很重，但其实它是无数超级微小的水滴和冰晶组成的哦！这些小水滴轻得像灰尘一样，下面的上升热气流就像巨大的吹风机，轻轻把它们托在半空中，所以它们才不会掉下来。",
        },
        shortVerifyZh: {
          'zh-TW': "我知道！因為小水滴輕得像灰塵，被上升的熱風托住，所以才一直浮在空中！",
          'zh-CN': "我知道！因为小水滴轻得像灰尘，被上升的热风托住，所以才一直浮在空中！",
        },
        answerEn:
          "Clouds float because they are made of tiny, dust-like water droplets that are gently held up in the air by rising warm wind currents.",
        keywordsEn: [
          { word: 'Cloud', phonetic: '/klaʊd/', meaningZh: { 'zh-TW': '雲朵', 'zh-CN': '云朵' } },
          { word: 'Float', phonetic: '/floʊt/', meaningZh: { 'zh-TW': '漂浮', 'zh-CN': '漂浮' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "雲朵之所以能浮在空中，是因為水滴的體積非常微小。這些微滴直徑僅約十到二十微米，受空氣阻力影響，其自然下落的速度極慢，每秒只有幾毫米。對流層中持續存在的上升熱氣流速度，遠大於水滴的沉降速度，因此能將牠們穩穩托住。就像羽毛在空中會隨氣流漂浮一樣，直到水滴變大過重才會降落。",
          'zh-CN': "云朵之所以能浮在空中，是因为水滴的体积非常微小。这些微滴直径仅约十到二十微米，受空气阻力影响，其自然下落的速度极慢，每秒只有几毫米。对流层中持续存在的上升热气流速度，远大于水滴的沉降速度，因此能将它们稳稳托住。就像羽毛在空中会随气流漂浮一样，直到水滴变大过重才会降落。",
        },
        shortVerifyZh: {
          'zh-TW': "答對了！微小水滴下落極慢，被上升熱氣流托住懸浮，直到變重才會落下來變成雨。",
          'zh-CN': "答对了！微小水滴下落极慢，被上升热气流托住悬浮，直到变重才会落下来变成雨。",
        },
        answerEn:
          "Clouds float because their water droplets are microscopic and fall very slowly. Rising warm air currents easily overcome this slow fall, keeping them suspended in the sky.",
        keywordsEn: [
          { word: 'Droplet', phonetic: '/ˈdrɒp.lət/', meaningZh: { 'zh-TW': '小水滴', 'zh-CN': '小水滴' } },
          { word: 'Updraft', phonetic: '/ˈʌp.dræft/', meaningZh: { 'zh-TW': '上升氣流', 'zh-CN': '上升气流' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '雲滴的直徑僅約 10–20 微米，受空氣阻力影響，其終端沉降速度極慢（每秒僅幾毫米）。對流層中持續存在的上升熱氣流速度遠大於此，因此雲滴得以懸浮。當凝結與碰併作用使水滴粒徑超過臨界值，重力勝過氣流托力便形成降水。',
          'zh-CN': '云滴的直径仅约 10–20 微米，受空气阻力影响，其终端沉降速度极慢（每秒仅几毫米）。对流层中持续存在的上升热气流速度远大于此，因此云滴得以悬浮。当凝结与碰并作用使水滴粒径超过临界值，重力胜过气流托力便形成降水。',
        },
        shortVerifyZh: {
          'zh-TW': '太厲害了！雲滴終端沉降速度極慢，加上上升氣流托舉，因此懸浮在空中。',
          'zh-CN': '太厉害了！云滴终端沉降速度极慢，加上上升气流托举，因此悬浮在空中。',
        },
        answerEn:
          'Cloud droplets are only 10–20 microns wide, so air drag gives them a tiny terminal velocity easily balanced by warm atmospheric updrafts until they coalesce into raindrops.',
        keywordsEn: [
          { word: 'Condensation', phonetic: '/ˌkɒn.denˈseɪ.ʃən/', meaningZh: { 'zh-TW': '凝結', 'zh-CN': '凝结' } },
          { word: 'Gravity', phonetic: '/ˈɡræv.ə.ti/', meaningZh: { 'zh-TW': '重力', 'zh-CN': '重力' } },
        ],
      },
    },
    followUpIds: ['thunder-lightning', 'winter-snow', 'airplane-fly'],
    followUpPrompts: [
      { 'zh-TW': '為什麼會打雷和閃電？', 'zh-CN': '为什么会打雷和闪电？' },
      { 'zh-TW': '為什麼冬天會下雪？', 'zh-CN': '为什么冬天会下雪？' },
    ],
    illustrationKey: 'clouds-float',
    cityCount: 18,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 9 * DAY,
  },

  // 5. nature - ocean-salty
  {
    id: 'ocean-salty',
    theme: 'nature',
    questionZh: { 'zh-TW': '為什麼海水是鹹的？', 'zh-CN': '为什么海水是咸的？' },
    questionEn: 'Why is the ocean salty?',
    aliases: ['大海为什么是咸的', '海水为啥那么咸', '海洋为什么是咸的'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "海水鹹鹹是因為地球的大自然在幫忙「洗岩石」！天空下的雨水帶有一點點酸性，把陸地上的石頭和土壤沖刷溶解，流進小河再帶進大海裡。海水被太陽蒸發後，鹽分就留了下來，經過好久好久，大海就變成鹹的囉！",
          'zh-CN': "海水咸咸是因为地球的大自然在帮忙“洗岩石”！天空下的雨水带有一点点酸性，把陆地上的石头和土壤冲刷溶解，流进小河再带进大海里。海水被太阳蒸发后，盐分就留了下来，经过好久好久，大海就变成咸的啦！",
        },
        shortVerifyZh: {
          'zh-TW': "我知道！雨水把陸地上的礦物質衝進海裡，水蒸發後鹽分留下來，所以海水就變鹹了！",
          'zh-CN': "我知道！雨水把陆地上的矿物质冲进海里，水蒸发后盐分留下来，所以海水就变咸啦！",
        },
        answerEn:
          "The ocean is salty because rainwater washes minerals from rocks into rivers, which carry them to the sea. As water evaporates, the salt stays behind.",
        keywordsEn: [
          { word: 'Ocean', phonetic: '/ˈoʊ.ʃən/', meaningZh: { 'zh-TW': '海洋', 'zh-CN': '海洋' } },
          { word: 'Salty', phonetic: '/ˈsɔːl.ti/', meaningZh: { 'zh-TW': '鹹的', 'zh-CN': '咸的' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "海水之所以是鹹的，主要來自陸地礦物質的累積。微酸性的雨水會風化並溶解陸地岩石中的礦物離子，透過河流不斷帶進海洋中。當太陽照射使海水蒸發成水蒸氣回到天空時，這些溶解的鹽分卻無法蒸發而留在海裡。就像把糖水不斷加熱蒸發，杯底的糖分會越來越濃一樣，經過億萬年的累積，海就變得鹹了。",
          'zh-CN': "海水之所以是咸的，主要来自陆地矿物质的积累。微酸性的雨水会风化并溶解陆地岩石中的矿物离子，透过河流不断带进海洋中。当太阳照射使海水蒸发成水蒸气回到天空时，这些溶解的盐分却无法蒸发而留在海里。就像把糖水不断加热蒸发，杯底的糖分会越来越浓一样，经过亿万年的积累，海就变得咸了。",
        },
        shortVerifyZh: {
          'zh-TW': "太棒了！雨水溶解岩石礦物帶進海中，水分蒸發後鹽分累積，歷經億萬年就形成了鹹海水。",
          'zh-CN': "太棒了！雨水溶解岩石矿物带进海中，水分蒸发后盐分积累，历经亿万年就形成了咸海水。",
        },
        answerEn:
          "Rainwater slowly erodes rocks and carries minerals into the ocean via rivers. Water evaporates into the air, but the minerals stay, making the ocean salty over millions of years.",
        keywordsEn: [
          { word: 'Mineral', phonetic: '/ˈmɪn.ər.əl/', meaningZh: { 'zh-TW': '礦物質', 'zh-CN': '矿物质' } },
          { word: 'Evaporate', phonetic: '/ɪˈvæp.ə.reɪt/', meaningZh: { 'zh-TW': '蒸發', 'zh-CN': '蒸发' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '海水的鹽度（平均約 3.5%）主要來自兩大來源：微酸性的雨水風化陸地岩石，將鈉離子與氯離子經由河流帶入海洋；以及海底熱液噴口與火山活動釋放的礦物離子。在億萬年的水循環蒸發濃縮後，形成了穩定的鹹水環境。',
          'zh-CN': '海水的盐度（平均约 3.5%）主要来自两大来源：微酸性的雨水风化陆地岩石，将钠离子与氯离子经由河流带入海洋；以及海底热液喷口与火山活动释放的矿物离子。在亿万年的水循环蒸发浓缩后，形成了稳定的咸水环境。',
        },
        shortVerifyZh: {
          'zh-TW': '太準確了！陸地岩石風化與海底熱液持續輸入鹽分，經水循環蒸發濃縮而成。',
          'zh-CN': '太准确了！陆地岩石风化与海底热液持续输入盐分，经水循环蒸发浓缩而成。',
        },
        answerEn:
          'Ocean salinity averages 3.5%, built over billions of years as slightly acidic rain weathers rocks and hydrothermal vents release ions while pure water evaporates away.',
        keywordsEn: [
          { word: 'Salinity', phonetic: '/səˈlɪn.ə.ti/', meaningZh: { 'zh-TW': '鹽度', 'zh-CN': '盐度' } },
          { word: 'Water cycle', phonetic: '/ˈwɔː.tər ˈsaɪ.kəl/', meaningZh: { 'zh-TW': '水循環', 'zh-CN': '水循环' } },
        ],
      },
    },
    followUpIds: ['clouds-float', 'winter-snow'],
    followUpPrompts: [
      { 'zh-TW': '為什麼雲朵不會掉下來？', 'zh-CN': '为什么云朵不会掉下来？' },
      { 'zh-TW': '為什麼冬天會下雪？', 'zh-CN': '为什么冬天会下雪？' },
    ],
    illustrationKey: 'ocean-salty',
    cityCount: 14,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 8 * DAY,
  },

  // 6. nature - winter-snow
  {
    id: 'winter-snow',
    theme: 'nature',
    questionZh: { 'zh-TW': '為什麼冬天會下雪？', 'zh-CN': '为什么冬天会下雪？' },
    questionEn: 'Why does it snow in winter?',
    aliases: ['雪是怎么来的', '为什么会下雪', '雪花为什么是白色的'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "天空裡的水氣遇到零度以下的冰冷空氣，就像水蒸氣在冷凍庫冰塊盒旁結霜一樣，直接變成小冰晶。這些冰晶黏在一起落下，就變成我們看到的雪花囉！",
          'zh-CN': "天空里的水汽遇到零度以下的冰冷空气，就像水蒸气在冰箱冷冻室旁结霜一样，直接变成小冰晶。这些冰晶黏在一起落下，就变成我们看到的雪花啦！",
        },
        shortVerifyZh: {
          'zh-TW': "我知道！就像水蒸氣在冰冷空氣裡直接變成小冰晶，黏在一起掉下來就是雪！",
          'zh-CN': "我知道！就像水蒸气在冰冷空气里直接变成小冰晶，黏在一起掉下来就是雪！",
        },
        answerEn:
          "Water vapor in the freezing sky turns directly into tiny ice crystals, just like frost forming on a cold freezer wall, and they fall down as snow!",
        keywordsEn: [
          { word: 'Snowflake', phonetic: '/ˈsnoʊ.fleɪk/', meaningZh: { 'zh-TW': '雪花', 'zh-CN': '雪花' } },
          { word: 'Winter', phonetic: '/ˈwɪn.tər/', meaningZh: { 'zh-TW': '冬天', 'zh-CN': '冬天' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "當天空中的氣溫低於攝氏零度且水氣充足時，空氣中的水分子會像冰箱壁結霜一樣，直接「凝華」變成細小的冰晶。這些冰晶因為水分子的化學排列，會自然形成漂亮的六角形對稱結構。當它們在空中越結越大、重力大於空氣浮力時，就會一片片飄落下來，因為每朵雪花在空中遇到的溫度與濕度不同，所以世界上找不到兩片完全相同的雪花。",
          'zh-CN': "当天空中的气温低于摄氏零度且水汽充足时，空气中的水分子会像冰箱壁结霜一样，直接凝华变成细小的冰晶。这些冰晶因为水分子的化学排列，会自然形成漂亮的六角形对称结构。当它们在空中越结越大、重力大于空气浮力时，就会一片片飘落下来，因为每朵雪花在空中遇到的温度与湿度不同，所以世界上找不到两片完全相同的雪花。",
        },
        shortVerifyZh: {
          'zh-TW': "太棒了！零度以下的水氣會直接凝華成六角形冰晶，因路徑不同造就了獨一無二的雪花！",
          'zh-CN': "太棒了！零度以下的水汽会直接凝华成六角形冰晶，因路径不同造就了独一无二的雪花！",
        },
        answerEn:
          "When water vapor in sub-zero air freezes directly into ice crystals, they form unique six-sided shapes. As they grow and fall, their paths create one-of-a-kind snowflakes.",
        keywordsEn: [
          { word: 'Crystal', phonetic: '/ˈkrɪs.təl/', meaningZh: { 'zh-TW': '結晶', 'zh-CN': '结晶' } },
          { word: 'Freezing', phonetic: '/ˈfriː.zɪŋ/', meaningZh: { 'zh-TW': '冰凍的', 'zh-CN': '冰冻的' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '當大氣中存在充足水氣且溫度低於 0°C 時，水分子會以氣溶膠為凝結核直接「凝華」成冰晶。因水分子氫鍵排列呈六方晶系，雪花天然呈現六角對稱；而下落路徑上的溫度與濕度差異，造就了幾乎每片雪花都獨一無二的幾何形態。',
          'zh-CN': '当大气中存在充足水气且温度低于 0°C 时，水分子会以气溶胶为凝结核直接“凝华”成冰晶。因水分子氢键排列呈六方晶系，雪花天然呈现六角对称；而下落路径上的温度与湿度差异，造就了几乎每片雪花都独一无二的几何形态。',
        },
        shortVerifyZh: {
          'zh-TW': '超棒！水分子在 0°C 以下直接凝華成六方晶系冰晶，造就獨特的雪花。',
          'zh-CN': '超棒！水分子在 0°C 以下直接凝华成六方晶系冰晶，造就独特的雪花。',
        },
        answerEn:
          'Snow forms via deposition: water vapor turns straight into ice crystals whose hydrogen bonds create six-fold symmetry, sculpted uniquely by temperature and humidity.',
        keywordsEn: [
          { word: 'Hexagon', phonetic: '/ˈhek.sə.ɡɒn/', meaningZh: { 'zh-TW': '六角形', 'zh-CN': '六角形' } },
          { word: 'Vapor', phonetic: '/ˈveɪ.pər/', meaningZh: { 'zh-TW': '水蒸氣', 'zh-CN': '水蒸气' } },
        ],
      },
    },
    followUpIds: ['ice-cream-melt', 'clouds-float'],
    followUpPrompts: [
      { 'zh-TW': '冰淇淋為什麼會融化？', 'zh-CN': '冰淇淋为什么会融化？' },
      { 'zh-TW': '為什麼雲朵不會掉下來？', 'zh-CN': '为什么云朵不会掉下来？' },
    ],
    illustrationKey: 'winter-snow',
    cityCount: 11,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 8 * DAY,
  },

  // 7. animals - dinosaurs-extinct
  {
    id: 'dinosaurs-extinct',
    theme: 'animals',
    questionZh: { 'zh-TW': '恐龍為什麼會滅絕？', 'zh-CN': '恐龙为什么会灭绝？' },
    questionEn: 'Why did the dinosaurs go extinct?',
    aliases: ['恐龙为什么不见了', '恐龙怎么灭绝的', '恐龙为什么死掉了', '恐龍去哪裡了'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "很久以前有一顆巨大的太空隕石撞擊地球，像在鍋子裡丟入大石頭激起超多灰塵，把太陽光全擋住了。地球變得好冷又沒有陽光，植物枯死，恐龍就找不到食物了。",
          'zh-CN': "很久以前有一颗巨大的太空陨石撞击地球，像在锅子里丢入大石头激起超多灰尘，把太阳光全挡住了。地球变得好冷又没有阳光，植物枯死，恐龙就找不到食物了。",
        },
        shortVerifyZh: {
          'zh-TW': "我知道！是隕石撞地球擋住太陽光，地球變冷缺食物，恐龍才滅絕的！",
          'zh-CN': "我知道！是陨石撞地球挡住太阳光，地球变冷缺食物，恐龙才灭绝的！",
        },
        answerEn:
          "Long ago, a giant space rock crashed into Earth, kicking up dust that blocked the sun, making it too cold and dark for dinosaurs to find food.",
        keywordsEn: [
          { word: 'Dinosaur', phonetic: '/ˈdaɪ.nə.sɔːr/', meaningZh: { 'zh-TW': '恐龍', 'zh-CN': '恐龙' } },
          { word: 'Asteroid', phonetic: '/ˈæs.tə.rɔɪd/', meaningZh: { 'zh-TW': '小行星', 'zh-CN': '小行星' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "大約六千六百萬年前，一顆巨大隕石撞擊地球並引發火山噴發，這就像在房間裡引爆大量煙霧彈，大量灰塵與硫化物遮蔽了天空。這場「撞擊冬天」讓全球氣溫急劇下降，植物因為沒有陽光進行光合作用而枯萎。草食恐龍餓死後，肉食恐龍也失去食物來源，導致地球上約七成五的物種滅絕，但其中一小支恐龍存活下來並演化成現代鳥類。",
          'zh-CN': "大约六千六百万年前，一颗巨大陨石撞击地球并引发火山喷发，这就像在房间里引爆大量烟雾弹，大量灰尘与硫化物遮蔽了天空。这场撞击冬天让全球气温急剧下降，植物因为没有阳光进行光合作用而枯萎。草食恐龙饿死后，肉食恐龙也失去食物来源，导致地球上约七成五的物种灭绝，但其中一小支恐龙存活下来并演化成现代鸟类。",
        },
        shortVerifyZh: {
          'zh-TW': "太棒了！隕石撞擊與火山灰遮蔽陽光引發撞擊冬天，斷絕了食物鏈導致恐龍滅絕！",
          'zh-CN': "太棒了！陨石撞击与火山灰遮蔽阳光引发撞击冬天，断绝了食物链导致恐龙灭绝！",
        },
        answerEn:
          "An asteroid impact and volcanic dust created a dark, cold 'impact winter' that blocked photosynthesis, collapsing the food chain and causing mass extinction.",
        keywordsEn: [
          { word: 'Extinct', phonetic: '/ɪkˈstɪŋkt/', meaningZh: { 'zh-TW': '滅絕的', 'zh-CN': '灭绝的' } },
          { word: 'Fossil', phonetic: '/ˈfɒs.əl/', meaningZh: { 'zh-TW': '化石', 'zh-CN': '化石' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '白堊紀末期大滅絕（約 6,600 萬年前）的主因是希克蘇魯伯（Chicxulub）小行星撞擊，疊加印度德干暗色岩長期火山噴發。撞擊拋射的硫化物與塵埃引發劇烈「撞擊冬天」，使全球氣溫驟降、光合作用停擺，最終約 75% 物種滅絕，但獸腳亞目恐龍的一支演化為現代鳥類。',
          'zh-CN': '白垩纪末期大灭绝（约 6,600 万年前）的主因是希克苏鲁伯（Chicxulub）小行星撞击，叠加印度德干暗色岩长期火山喷发。撞击抛射的硫化物与尘埃引发剧烈“撞击冬天”，使全球气温骤降、光合作用停摆，最终约 75% 物种灭绝，但兽脚亚目恐龙的一支演化为现代鸟类。',
        },
        shortVerifyZh: {
          'zh-TW': '太專業啦！小行星撞擊引發「撞擊冬天」與食物鏈崩潰，造成白堊紀末期大滅絕。',
          'zh-CN': '太专业啦！小行星撞击引发“撞击冬天”与食物链崩溃，造成白垩纪末期大灭绝。',
        },
        answerEn:
          'The Cretaceous–Paleogene extinction 66 million years ago was triggered by the Chicxulub asteroid impact, causing an impact winter that halted photosynthesis and wiped out non-avian dinosaurs.',
        keywordsEn: [
          { word: 'Impact winter', phonetic: '/ˈɪm.pækt ˈwɪn.tər/', meaningZh: { 'zh-TW': '撞擊冬天', 'zh-CN': '撞击冬天' } },
          { word: 'Evolution', phonetic: '/ˌev.əˈluː.ʃən/', meaningZh: { 'zh-TW': '演化', 'zh-CN': '演化' } },
        ],
      },
    },
    followUpIds: ['birds-fly', 'space-dark'],
    followUpPrompts: [
      { 'zh-TW': '小鳥為什麼能在天空飛？', 'zh-CN': '小鸟为什么能在天空飞？' },
      { 'zh-TW': '宇宙為什麼是黑漆漆的？', 'zh-CN': '宇宙为什么是黑漆漆的？' },
    ],
    illustrationKey: 'dinosaurs-extinct',
    cityCount: 27,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 7 * DAY,
  },

  // 8. animals - dog-wag-tail
  {
    id: 'dog-wag-tail',
    theme: 'animals',
    questionZh: { 'zh-TW': '小狗為什麼愛搖尾巴？', 'zh-CN': '小狗为什么爱摇尾巴？' },
    questionEn: 'Why do dogs wag their tails?',
    aliases: ['狗狗为什么摇尾巴', '小狗摇尾巴是在干嘛', '狗为啥爱晃尾巴'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "小狗搖尾巴就像我們開心時會揮手打招呼一樣！尾巴是牠們的「心情廣播器」，當牠們遇到好朋友或看到主人時，就會放鬆地擺動尾巴表達快樂。",
          'zh-CN': "小狗摇尾巴就像我们开心时会挥手打招呼一样！尾巴是它们的“心情广播器”，当它们遇到好朋友或看到主人时，就会放松地摆动尾巴表达快乐。",
        },
        shortVerifyZh: {
          'zh-TW': "我知道！尾巴是狗狗的心情廣播器，搖尾巴代表牠們現在很高興！",
          'zh-CN': "我知道！尾巴是狗狗的心情广播器，摇尾巴代表它们现在很高兴！",
        },
        answerEn:
          "A dog's tail is like a happiness antenna; when they are excited to see you, they wag it to show they are friendly and glad.",
        keywordsEn: [
          { word: 'Puppy', phonetic: '/ˈpʌp.i/', meaningZh: { 'zh-TW': '小狗', 'zh-CN': '小狗' } },
          { word: 'Wag', phonetic: '/wæɡ/', meaningZh: { 'zh-TW': '搖擺', 'zh-CN': '摇摆' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "狗狗搖尾巴是牠們用來傳遞情緒的肢體語言。科學研究發現，尾巴擺動的方向和速度藏著祕密：當狗狗看到最愛的飼主時，大腦會由積極情緒主導，使尾巴習慣性向右側大力擺動；相反地，如果感受到威脅或警戒，尾巴則可能向左側偏斜或僵硬。這就像人類會用不同的手勢和表情，來表達內心是警戒還是放鬆一樣。",
          'zh-CN': "狗狗摇尾巴是它们用来传递情绪的肢体语言。科学研究发现，尾巴摆动方向和速度藏着秘密：当狗狗看到最爱的饲主时，大脑会由积极情绪主导，使尾巴习惯性向右侧大力摆动；相反地，如果感受到威胁或警戒，尾巴则可能向左侧偏斜或僵硬。这就像人类会用不同的手势和表情，来表达内心是警戒还是放松一样。",
        },
        shortVerifyZh: {
          'zh-TW': "太棒了！尾巴擺動的方向和速度是大腦情緒的反映，是狗狗溝通的密碼！",
          'zh-CN': "太棒了！尾巴摆动方向和速度是大脑情绪的反映，是狗狗沟通的密码！",
        },
        answerEn:
          "Dogs wag their tails to communicate emotions, with the wagging direction often reflecting which side of their brain is processing positive or cautious feelings.",
        keywordsEn: [
          { word: 'Body language', phonetic: '/ˈbɒd.i ˈlæŋ.ɡwɪdʒ/', meaningZh: { 'zh-TW': '肢體語言', 'zh-CN': '肢体语言' } },
          { word: 'Friendly', phonetic: '/ˈfrend.li/', meaningZh: { 'zh-TW': '友善的', 'zh-CN': '友善的' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '犬類透過尾巴高度、速度與偏向方向傳遞細微的情緒訊號。有趣的是，動物行為學研究發現，狗狗看到喜愛的主人時，尾巴往往偏向右側擺動（由左腦積極情緒主導）；面對陌生威脅時則偏向左側。',
          'zh-CN': '犬类通过尾巴高度、速度与偏向方向传递细微的情绪信号。有趣的是，动物行为学研究发现，狗狗看到喜爱的主人时，尾巴往往偏向右侧摆动（由左脑积极情绪主导）；面对陌生威胁时则偏向左侧。',
        },
        shortVerifyZh: {
          'zh-TW': '好厲害！狗狗搖尾巴的高度、頻率甚至左右偏向都能傳達不同情緒！',
          'zh-CN': '好厉害！狗狗摇尾巴的高度、频率甚至左右偏向都能传达不同情绪！',
        },
        answerEn:
          'Dogs communicate emotional states through tail height, speed, and even direction—studies show right-biased wagging reflects positive feelings linked to the left brain.',
        keywordsEn: [
          { word: 'Communicate', phonetic: '/kəˈmjuː.nɪ.keɪt/', meaningZh: { 'zh-TW': '溝通', 'zh-CN': '沟通' } },
          { word: 'Behavior', phonetic: '/bɪˈheɪ.vjər/', meaningZh: { 'zh-TW': '行為', 'zh-CN': '行为' } },
        ],
      },
    },
    followUpIds: ['cat-purr', 'birds-fly'],
    followUpPrompts: [
      { 'zh-TW': '小貓為什麼會呼嚕呼嚕叫？', 'zh-CN': '小猫为什么会呼噜呼噜叫？' },
      { 'zh-TW': '小鳥為什麼能在天空飛？', 'zh-CN': '小鸟为什么能在天空飞？' },
    ],
    illustrationKey: 'dog-wag-tail',
    cityCount: 21,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 7 * DAY,
  },

  // 9. animals - cat-purr
  {
    id: 'cat-purr',
    theme: 'animals',
    questionZh: { 'zh-TW': '小貓為什麼會呼嚕呼嚕叫？', 'zh-CN': '小猫为什么会呼噜呼噜叫？' },
    questionEn: 'Why do cats purr?',
    aliases: ['猫咪为什么打呼噜', '猫呼噜呼噜是在干嘛', '小貓咪為什麼發出呼嚕聲'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "小貓肚子舒服或想撒嬌時，喉嚨裡的肌肉會快速震動，發出呼嚕呼嚕的聲音。這就像一台小型發動機在運轉，代表牠們現在覺得好安全、好放鬆喔！",
          'zh-CN': "小猫肚子舒服或想撒娇时，喉咙里的肌肉会快速震动，发出呼噜呼噜的声音。这就像一台小型发动机在运转，代表它们现在觉得好安全、好放松哦！",
        },
        shortVerifyZh: {
          'zh-TW': "我知道！貓咪喉嚨肌肉震動發出呼嚕聲，代表牠們現在覺得超放鬆、超安全！",
          'zh-CN': "我知道！猫咪喉咙肌肉震动发出呼噜声，代表它们现在觉得超放松、超安全！",
        },
        answerEn:
          "When a cat feels cozy and safe, muscles in its throat vibrate to make a purring sound, just like a tiny engine humming with contentment.",
        keywordsEn: [
          { word: 'Purr', phonetic: '/pɜːr/', meaningZh: { 'zh-TW': '呼嚕聲', 'zh-CN': '呼噜声' } },
          { word: 'Cozy', phonetic: '/ˈkoʊ.zi/', meaningZh: { 'zh-TW': '溫暖舒適的', 'zh-CN': '温暖舒适的' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "貓咪發出呼嚕聲時，是靠著喉嚨肌肉以每秒二十五到一百五十次的頻率快速收縮震動形成的。這不僅是牠們感到安全與滿足時的溝通訊號，科學家更發現，這種特定低頻振動就像物理治療的震波一樣，能幫助貓咪修復肌肉與骨骼，是牠們兼具社交與自我療癒的神奇能力。",
          'zh-CN': "猫咪发出呼噜声时，是靠着喉咙肌肉以每秒二十五到一百五十次的频率快速收缩震动形成的。这不仅是它们感到安全与满足时的沟通信号，科学家更发现，这种特定低频振动就像物理治疗的震波一样，能帮助猫咪修复肌肉与骨骼，是它们兼具社交与自我治愈的神奇能力。",
        },
        shortVerifyZh: {
          'zh-TW': "太棒了！貓咪利用喉嚨肌肉快速收縮發出低頻呼嚕聲，既能傳遞安心感又能自我療癒！",
          'zh-CN': "太棒了！猫咪利用喉咙肌肉快速收缩发出低频呼噜声，既能传递安心感又能自我治愈！",
        },
        answerEn:
          "Cats purr by rapidly vibrating their throat muscles, which not only signals safety and contentment to others but also helps their bodies heal tissues and bones.",
        keywordsEn: [
          { word: 'Vibrate', phonetic: '/ˈvaɪ.breɪt/', meaningZh: { 'zh-TW': '震動', 'zh-CN': '震动' } },
          { word: 'Heal', phonetic: '/hiːl/', meaningZh: { 'zh-TW': '癒合', 'zh-CN': '愈合' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '貓咪在吸氣與呼氣時都能透過喉部肌肉快速收縮發出 25–150 赫茲的低頻呼嚕聲。除了母貓與幼貓間的安全訊號外，研究指出 25–50 赫茲的頻率恰好有助於刺激骨骼密度維持與軟組織修復，因此呼嚕同時兼具溝通與自我療癒功能。',
          'zh-CN': '猫咪在吸气与呼气时都能通过喉部肌肉快速收缩发出 25–150 赫兹的低频呼噜声。除了母猫与幼猫间的安全信号外，研究指出 25–50 赫兹的频率恰好有助于刺激骨骼密度维持与软组织修复，因此呼噜同时兼具沟通与自我疗愈功能。',
        },
        shortVerifyZh: {
          'zh-TW': '滿分答案！25–50 赫茲的低頻呼嚕聲既傳遞安心訊號，也有助於自我修復。',
          'zh-CN': '满分答案！25–50 赫兹的低频呼噜声既传递安心信号，也有助于自我修复。',
        },
        answerEn:
          'Cats produce 25–150 Hz purrs while breathing in and out. Beyond signaling comfort, 25–50 Hz vibrations may promote bone strength and tissue repair.',
        keywordsEn: [
          { word: 'Frequency', phonetic: '/ˈfriː.kwən.si/', meaningZh: { 'zh-TW': '頻率', 'zh-CN': '频率' } },
          { word: 'Muscle', phonetic: '/ˈmʌs.əl/', meaningZh: { 'zh-TW': '肌肉', 'zh-CN': '肌肉' } },
        ],
      },
    },
    followUpIds: ['dog-wag-tail', 'why-sleep'],
    followUpPrompts: [
      { 'zh-TW': '小狗為什麼愛搖尾巴？', 'zh-CN': '小狗为什么爱摇尾巴？' },
      { 'zh-TW': '人為什麼每天都要睡覺？', 'zh-CN': '人为什么每天都要睡觉？' },
    ],
    illustrationKey: 'cat-purr',
    cityCount: 16,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 6 * DAY,
  },

  // 10. animals - birds-fly
  {
    id: 'birds-fly',
    theme: 'animals',
    questionZh: { 'zh-TW': '小鳥為什麼能在天空飛？', 'zh-CN': '小鸟为什么能在天空飞？' },
    questionEn: 'Why can birds fly in the sky?',
    aliases: ['鸟为什么会飞', '小鸟怎么飞起来的', '人为什么不能像小鸟一样飞'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "小鳥的翅膀像飛機機翼一樣。當牠們用力拍動翅膀時，空氣會從翅膀上方快速流過，把小鳥往上托起來，就像風箏被風吹到天空中一樣高高飛起。",
          'zh-CN': "小鸟的翅膀像飞机机翼一样。当它们用力拍动翅膀时，空气会从翅膀上方快速流过，把小鸟往上托起来，就像风筝被风吹到天空中一样高高飞起。",
        },
        shortVerifyZh: {
          'zh-TW': "我知道！翅膀像飛機一樣把空氣切開，產生往上的力量把小鳥托在空中！",
          'zh-CN': "我知道！翅膀像飞机一样把空气切开，产生往上的力量把小鸟托在空中！",
        },
        answerEn:
          "A bird's wings work like airplane wings, pushing against the air and creating an upward lift that carries them high into the sky.",
        keywordsEn: [
          { word: 'Wing', phonetic: '/wɪŋ/', meaningZh: { 'zh-TW': '翅膀', 'zh-CN': '翅膀' } },
          { word: 'Feather', phonetic: '/ˈfeð.ər/', meaningZh: { 'zh-TW': '羽毛', 'zh-CN': '羽毛' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "小鳥能在天空飛翔，是因為牠們擁有輕量的中空骨骼與強大胸肌。當翅膀拍動時，其特殊的彎曲翼型會讓上方空氣流速變快、氣壓變低，而下方氣壓較高，這種氣壓差就會產生向上的「升力」。這就像風吹過弧形的紙張會把紙張向上抬起一樣，配合翅膀揮動產生的前進推力，小鳥就能輕鬆翱翔天際。",
          'zh-CN': "小鸟能在天空飞翔，是因为它们拥有轻量的中空骨骼与强大胸肌。当翅膀拍动时，其特殊的弯曲翼型会让上方空气流速变快、气压变低，而下方气压较高，这种气压差就会产生向上的升力。这就像风吹过弧形的纸张会把纸张向上抬起一样，配合翅膀挥动产生的前进推力，小鸟就能轻松翱翔天际。",
        },
        shortVerifyZh: {
          'zh-TW': "太棒了！鳥類的特殊翼型製造了上下氣壓差產生升力，加上拍翅推力就能順利飛翔！",
          'zh-CN': "太棒了！鸟类的特殊翼型制造了上下气压差产生升力，加上拍翅推力就能顺利飞翔！",
        },
        answerEn:
          "Birds fly because their curved wings create lower air pressure on top and higher pressure below, generating lift while wing beats provide forward thrust.",
        keywordsEn: [
          { word: 'Lift', phonetic: '/lɪft/', meaningZh: { 'zh-TW': '升力', 'zh-CN': '升力' } },
          { word: 'Hollow', phonetic: '/ˈhɒl.oʊ/', meaningZh: { 'zh-TW': '中空的', 'zh-CN': '中空的' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '鳥類飛行結合了輕量化骨骼（含氣囊與中空骨小樑）、高效率單向呼吸系統，以及符合空氣動力學的翼型結構。翼面上方氣流流速快、氣壓低，下方氣壓較高，形成向上的氣動升力；拍動翼尖則提供向前的推力。',
          'zh-CN': '鸟类飞行结合了轻量化骨骼（含气囊与中空骨小梁）、高效率单向呼吸系统，以及符合空气动力学的翼型结构。翼面上方气流流速快、气压低，下方气压较高，形成向上的气动升力；拍动翼尖则提供向前的推力。',
        },
        shortVerifyZh: {
          'zh-TW': '完全正確！中空輕量骨骼與空氣動力學翼型產生的升力是飛行的關鍵。',
          'zh-CN': '完全正确！中空轻量骨骼与空气动力学翼型产生的升力是飞行的关键。',
        },
        answerEn:
          'Bird flight combines lightweight hollow bones, high-efficiency lungs, and airfoil-shaped wings that generate aerodynamic lift and forward thrust with each beat.',
        keywordsEn: [
          { word: 'Aerodynamic', phonetic: '/ˌeə.roʊ.daɪˈnæm.ɪk/', meaningZh: { 'zh-TW': '空氣動力學的', 'zh-CN': '空气动力学的' } },
          { word: 'Thrust', phonetic: '/θrʌst/', meaningZh: { 'zh-TW': '推力', 'zh-CN': '推力' } },
        ],
      },
    },
    followUpIds: ['airplane-fly', 'dinosaurs-extinct'],
    followUpPrompts: [
      { 'zh-TW': '那麼重的飛機為什麼能飛上天？', 'zh-CN': '那么重的飞机为什么能飞上天？' },
      { 'zh-TW': '恐龍為什麼會滅絕？', 'zh-CN': '恐龙为什么会灭绝？' },
    ],
    illustrationKey: 'birds-fly',
    cityCount: 13,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 6 * DAY,
  },

  // 11. space - moon-shapes
  {
    id: 'moon-shapes',
    theme: 'space',
    questionZh: { 'zh-TW': '月亮為什麼會變圓又變彎？', 'zh-CN': '月亮为什么会变圆又变弯？' },
    questionEn: 'Why does the moon change shape?',
    aliases: ['月亮为什么有时弯有时圆', '月亮怎么变香蕉了', '月亮为什么变瘦了'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "月亮本身不會變形，是因為太陽光照在它身上的位置每天都不一樣。這就像你拿手電筒去照一顆球，球轉到不同角度，你看到的亮光形狀就會跟著變哦！",
          'zh-CN': "月亮本身不会变形，是因为太阳光照在它身上的位置每天都不一样。这就像你拿手电筒去照一颗球，球转到不同角度，你看到的亮光形状就会跟着变哦！",
        },
        shortVerifyZh: {
          'zh-TW': "答對囉！就像手電筒照球一樣，因為角度不同，月亮看起來才會變圓又變彎！",
          'zh-CN': "答对啰！就像手电筒照球一样，因为角度不同，月亮看起来才会变圆又变弯！",
        },
        answerEn:
          "The moon does not change shape! We just see different parts of it lit by the sun as it moves around Earth, like a flashlight shining on a ball from different sides.",
        keywordsEn: [
          { word: 'Moon', phonetic: '/muːn/', meaningZh: { 'zh-TW': '月亮', 'zh-CN': '月亮' } },
          { word: 'Crescent', phonetic: '/ˈkres.ənt/', meaningZh: { 'zh-TW': '彎月', 'zh-CN': '弯月' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "月亮形狀變來變去，在天文學上叫做「月相」。月亮自己不會發光，它就像一面反射鏡，永遠只有半邊被太陽照亮。當月球繞著地球轉動時，我們在地球上看到這半顆亮球的角度每天都在改變。這就好像你站在檯燈旁邊看一顆轉動的蘋果，蘋果照亮的部分會隨著你的位置變多或變少，這就是月亮陰晴圓缺的真實原因。",
          'zh-CN': "月亮形状变来变去，在天文学上叫做“月相”。月亮自己不会发光，它就像一面反射镜，永远只有半边被太阳照亮。当月球绕着地球转动时，我们在地球上看到这半颗亮球的角度每天都在改变。这就好像你站在台灯旁边看一颗转动的苹果，苹果照亮的部分会随着你的位置变多或变少，这就是月亮阴晴圆缺的真实原因。",
        },
        shortVerifyZh: {
          'zh-TW': "太棒了！月亮像反光鏡，因為它繞著地球轉動，我們看它的角度改變，才有了各種形狀！",
          'zh-CN': "太棒了！月亮像反光镜，因为它绕着地球转动，我们看它的角度改变，才有了各种形状！",
        },
        answerEn:
          "The moon doesn't actually change shape. As it orbits Earth, the angle between the sun, moon, and Earth changes, showing us different amounts of the sunlit half.",
        keywordsEn: [
          { word: 'Orbit', phonetic: '/ˈɔːr.bɪt/', meaningZh: { 'zh-TW': '公轉軌道', 'zh-CN': '公转轨道' } },
          { word: 'Phase', phonetic: '/feɪz/', meaningZh: { 'zh-TW': '月相', 'zh-CN': '月相' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '太陽永遠照亮月球面向太陽的半球，但在地球觀測者視角中，日—地—月三者夾角隨朔望月週期（約 29.53 天）連續變化。當月球位於日地之間時為朔（新月），地球居於日月之間時為望（滿月），這套幾何投影變化便是月相。',
          'zh-CN': '太阳永远照亮月球面向太阳的半球，但在地球观测者视角中，日—地—月三者夹角随朔望月周期（约 29.53 天）连续变化。当月球位于日地之间时为朔（新月），地球居于日月之间时为望（满月），这套几何投影变化便是月相。',
        },
        shortVerifyZh: {
          'zh-TW': '完全正確！日地月相對夾角隨朔望月變化，使我們看到的受光面週期性盈虧。',
          'zh-CN': '完全正确！日地月相对夹角随朔望月变化，使我们看到的受光面周期性盈亏。',
        },
        answerEn:
          'Half of the moon is always lit by the sun, but as it completes a 29.53-day synodic orbit around Earth, our viewing angle changes, producing predictable lunar phases.',
        keywordsEn: [
          { word: 'Lunar phase', phonetic: '/ˈluː.nər feɪz/', meaningZh: { 'zh-TW': '月相', 'zh-CN': '月相' } },
          { word: 'Reflect', phonetic: '/rɪˈflekt/', meaningZh: { 'zh-TW': '反射', 'zh-CN': '反射' } },
        ],
      },
    },
    followUpIds: ['space-dark', 'stars-twinkle'],
    followUpPrompts: [
      { 'zh-TW': '宇宙為什麼是黑漆漆的？', 'zh-CN': '宇宙为什么是黑漆漆的？' },
      { 'zh-TW': '星星為什麼會一閃一閃的？', 'zh-CN': '星星为什么会一闪一闪的？' },
    ],
    illustrationKey: 'moon-shapes',
    cityCount: 22,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 5 * DAY,
  },

  // 12. space - space-dark
  {
    id: 'space-dark',
    theme: 'space',
    questionZh: { 'zh-TW': '宇宙為什麼是黑漆漆的？', 'zh-CN': '宇宙为什么是黑漆漆的？' },
    questionEn: 'Why is outer space dark?',
    aliases: ['太空为什么是黑的', '宇宙为什么没有蓝天', '外太空为啥黑黑的'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "因為宇宙裡空蕩蕩的，沒有像地球一樣多又濃的空氣來幫忙散播光線。這就像你在房間裡只開一小盞燈，沒打到東西的地方就會黑漆漆的。",
          'zh-CN': "因为宇宙里空荡荡的，没有像地球一样多又浓的空气来帮忙散播光线。这就像你在房间里只开一小盏灯，没打到东西的地方就会黑漆漆的一样。",
        },
        shortVerifyZh: {
          'zh-TW': "答對了！因為宇宙沒有空氣來散射光線，所以看出去就是黑漆漆的一片！",
          'zh-CN': "答对了！因为宇宙没有空气来散射光线，所以看出去就是黑漆漆的一片！",
        },
        answerEn:
          "Space is dark because there is no air to scatter light around. It is like turning on a tiny flashlight in a huge, empty dark room.",
        keywordsEn: [
          { word: 'Space', phonetic: '/speɪs/', meaningZh: { 'zh-TW': '太空', 'zh-CN': '太空' } },
          { word: 'Star', phonetic: '/stɑːr/', meaningZh: { 'zh-TW': '星星', 'zh-CN': '星星' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "宇宙看起來黑漆漆的，是因為太空裡幾乎沒有空氣和微粒來幫忙折射或散射光線，所以光不會像在地球天空那樣散開。此外，宇宙太大了，而且還在不斷膨脹，許多極遠恆星的光還沒來得及旅行到我們的眼睛裡。這就像你在超級巨大的黑森林裡，遠處只有幾支微弱的手電筒，光芒被大樹擋住或距離太遠，周圍看起來自然就是黑暗的。",
          'zh-CN': "宇宙看起来黑漆漆的，是因为太空里几乎没有空气和微粒来帮忙折射或散射光线，所以光不会像在地球天空那样散开。此外，宇宙太大了，而且还在不断膨胀，许多极远恒星的光还没来得及旅行到我们的眼睛里。这就好像你在超级巨大的黑森林里，远处只有几支微弱的手电筒，光芒被大树挡住或距离太远，周围看起来自然就是黑暗的。",
        },
        shortVerifyZh: {
          'zh-TW': "好厲害！因為太空沒有空氣散射光線，加上遠處星星的光還沒傳到，所以是一片黑暗！",
          'zh-CN': "好厉害！因为太空没有空气散射光线，加上远处星星的光还没传到，所以是一片黑暗！",
        },
        answerEn:
          "Space is dark because there is no air to scatter light, and the universe is so vast and expanding that light from many distant stars hasn't reached us yet.",
        keywordsEn: [
          { word: 'Vacuum', phonetic: '/ˈvæk.juːm/', meaningZh: { 'zh-TW': '真空', 'zh-CN': '真空' } },
          { word: 'Galaxy', phonetic: '/ˈɡæl.ək.si/', meaningZh: { 'zh-TW': '星系', 'zh-CN': '星系' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '在太空沒有大氣散射光線是一點；更深層的答案與著名的「奧伯斯佯謬」有關——宇宙並非無限古老，它約有 138 億年歷史，更遠恆星的光尚未抵達地球；同時宇宙正在膨脹，極遠星光因紅移轉為人眼看不見的紅外線與微波。',
          'zh-CN': '在太空没有大气散射光线是一点；更深层的答案与著名的“奥伯斯佯谬”有关——宇宙并非无限古老，它约有 138 亿年历史，更远恒星的光尚未抵达地球；同时宇宙正在膨胀，极远星光因红移转为人眼看不见的红外线与微波。',
        },
        shortVerifyZh: {
          'zh-TW': '太強了！除真空無散射外，宇宙年齡有限且正在膨脹紅移，這就是夜空黑暗的原因。',
          'zh-CN': '太强了！除真空无散射外，宇宙年龄有限且正在膨胀红移，这就是夜空黑暗的原因。',
        },
        answerEn:
          'Beyond lacking air to scatter light, Olbers’ paradox explains that our universe is finitely old (13.8 billion years) and expanding, redshifting distant starlight out of visible range.',
        keywordsEn: [
          { word: 'Universe', phonetic: '/ˈjuː.nɪ.vɜːrs/', meaningZh: { 'zh-TW': '宇宙', 'zh-CN': '宇宙' } },
          { word: 'Redshift', phonetic: '/ˈred.ʃɪft/', meaningZh: { 'zh-TW': '紅移', 'zh-CN': '红移' } },
        ],
      },
    },
    followUpIds: ['stars-twinkle', 'sky-blue', 'moon-shapes'],
    followUpPrompts: [
      { 'zh-TW': '星星為什麼會一閃一閃的？', 'zh-CN': '星星为什么会一闪一闪的？' },
      { 'zh-TW': '為什麼天空是藍色的？', 'zh-CN': '为什么天空是蓝色的？' },
    ],
    illustrationKey: 'space-dark',
    cityCount: 17,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 5 * DAY,
  },

  // 13. space - stars-twinkle
  {
    id: 'stars-twinkle',
    theme: 'space',
    questionZh: { 'zh-TW': '星星為什麼會一閃一閃的？', 'zh-CN': '星星为什么会一闪一闪的？' },
    questionEn: 'Why do stars twinkle?',
    aliases: ['小星星为什么眨眼睛', '星星为啥一闪一闪亮晶晶'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "星星會一閃一閃，是因為它們的光穿過地球外面厚厚又流動的空氣時被吹歪了。這就像你在游泳池底下，看水面上亮晶晶的燈泡，燈光就會扭曲晃動一樣。",
          'zh-CN': "星星会一闪一闪，是因为它们的光穿过地球外面厚厚又流动的空气时被吹歪了。这就像你在游泳池底下，看水面上亮晶晶的灯泡，灯光就会扭曲晃动一样。",
        },
        shortVerifyZh: {
          'zh-TW': "答對了！就像隔着晃動的水看東西一樣，星星的光被空氣折射，所以看起來在眨眼睛！",
          'zh-CN': "答对了！就像隔着晃动的水看东西一样，星星的光被空气折射，所以看起来在眨眼睛！",
        },
        answerEn:
          "Stars twinkle because their light bends as it passes through Earth's moving air, just like looking at a light through wavy water.",
        keywordsEn: [
          { word: 'Twinkle', phonetic: '/ˈtwɪŋ.kəl/', meaningZh: { 'zh-TW': '閃爍', 'zh-CN': '闪烁' } },
          { word: 'Night sky', phonetic: '/naɪt skaɪ/', meaningZh: { 'zh-TW': '夜空', 'zh-CN': '夜空' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "星星會一閃一閃，在科學上叫做「大氣閃爍」。遙遠的恆星看起來就像一個極小的光點，當這些星光經過地球外面厚厚且不斷流動的空氣層時，空氣的溫度和密度一直改變，會讓光線不斷向四處折射。這就好像你在大熱天看著被太陽曬到扭曲的柏油路，遠方的景物會糊成一團晃動，星星的光也是這樣被空氣晃動了。",
          'zh-CN': "星星会一闪一闪，在科学上叫做“大气闪烁”。遥远的恒星看起来就像一个极小的光点，当这些星光经过地球外面厚厚且不断流动的空气层时，空气的温度和密度一直改变，会让光线不断向四处折射。这就好像你在大热天看着被太阳晒到扭曲的柏油路，远方的景物会糊成一团晃动，星星的光也是这样被空气晃动了。",
        },
        shortVerifyZh: {
          'zh-TW': "太棒了！因為星光穿過流動又厚的大氣層被不斷折射，才會像在眨眼一樣一閃一閃！",
          'zh-CN': "太棒了！因为星光穿过流动又厚的大气层被不断折射，才会像在眨眼一样一闪一闪！",
        },
        answerEn:
          "Stars twinkle because their light is bent rapidly as it passes through Earth's turbulent atmosphere, making the light wobble and shift.",
        keywordsEn: [
          { word: 'Turbulence', phonetic: '/ˈtɜːr.bjə.ləns/', meaningZh: { 'zh-TW': '氣流擾動', 'zh-CN': '气流扰动' } },
          { word: 'Pinpoint', phonetic: '/ˈpɪn.pɔɪnt/', meaningZh: { 'zh-TW': '微光點', 'zh-CN': '微光点' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '天文學上稱為「大氣閃爍（Scintillation）」。恆星視角極小近似點光源，光線穿過密度與溫度起伏的大氣湍流時不斷發生隨機折射，造成亮度與色調抖動。這也是為什麼韋伯與哈伯太空望遠鏡要發射到軌道上避開大氣干擾。',
          'zh-CN': '天文学上称为“大气闪烁（Scintillation）”。恒星视角极小近似点光源，光线穿过密度与温度起伏的大气湍流时不断发生随机折射，造成亮度与色调抖动。这也是为什么韦伯与哈勃太空望远镜要发射到轨道上避开大气干扰。',
        },
        shortVerifyZh: {
          'zh-TW': '滿分！大氣湍流對點光源星光的隨機折射，就是天文上的「大氣閃爍」。',
          'zh-CN': '满分！大气湍流对点光源星光的随机折射，就是天文上的“大气闪烁”。',
        },
        answerEn:
          'Astronomers call this atmospheric scintillation: point-like starlight refracts through shifting pockets of atmospheric turbulence, which is why space telescopes orbit above Earth’s air.',
        keywordsEn: [
          { word: 'Telescope', phonetic: '/ˈtel.ɪ.skoʊp/', meaningZh: { 'zh-TW': '望遠鏡', 'zh-CN': '望远镜' } },
          { word: 'Scintillation', phonetic: '/ˌsɪn.tɪˈleɪ.ʃən/', meaningZh: { 'zh-TW': '大氣閃爍', 'zh-CN': '大气闪烁' } },
        ],
      },
    },
    followUpIds: ['space-dark', 'moon-shapes'],
    followUpPrompts: [
      { 'zh-TW': '宇宙為什麼是黑漆漆的？', 'zh-CN': '宇宙为什么是黑漆漆的？' },
      { 'zh-TW': '月亮為什麼會變圓又變彎？', 'zh-CN': '月亮为什么会变圆又变弯？' },
    ],
    illustrationKey: 'stars-twinkle',
    cityCount: 15,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 4 * DAY,
  },

  // 14. body - why-sleep
  {
    id: 'why-sleep',
    theme: 'body',
    questionZh: { 'zh-TW': '人為什麼每天都要睡覺？', 'zh-CN': '人为什么每天都要睡觉？' },
    questionEn: 'Why do we need to sleep every day?',
    aliases: ['我为什么要睡觉', '不想睡觉为什么要睡觉', '睡觉有什么用'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "人每天都要睡覺，是因為大腦和身體玩了一整天好累了，需要時間關機大掃除。這就像手機用久了要插電充飽電，身體才能把垃圾清理乾淨，明天才有力氣繼續玩！",
          'zh-CN': "人每天都要睡觉，是因为大脑和身体玩了一整天好累了，需要时间关机大扫除。这就像手机用久了要插电充饱电，身体才能把垃圾清理干净，明天才有力气继续玩！",
        },
        shortVerifyZh: {
          'zh-TW': "答對了！就像手機充電和大掃除一樣，睡覺可以幫身體清理垃圾、恢復力氣！",
          'zh-CN': "答对了！就像手机充电和大扫除一样，睡觉可以帮身体清理垃圾、恢复力气！",
        },
        answerEn:
          "We need to sleep so our brains and bodies can rest and clean up. It is like charging a phone overnight so it works well tomorrow.",
        keywordsEn: [
          { word: 'Sleep', phonetic: '/sliːp/', meaningZh: { 'zh-TW': '睡覺', 'zh-CN': '睡觉' } },
          { word: 'Grow', phonetic: '/ɡroʊ/', meaningZh: { 'zh-TW': '長高長大', 'zh-CN': '长高长大' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "人每天必須睡覺，是因為睡眠是身體和神經系統最重要的修復時間。當我們進入深層睡眠時，大腦內部的清潔系統會加速運作，把清醒時累積的廢物沖洗掉；同時，腦下垂體會分泌生長激素來修復肌肉與骨骼。這就好像工廠白天趕工生產，到了晚上必須停工清理垃圾並維修機器，這樣隔天才能維持最佳的運作狀態。",
          'zh-CN': "人每天必须睡觉，是因为睡眠是身体和神经系统最重要的修复时间。当我们进入深层睡眠时，大脑内部的清洁系统会加速运作，把清醒时积累的废物冲洗掉；同时，脑下垂体会分泌生长激素来修复肌肉与骨骼。这就好像工厂白天赶工生产，到了晚上必须停工清理垃圾并维修机器，这样隔天才能维持最佳的运作状态。",
        },
        shortVerifyZh: {
          'zh-TW': "好聰明！睡眠就像工廠夜間大掃除和檢修機器，能幫我們清除大腦廢物、修復身體！",
          'zh-CN': "好聪明！睡眠就像工厂夜间大扫除和检修机器，能帮我们清除大脑废物、修复身体！",
        },
        answerEn:
          "Sleep is when our brain cleans out daily waste and our body repairs tissues, acting just like a nightly maintenance shift for a factory.",
        keywordsEn: [
          { word: 'Memory', phonetic: '/ˈmem.ər.i/', meaningZh: { 'zh-TW': '記憶', 'zh-CN': '记忆' } },
          { word: 'Recharge', phonetic: '/ˌriːˈtʃɑːrdʒ/', meaningZh: { 'zh-TW': '充電恢復', 'zh-CN': '充电恢复' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '睡眠對神經系統與免疫系統至關重要。在非快速動眼期（NREM），大腦的類淋巴系統會加速沖走清醒時累積的代謝廢物，同時腦垂體分泌生長激素修復組織；在快速動眼期（REM），大腦則整合記憶與情緒調節。',
          'zh-CN': '睡眠对神经系统与免疫系统至关重要。在非快速动眼期（NREM），大脑的类淋巴系统会加速冲走清醒时累积的代谢废物，同时脑垂体分泌生长激素修复组织；在快速动眼期（REM），大脑则整合记忆与情绪调节。',
        },
        shortVerifyZh: {
          'zh-TW': '超專業！睡眠結合 NREM 排毒修復與 REM 記憶整合，是身體不可或缺的保養期。',
          'zh-CN': '超专业！睡眠结合 NREM 排毒修复与 REM 记忆整合，是身体不可或缺的保养期。',
        },
        answerEn:
          'Sleep cycles through NREM—when the glymphatic system clears brain waste and growth hormone repairs tissues—and REM, which consolidates memories and regulates emotions.',
        keywordsEn: [
          { word: 'Brain', phonetic: '/breɪn/', meaningZh: { 'zh-TW': '大腦', 'zh-CN': '大脑' } },
          { word: 'Hormone', phonetic: '/ˈhɔːr.moʊn/', meaningZh: { 'zh-TW': '激素', 'zh-CN': '激素' } },
        ],
      },
    },
    followUpIds: ['why-yawn', 'monster-under-bed'],
    followUpPrompts: [
      { 'zh-TW': '為什麼打哈欠會傳染？', 'zh-CN': '为什么打哈欠会传染？' },
      { 'zh-TW': '床底下真的會有怪獸嗎？', 'zh-CN': '床底下真的会有怪兽吗？' },
    ],
    illustrationKey: 'why-sleep',
    cityCount: 25,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 4 * DAY,
  },

  // 15. body - why-hiccup
  {
    id: 'why-hiccup',
    theme: 'body',
    questionZh: { 'zh-TW': '人為什麼會一直打嗝？', 'zh-CN': '人为什么会一直打嗝？' },
    questionEn: 'Why do we get hiccups?',
    aliases: ['为什么会打嗝', '打嗝怎么停下来', '肚子为什么嗝嗝叫'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "人會打嗝，是因為肚子裡一條管子突然抽筋了一下，把空氣猛力吸進去。這就好像橡皮筋被不小心拉了一下又突然彈回來，讓空氣發出了聲音！",
          'zh-CN': "人会打嗝，是因为肚子里面的一条管子突然抽筋了一下，把空气猛力吸进去。这就好像橡皮筋被不小心拉了一下又突然弹回来，让空气发出了声音！",
        },
        shortVerifyZh: {
          'zh-TW': "答對囉！就像橡皮筋突然彈動一樣，因為呼吸的肌肉抽筋了，才會發出打嗝的聲音！",
          'zh-CN': "答对啰！就像橡皮筋突然弹动一样，因为呼吸的肌肉抽筋了，才会发出打嗝的声音！",
        },
        answerEn:
          "We hiccup when a muscle in our chest spasms and pulls air in fast, just like a rubber band suddenly snapping and making a sound.",
        keywordsEn: [
          { word: 'Hiccup', phonetic: '/ˈhɪk.ʌp/', meaningZh: { 'zh-TW': '打嗝', 'zh-CN': '打嗝' } },
          { word: 'Breathe', phonetic: '/briːð/', meaningZh: { 'zh-TW': '呼吸', 'zh-CN': '呼吸' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "人會打嗝，是因為控制呼吸的一塊重要肌肉「橫膈膜」受到刺激而產生了抽筋。當橫膈膜突然不自主地收縮，會讓氣體快速吸進肺部，這時喉嚨裡的聲帶會瞬間緊緊關閉，氣流撞擊到緊閉的聲帶，就發出了「嗝」的清脆聲音。這就好像吹氣球時氣球口突然被勒緊，空氣衝出來時發出震動一樣。",
          'zh-CN': "人会打嗝，是因为控制呼吸的一块重要肌肉“横膈膜”受到刺激而产生了抽筋。当横膈膜突然不自主地收缩，会让气体快速吸进肺部，这时喉咙里的声带会瞬间紧紧关闭，气流撞击到紧闭的声带，就发出了“嗝”的清脆声音。这就好像吹气球时气球口突然被勒紧，空气冲出来时发出震动一样。",
        },
        shortVerifyZh: {
          'zh-TW': "太棒了！因為橫膈膜肌肉抽筋，讓氣流撞擊瞬間關閉的聲帶，才會發出打嗝的聲音！",
          'zh-CN': "太棒了！因为横膈膜肌肉抽筋，让气流撞击瞬间关闭的声带，才会发出打嗝的声音！",
        },
        answerEn:
          "Hiccups happen when your diaphragm muscle spasms, causing a sudden intake of air that hits your closed vocal cords and makes a sound.",
        keywordsEn: [
          { word: 'Diaphragm', phonetic: '/ˈdaɪ.ə.fræm/', meaningZh: { 'zh-TW': '橫膈膜', 'zh-CN': '横膈膜' } },
          { word: 'Vocal cords', phonetic: '/ˈvoʊ.kəl kɔːrdz/', meaningZh: { 'zh-TW': '聲帶', 'zh-CN': '声带' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '打嗝在醫學上稱為「呃逆（Singultus）」。當支配橫膈膜的膈神經受胃部膨脹、溫度變化或情緒波動刺激時，橫膈膜會產生不自主的陣發性痙攣，導致氣流急促吸入，緊接著聲門突然閉合，氣流撞擊閉合的聲帶便發出清脆的嗝聲。',
          'zh-CN': '打嗝在医学上称为“呃逆（Singultus）”。当支配横膈膜的膈神经受胃部膨胀、温度变化或情绪波动刺激时，横膈膜会产生不自主的阵发性痉挛，导致气流急促吸入，紧接着声门突然闭合，气流撞击闭合的声带便发出清脆的嗝声。',
        },
        shortVerifyZh: {
          'zh-TW': '超標準！膈神經受刺激引發橫膈膜痙攣，伴隨聲門瞬間閉合而發出嗝聲。',
          'zh-CN': '超标准！膈神经受刺激引发横膈膜痉挛，伴随声门瞬间闭合而发出嗝声。',
        },
        answerEn:
          'Hiccups happen when an irritated phrenic nerve triggers involuntary spasms of the diaphragm, drawing air in suddenly right before the glottis snaps closed.',
        keywordsEn: [
          { word: 'Spasm', phonetic: '/ˈspæz.əm/', meaningZh: { 'zh-TW': '痙攣抽動', 'zh-CN': '痉挛抽动' } },
          { word: 'Nerve', phonetic: '/nɜːrv/', meaningZh: { 'zh-TW': '神經', 'zh-CN': '神经' } },
        ],
      },
    },
    followUpIds: ['why-yawn', 'too-much-sugar'],
    followUpPrompts: [
      { 'zh-TW': '為什麼打哈欠會傳染？', 'zh-CN': '为什么打哈欠会传染？' },
      { 'zh-TW': '為什麼不能吃太多糖果？', 'zh-CN': '为什么不能吃太多糖果？' },
    ],
    illustrationKey: 'why-hiccup',
    cityCount: 12,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 4 * DAY,
  },

  // 16. body - too-much-sugar
  {
    id: 'too-much-sugar',
    theme: 'body',
    questionZh: { 'zh-TW': '為什麼不能吃太多糖果？', 'zh-CN': '为什么不能吃太多糖果？' },
    questionEn: 'Why shouldn’t we eat too much candy?',
    aliases: ['为什么不能吃糖', '吃糖为什么会蛀牙', '糖果吃多了会怎样'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "糖果吃太多會在嘴巴裡留下甜甜的黏液，就像嘴巴裡開了一座細菌工廠，把糖果變成酸酸的液體，侵蝕牙齒外面的硬殼。這就像拿酸水滴在貝殼上一樣，會讓牙齒受傷破洞喔！",
          'zh-CN': "糖果吃太多會在嘴巴裡留下甜甜的黏液，就像嘴巴裡開了一座細菌工廠，把糖果變成酸酸的液體，侵蝕牙齒外面的硬殼。這就像拿酸水滴在貝殼上一樣，會讓牙齒受傷破洞喔！",
        },
        shortVerifyZh: {
          'zh-TW': "對呀！就像細菌會咬壞牙齒外殼一樣，所以吃完糖要記得刷牙漱口喔！",
          'zh-CN': "对呀！就像细菌会咬坏牙齿外壳一样，所以吃完糖要记得刷牙漱口喔！",
        },
        answerEn:
          "Eating too much candy leaves sweet stuff that bacteria turn into acid, which can make holes in your teeth just like acid dripping on a shell.",
        keywordsEn: [
          { word: 'Tooth', phonetic: '/tuːθ/', meaningZh: { 'zh-TW': '牙齒', 'zh-CN': '牙齿' } },
          { word: 'Sugar', phonetic: '/ˈʃʊɡ.ər/', meaningZh: { 'zh-TW': '糖分', 'zh-CN': '糖分' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "過量糖分會被口腔內的細菌分解成乳酸，讓牙齒表面的琺瑯質因為酸性環境而流失礦物質，形成蛀牙。這就像拿砂紙不斷摩擦玻璃，時間久了就會留下刮痕與破洞。此外，身體的血糖也會快速上下震盪，增加代謝負擔，因此吃完一定要徹底潔牙。",
          'zh-CN': "过量糖分会被口腔内的细菌分解成乳酸，让牙齿表面的牙釉质因为酸性环境而流失矿物质，形成蛀牙。这就像拿砂纸不断摩擦玻璃，时间久了就会留下刮痕与破洞。此外，身体的血糖也会快速上下震荡，增加代谢负担，因此吃完一定要彻底洁牙。",
        },
        shortVerifyZh: {
          'zh-TW': "答對了！細菌吃糖會產生酸液腐蝕琺瑯質，所以我們吃完甜食要認真刷牙保護牙齒。",
          'zh-CN': "答对了！细菌吃糖会产生酸液腐蚀牙釉质，所以我们吃完甜食要认真刷牙保护牙齿。",
        },
        answerEn:
          "Sugar is broken down by mouth bacteria into acid, dissolving the enamel protective layer of your teeth just like acid wearing away stone.",
        keywordsEn: [
          { word: 'Cavity', phonetic: '/ˈkæv.ə.ti/', meaningZh: { 'zh-TW': '蛀牙', 'zh-CN': '蛀牙' } },
          { word: 'Enamel', phonetic: '/ɪˈnæm.əl/', meaningZh: { 'zh-TW': '琺瑯質', 'zh-CN': '牙釉质' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '過量游離糖首先會被口腔內的變形鏈球菌代謝成乳酸，使牙菌斑 pH 值下降，導致牙齒琺瑯質脫礦形成齲齒；其次會刺激胰島素急劇分泌、造成血糖震盪，長期過量還會增加肥胖與代謝負擔，因此適量享用與飯後潔牙很重要。',
          'zh-CN': '过量游离糖首先会被口腔内的变形链球菌代谢成乳酸，使牙菌斑 pH 值下降，导致牙齿牙釉质脱矿形成龋齿；其次会刺激胰岛素急剧分泌、造成血糖震荡，长期过量还会增加肥胖与代谢负担，因此适量享用与饭后洁牙很重要。',
        },
        shortVerifyZh: {
          'zh-TW': '精準無比！口腔細菌產酸使琺瑯質脫礦造成齲齒，同時過量糖分會引起血糖震盪。',
          'zh-CN': '精准无比！口腔细菌产酸使牙釉质脱矿造成龋齿，同时过量糖分会引起血糖震荡。',
        },
        answerEn:
          'Oral bacteria ferment free sugars into acid that demineralizes tooth enamel into cavities, while excess sugar spikes blood glucose and crowds out essential nutrients.',
        keywordsEn: [
          { word: 'Bacteria', phonetic: '/bækˈtɪə.ri.ə/', meaningZh: { 'zh-TW': '細菌', 'zh-CN': '细菌' } },
          { word: 'Nutrient', phonetic: '/ˈnjuː.tri.ənt/', meaningZh: { 'zh-TW': '營養素', 'zh-CN': '营养素' } },
        ],
      },
    },
    followUpIds: ['why-sleep', 'ice-cream-melt'],
    followUpPrompts: [
      { 'zh-TW': '人為什麼每天都要睡覺？', 'zh-CN': '人为什么每天都要睡觉？' },
      { 'zh-TW': '冰淇淋為什麼會融化？', 'zh-CN': '冰淇淋为什么会融化？' },
    ],
    illustrationKey: 'too-much-sugar',
    cityCount: 20,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 3 * DAY,
  },

  // 17. body - why-yawn
  {
    id: 'why-yawn',
    theme: 'body',
    questionZh: { 'zh-TW': '為什麼打哈欠會傳染？', 'zh-CN': '为什么打哈欠会传染？' },
    questionEn: 'Why are yawns contagious?',
    aliases: ['别人打哈欠我也会打', '为什么看别人打哈欠我也困'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "當我們看到別人打哈欠時，大腦裡面的模仿小雷達就會自動接收訊號跟著做。這就像好朋友一起笑一樣，大腦在互相打招呼，提醒彼此現在要一起放鬆或準備休息囉！",
          'zh-CN': "当我们看到别人打哈欠时，大脑里面的模仿小雷达就会自动接收信号跟着做。这就像好朋友一起笑一样，大脑在互相打招呼，提醒彼此现在要一起放松或准备休息啰！",
        },
        shortVerifyZh: {
          'zh-TW': "沒錯！大腦的模仿雷達接收到信號，就會忍不住跟著打哈欠，真的會傳染呢！",
          'zh-CN': "没错！大脑的模仿雷达接收到信号，就会忍不住跟着打哈欠，真的会传染呢！",
        },
        answerEn:
          "Your brain has special mirror cells that copy what others do, so when you see someone yawn, your brain automatically copies them.",
        keywordsEn: [
          { word: 'Yawn', phonetic: '/jɔːn/', meaningZh: { 'zh-TW': '打哈欠', 'zh-CN': '打哈欠' } },
          { word: 'Mirror', phonetic: '/ˈmɪr.ər/', meaningZh: { 'zh-TW': '鏡子', 'zh-CN': '镜子' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "打哈欠會傳染是因為大腦中的「鏡像神經元」在運作。當我們看到或聽到別人打哈欠時，大腦會自動模擬對方的動作與感受，這在演化上能幫助群體成員同步作息與警覺狀態。這就像樂隊裡只要有一個人開始放慢節奏，其他人也會跟著調整步伐一樣。",
          'zh-CN': "打哈欠会传染是因为大脑中的“镜像神经元”在运作。当我们看到或听到别人打哈欠时，大脑会自动模拟对方的动作与感受，这在演化上能帮助群体成员同步作息与警觉状态。这就像乐队里只要有一个人开始放慢节奏，其他人也会跟着调整步伐一样。",
        },
        shortVerifyZh: {
          'zh-TW': "太棒了！是大腦的鏡像神經元在同步大家的狀態，所以看到別人打哈欠自己也會想打。",
          'zh-CN': "太棒了！是大脑的镜像神经元在同步大家的状态，所以看到别人打哈欠自己也会想打。",
        },
        answerEn:
          "Contagious yawns happen because brain mirror neurons automatically simulate the actions we see, helping groups synchronize their rest times.",
        keywordsEn: [
          { word: 'Empathy', phonetic: '/ˈem.pə.θi/', meaningZh: { 'zh-TW': '同理心', 'zh-CN': '同理心' } },
          { word: 'Contagious', phonetic: '/kənˈteɪ.dʒəs/', meaningZh: { 'zh-TW': '會傳染的', 'zh-CN': '会传染的' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '傳染性打哈欠與大腦的鏡像神經元系統及社會共情能力密切相關。研究顯示，人對家人與好友的哈欠傳染率遠高於陌生人；演化心理學推測，這可能幫助遠古群體同步警覺度與作息節奏，使整個族群步調一致。',
          'zh-CN': '传染性打哈欠与大脑的镜像神经元系统及社会共情能力密切相关。研究显示，人对家人与好友的哈欠传染率远高于陌生人；演化心理学推测，这可能帮助远古群体同步警觉度与作息节奏，使整个族群步调一致。',
        },
        shortVerifyZh: {
          'zh-TW': '滿分！這和大腦鏡像神經元、同理心以及群體節律同步有關。',
          'zh-CN': '满分！这和大脑镜像神经元、同理心以及群体节律同步有关。',
        },
        answerEn:
          'Contagious yawning involves mirror neuron networks and social empathy. It occurs more often with loved ones and may have evolved to synchronize group alertness and rest.',
        keywordsEn: [
          { word: 'Neuron', phonetic: '/ˈnjʊə.rɒn/', meaningZh: { 'zh-TW': '神經元', 'zh-CN': '神经元' } },
          { word: 'Synchronize', phonetic: '/ˈsɪŋ.krə.naɪz/', meaningZh: { 'zh-TW': '同步', 'zh-CN': '同步' } },
        ],
      },
    },
    followUpIds: ['why-sleep', 'dog-wag-tail'],
    followUpPrompts: [
      { 'zh-TW': '人為什麼每天都要睡覺？', 'zh-CN': '人为什么每天都要睡觉？' },
      { 'zh-TW': '小狗為什麼愛搖尾巴？', 'zh-CN': '小狗为什么爱摇尾巴？' },
    ],
    illustrationKey: 'why-yawn',
    cityCount: 10,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 3 * DAY,
  },

  // 18. life - airplane-fly
  {
    id: 'airplane-fly',
    theme: 'life',
    questionZh: { 'zh-TW': '那麼重的飛機為什麼能飛上天？', 'zh-CN': '那么重的飞机为什么能飞上天？' },
    questionEn: 'How can heavy airplanes fly?',
    aliases: ['飞机为什么会飞', '大铁鸟怎么飞上天的', '飞机那么重为啥不掉下来'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "飛機有大大的翅膀和強力的引擎。當引擎像風扇一樣用力把飛機往前推時，空氣從翅膀上下流過，把飛機往上托起來。這就像你把手伸出車窗外，手掌微翹時風就會把手往上抬一樣！",
          'zh-CN': "飞机有大大的翅膀和强力的引擎。当引擎像风扇一样用力把飞机往前推时，空气从翅膀上下流过，把飞机往上托起来。这就像你把手伸出车窗外，手掌微翘时风就会把手往上抬一样！",
        },
        shortVerifyZh: {
          'zh-TW': "答對囉！引擎往前衝，風流過翅膀產生往上的力量，就把重重的飛機托上天空了！",
          'zh-CN': "答对啰！引擎往前冲，风流过翅膀产生往上的力量，就把重重的飞机托上天空了！",
        },
        answerEn:
          "Engines push the plane forward, and fast air flowing over its wings creates an upward push, lifting the heavy plane into the sky.",
        keywordsEn: [
          { word: 'Airplane', phonetic: '/ˈeə.pleɪn/', meaningZh: { 'zh-TW': '飛機', 'zh-CN': '飞机' } },
          { word: 'Engine', phonetic: '/ˈen.dʒɪn/', meaningZh: { 'zh-TW': '引擎', 'zh-CN': '引擎' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "飛機能飛是因為引擎提供向前推力，讓空氣高速流過特殊形狀的機翼。根據流體力學，翼面上下產生了壓力差，加上機翼將氣流向下推開的反作用力，共同產生了強大的「升力」。這就像把湯匙背面靠近水龍頭時，流水會把湯匙往水流方向吸過去一樣的道理。",
          'zh-CN': "飞机能飞是因为引擎提供向前推力，让空气高速流通过特殊形状的机翼。根据流体力学，翼面上下产生了压力差，加上机翼将气流向下推开的反作用力，共同产生了强大的“升力”。这就像把汤匙背面靠近水龙头时，流水会把汤匙往水流方向吸过去一样的道理。",
        },
        shortVerifyZh: {
          'zh-TW': "好聰明！靠著引擎推力與機翼產生的上下壓力差與升力，飛機就能克服重力飛上天。",
          'zh-CN': "好聪明！靠着引擎推力和机翼产生的上下压力差与升力，飞机就能克服重力飞上天。",
        },
        answerEn:
          "Airplanes fly because forward thrust and special wing shapes create an upward lift force that overcomes gravity.",
        keywordsEn: [
          { word: 'Pressure', phonetic: '/ˈpreʃ.ər/', meaningZh: { 'zh-TW': '壓力', 'zh-CN': '压力' } },
          { word: 'Airfoil', phonetic: '/ˈeə.fɔɪl/', meaningZh: { 'zh-TW': '翼型', 'zh-CN': '翼型' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '飛機飛行靠四種力平衡：推力、阻力、重力與升力。發動機提供向前推力，高速氣流掠過帶攻角的翼型機翼時，結合白努利效應（翼面上下壓差）與牛頓第三定律（機翼將氣流向下偏折獲得反作用力），產生足以抗衡數百噸重力的升力。',
          'zh-CN': '飞机飞行靠四种力平衡：推力、阻力、重力与升力。发动机提供向前推力，高速气流掠过带攻角的翼型机翼时，结合伯努利效应（翼面上下压差）与牛顿第三定律（机翼将气流向下偏折获得反作用力），产生足以抗衡数百吨重力的升力。',
        },
        shortVerifyZh: {
          'zh-TW': '太專業了！白努利壓差效應與牛頓反作用力共同產生升力，克服飛機重力。',
          'zh-CN': '太专业了！伯努利压差效应与牛顿反作用力共同产生升力，克服飞机重力。',
        },
        answerEn:
          'Flight balances thrust, drag, weight, and lift. Angled airfoil wings deflect air downward and create lower pressure above, generating lift strong enough for hundreds of tons.',
        keywordsEn: [
          { word: 'Lift force', phonetic: '/lɪft fɔːrs/', meaningZh: { 'zh-TW': '升力', 'zh-CN': '升力' } },
          { word: 'Drag', phonetic: '/dræɡ/', meaningZh: { 'zh-TW': '空氣阻力', 'zh-CN': '空气阻力' } },
        ],
      },
    },
    followUpIds: ['birds-fly', 'clouds-float'],
    followUpPrompts: [
      { 'zh-TW': '小鳥為什麼能在天空飛？', 'zh-CN': '小鸟为什么能在天空飞？' },
      { 'zh-TW': '為什麼雲朵不會掉下來？', 'zh-CN': '为什么云朵不会掉下来？' },
    ],
    illustrationKey: 'airplane-fly',
    cityCount: 19,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 3 * DAY,
  },

  // 19. life - ice-cream-melt
  {
    id: 'ice-cream-melt',
    theme: 'life',
    questionZh: { 'zh-TW': '冰淇淋為什麼會融化？', 'zh-CN': '冰淇淋为什么会融化？' },
    questionEn: 'Why does ice cream melt?',
    aliases: ['雪糕为什么会化掉', '冰棒为啥变水了', '霜淇淋為什麼會融化'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "冰淇淋冰冰涼涼的固體是因為裡面結了冰。當室溫的熱空氣碰到它時，熱能會跑進冰淇淋裡面，把冰晶和奶油融化成水。這就像冰塊放在桌上一樣，熱空氣一靠近它就變成水了！",
          'zh-CN': "冰淇淋冰冰凉凉的固体是因为里面结了冰。当室温的热空气碰到它时，热能会跑进冰淇淋里面，把冰晶和奶油融化成水。这就像冰块放在桌上一样，热空气一靠近它就变成水了！",
        },
        shortVerifyZh: {
          'zh-TW': "答對了！室溫的熱量跑進冰淇淋把結冰打破，所以它就變成黏糊糊的液體囉！",
          'zh-CN': "答对了！室温的热量跑进冰淇淋把结冰打破，所以它就变成黏糊糊的液体啰！",
        },
        answerEn:
          "Room heat transfers into the cold ice cream, breaking apart its frozen structure and turning it from a solid into liquid.",
        keywordsEn: [
          { word: 'Ice cream', phonetic: '/ˈaɪs kriːm/', meaningZh: { 'zh-TW': '冰淇淋', 'zh-CN': '冰淇淋' } },
          { word: 'Melt', phonetic: '/melt/', meaningZh: { 'zh-TW': '融化', 'zh-CN': '融化' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "冰淇淋會融化是因為環境中的熱能透過傳導與對流進入冰淇淋中。當溫度高於熔點時，熱能會破壞原本把水分子和乳脂緊緊抓在一起的結晶結構，讓物質從固態變成液態。這就像用太陽光照射冰塊，熱能把冰塊晶格融化成水流出來一樣。",
          'zh-CN': "冰淇淋会融化是因为环境中的热能透过传导与对流进入冰淇淋中。当温度高于熔点时，热能会破坏原本把水分子和乳脂紧紧抓在一起的结晶结构，让物质从固态变成液态。这就像用太阳光照射冰块，热能把冰块晶格融化成水流出来一样。",
        },
        shortVerifyZh: {
          'zh-TW': "完全正確！外部熱能打破了冰晶與乳脂的固體結構，使冰淇淋從固態變成液態。",
          'zh-CN': "完全正确！外部热能打破了冰晶与乳脂的固体结构，使冰淇淋从固态变成液体。",
        },
        answerEn:
          "Heat from the room transfers into the ice cream, breaking its frozen crystal bonds and causing it to melt into a liquid.",
        keywordsEn: [
          { word: 'Solid', phonetic: '/ˈsɒl.ɪd/', meaningZh: { 'zh-TW': '固體', 'zh-CN': '固体' } },
          { word: 'Liquid', phonetic: '/ˈlɪk.wɪd/', meaningZh: { 'zh-TW': '液體', 'zh-CN': '液体' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '這是熱傳導與相變（Phase Change）的結果。冰淇淋含有大量糖分，其熔點略低於純水的 0°C。暴露在室溫中時，環境熱能透過傳導與對流輸入，打破冰晶格的氫鍵與乳脂結晶結構，使物質從固相轉變為液相。',
          'zh-CN': '这是热传导与相变（Phase Change）的结果。冰淇淋含有大量糖分，其熔点略低于纯水的 0°C。暴露在室温中时，环境热能通过传导与对流输入，打破冰晶格的氢键与乳脂结晶结构，使物质从固相转变为液相。',
        },
        shortVerifyZh: {
          'zh-TW': '太準確了！環境熱能傳遞使冰晶與乳脂吸熱發生固液相變。',
          'zh-CN': '太准确了！环境热能传递使冰晶与乳脂吸热发生固液相变。',
        },
        answerEn:
          'Melting is a phase change driven by heat transfer. Room-temperature heat breaks the ice crystal lattice and milk-fat bonds, turning the frozen emulsion into liquid.',
        keywordsEn: [
          { word: 'Heat transfer', phonetic: '/hiːt ˈtræns.fɜːr/', meaningZh: { 'zh-TW': '熱傳遞', 'zh-CN': '热传递' } },
          { word: 'Phase change', phonetic: '/feɪz tʃeɪndʒ/', meaningZh: { 'zh-TW': '相變', 'zh-CN': '相变' } },
        ],
      },
    },
    followUpIds: ['winter-snow', 'too-much-sugar'],
    followUpPrompts: [
      { 'zh-TW': '為什麼冬天會下雪？', 'zh-CN': '为什么冬天会下雪？' },
      { 'zh-TW': '為什麼不能吃太多糖果？', 'zh-CN': '为什么不能吃太多糖果？' },
    ],
    illustrationKey: 'ice-cream-melt',
    cityCount: 14,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 2 * DAY,
  },

  // 20. life - sunset-red
  {
    id: 'sunset-red',
    theme: 'life',
    questionZh: { 'zh-TW': '為什麼傍晚的晚霞是紅色的？', 'zh-CN': '为什么傍晚的晚霞是红色的？' },
    questionEn: 'Why are sunsets red and orange?',
    aliases: ['夕阳为什么是红的', '太阳下山为什么变红了', '火烧云为什么是红色的'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "傍晚時太陽光要穿過厚厚的大氣層才能到我們的眼睛。藍色的光在半路被空氣撞散了，只剩下紅橘色的光可以穿透過來。這就像手電筒照著灑滿麵粉的空氣，只有紅色的光線能直直穿過去一樣！",
          'zh-CN': "傍晚时太阳光要穿过厚厚的大气层才能到我们的眼睛。蓝色的光在半路被空气撞散了，只剩下红橘色的光可以穿透过来。这就像手电筒照着洒满面粉的空气，只有红色的光线能直直穿过去一样！",
        },
        shortVerifyZh: {
          'zh-TW': "答對囉！藍光在長途旅行中被撞散了，所以我們只看到紅橘色的晚霞！",
          'zh-CN': "答对啰！蓝光在长途旅行中被撞散了，所以我们只看到红橘色的晚霞！",
        },
        answerEn:
          "At sunset, sunlight travels through thick air, scattering away blue light and leaving only red and orange light to reach our eyes.",
        keywordsEn: [
          { word: 'Sunset', phonetic: '/ˈsʌn.set/', meaningZh: { 'zh-TW': '日落晚霞', 'zh-CN': '日落晚霞' } },
          { word: 'Orange', phonetic: '/ˈɒr.ɪndʒ/', meaningZh: { 'zh-TW': '橘色', 'zh-CN': '橘色' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "傍晚時太陽位置很低，光線必須穿越比中午長很多的大氣距離。波長較短的藍光和紫光在途中被空氣中的氣體分子撞擊而強烈散射掉了，只有波長較長的紅光和橙光能穿透大氣抵達眼睛。這就像把白光穿過充滿微粒的水霧，短波長的光會四處散開，長波長的光則穿透而過。",
          'zh-CN': "傍晚时太阳位置很低，光线必须穿越比中午长很多的大气距离。波长较短的蓝光和紫光在途中被空气中的气体分子撞击而强烈散射掉了，只有波长较长的红光和橙光能穿透大气抵达眼睛。这就像把白光穿过充满微粒的水雾，短波长的光会四处散开，长波长的光则穿透而过。",
        },
        shortVerifyZh: {
          'zh-TW': "太棒了！因為光線在大氣中走了很遠，藍光被散射掉，留下紅橙色的光形成了晚霞。",
          'zh-CN': "太棒了！因为光线在大气中走了很远，蓝光被散射掉，留下红橙色的光形成了晚霞。",
        },
        answerEn:
          "Sunset light travels a much longer path through the atmosphere; shorter blue wavelengths scatter away, leaving only red and orange.",
        keywordsEn: [
          { word: 'Horizon', phonetic: '/həˈraɪ.zən/', meaningZh: { 'zh-TW': '地平線', 'zh-CN': '地平线' } },
          { word: 'Glow', phonetic: '/ɡloʊ/', meaningZh: { 'zh-TW': '霞光', 'zh-CN': '霞光' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '日出與日落時太陽高度角極低，光線穿越大氣的光程遠大於正午。經由長距離瑞利散射後，可見光譜中的短波藍紫光嚴重衰減，剩餘長波紅橙光佔主導，再經由低空雲層與氣溶膠反射，便形成壯麗的紅霞。',
          'zh-CN': '日出与日落时太阳高度角极低，光线穿越大气的光程远大于正午。经由长距离瑞利散射后，可见光谱中的短波蓝紫光严重衰减，剩余长波红橙光占主导，再经由低空云层与气溶胶反射，便形成壮丽的红霞。',
        },
        shortVerifyZh: {
          'zh-TW': '超讚！低太陽高度角增加大氣光程，短波衰減後由長波紅橙光主導晚霞色彩。',
          'zh-CN': '超赞！低太阳高度角增加大气光程，短波衰减后由长波红橙光主导晚霞色彩。',
        },
        answerEn:
          'At low solar angles, sunlight traverses a much longer atmospheric path. Rayleigh scattering depletes short blue wavelengths, leaving long red-orange wavelengths to illuminate clouds.',
        keywordsEn: [
          { word: 'Path length', phonetic: '/pɑːθ leŋθ/', meaningZh: { 'zh-TW': '光程長度', 'zh-CN': '光程长度' } },
          { word: 'Twilight', phonetic: '/ˈtwaɪ.laɪt/', meaningZh: { 'zh-TW': '暮光', 'zh-CN': '暮光' } },
        ],
      },
    },
    followUpIds: ['sky-blue', 'rainbow-colors'],
    followUpPrompts: [
      { 'zh-TW': '為什麼天空是藍色的？', 'zh-CN': '为什么天空是蓝色的？' },
      { 'zh-TW': '彩虹為什麼有七種顏色？', 'zh-CN': '彩虹为什么有七种颜色？' },
    ],
    illustrationKey: 'sunset-red',
    cityCount: 16,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 2 * DAY,
  },

  // 21. wonder - why-people-die (gentle, warm, psychology-safe!)
  {
    id: 'why-people-die',
    theme: 'wonder',
    questionZh: { 'zh-TW': '人為什麼會變老和離開（死亡）？', 'zh-CN': '人为什么会变老和离开（死亡）？' },
    questionEn: 'Why do living things grow old and pass away?',
    aliases: ['人为什么会死', '爸爸妈妈会老吗', '人死了去哪里', '为什么会有死亡', '人為什麼會死'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "就像手機用久了電池會變舊一樣，人體的細胞也是。當細胞工作很久後就會累了，慢慢無法好好修復。這就像是自然界的規律，也像落葉歸根一樣，是生命很自然的一部分，我們要好好珍惜在一起的時光。",
          'zh-CN': "就像手机用久了电池会变旧一样，人体的细胞也是。当细胞工作很久后就会累了，慢慢无法好好修复。这就像是自然界的规律，也像落叶归根一样，是生命很自然的一部分，我们要好好珍惜在一起的时光。",
        },
        shortVerifyZh: {
          'zh-TW': "我知道！像玩具電池用久了需要休息，細胞也是有壽命的，我們要珍惜每一天！",
          'zh-CN': "我知道！像玩具电池用久了需要休息，细胞也是有寿命的，我们要珍惜每一天！",
        },
        answerEn:
          "Just like a toy battery that wears out over time, our body's cells grow old too. It is a natural part of life, which teaches us to cherish every moment together.",
        keywordsEn: [
          { word: 'Season', phonetic: '/ˈsiː.zən/', meaningZh: { 'zh-TW': '季節', 'zh-CN': '季节' } },
          { word: 'Love', phonetic: '/lʌv/', meaningZh: { 'zh-TW': '愛與陪伴', 'zh-CN': '爱与陪伴' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "人體就像一座由無數小積木（細胞）組成的城堡。隨著時間過去，積木分裂的次數有限，修復能力會逐漸下降，這就是生物學上的老化與生命終點。就像一台車開久了零件會磨損一樣。理解生命的有限，能讓我們更懂得珍惜身邊所愛的人與當下的每一刻。",
          'zh-CN': "人体就像一座由无数小积木（细胞）组成的城堡。随着时间过去，积木分裂的次数有限，修复能力会逐渐下降，这就是生物学上的老化与生命终点。就像一台车开久了零件会磨损一样。理解生命的有限，能让我们更懂得珍惜身边所爱的人与当下的每一刻。",
        },
        shortVerifyZh: {
          'zh-TW': "我知道！人體細胞分裂次數有限會自然老化，所以我們要更珍惜和家人相處的時間。",
          'zh-CN': "我知道！人体细胞分裂次数有限会自然老化，所以我们要更珍惜和家人相处的时间。",
        },
        answerEn:
          "Our bodies are made of cells that have a limited number of divisions, leading to natural aging. Understanding this helps us value our loved ones and every precious moment.",
        keywordsEn: [
          { word: 'Life cycle', phonetic: '/laɪf ˈsaɪ.kəl/', meaningZh: { 'zh-TW': '生命循環', 'zh-CN': '生命循环' } },
          { word: 'Precious', phonetic: '/ˈpreʃ.əs/', meaningZh: { 'zh-TW': '珍貴的', 'zh-CN': '珍贵的' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '從生物學來看，人體細胞分裂次數有限（與端粒縮短及修復能力下降有關），因此有機體會自然衰老並走向生命終點，這同時為新生命騰出空間、推動演化。從心靈角度來看，理解生命的有限，能教會我們珍惜當下與身邊所愛的人。',
          'zh-CN': '从生物学来看，人体细胞分裂次数有限（与端粒缩短及修复能力下降有关），因此有机体会自然衰老并走向生命终点，这同时为新生命腾出空间、推动演化。从心灵角度来看，理解生命的有限，能教会我们珍惜当下与身边所爱的人。',
        },
        shortVerifyZh: {
          'zh-TW': '很有深度的理解！細胞自然衰老成就了生命世代延續，也提醒我們珍惜每一刻。',
          'zh-CN': '很有深度的理解！细胞自然衰老成就了生命世代延续，也提醒我们珍惜每一刻。',
        },
        answerEn:
          'Biologically, cells have a limited number of divisions as we age, making room for new generations. Understanding life’s finite cycle helps us cherish the people we love.',
        keywordsEn: [
          { word: 'Generation', phonetic: '/ˌdʒen.əˈreɪ.ʃən/', meaningZh: { 'zh-TW': '世代', 'zh-CN': '世代' } },
          { word: 'Cherish', phonetic: '/ˈtʃer.ɪʃ/', meaningZh: { 'zh-TW': '珍惜', 'zh-CN': '珍惜' } },
        ],
      },
    },
    followUpIds: ['why-sleep', 'stars-twinkle'],
    followUpPrompts: [
      { 'zh-TW': '人為什麼每天都要睡覺？', 'zh-CN': '人为什么每天都要睡觉？' },
      { 'zh-TW': '星星為什麼會一閃一閃的？', 'zh-CN': '星星为什么会一闪一闪的？' },
    ],
    illustrationKey: 'why-people-die',
    cityCount: 13,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 1 * DAY,
  },

  // 22. wonder - monster-under-bed (gentle, comforting psychology-safe!)
  {
    id: 'monster-under-bed',
    theme: 'wonder',
    questionZh: { 'zh-TW': '床底下真的會有怪獸嗎？', 'zh-CN': '床底下真的会有怪兽吗？' },
    questionEn: 'Are there really monsters under the bed?',
    aliases: ['床底下有怪兽吗', '黑黑的地方有怪兽吗', '晚上好黑我怕怪兽'],
    tiers: {
      '3-5': {
        answerZh: {
          'zh-TW': "房間暗暗的時候，衣服掛在那裡，大腦就像開了玩笑一樣，把影子看成了大怪物。這就像拿手電筒照著牆壁，手上比個動作，牆上就會出現奇怪的影子一樣。只要開燈看一看，就會發現其實只是衣服喔！",
          'zh-CN': "房间暗暗的时候，衣服挂在那里，大脑就像开了玩笑一样，把影子看成了大怪物。这就像拿手电筒照着墙壁，手上比个动作，墙上就会出现奇怪的影子一样。只要开灯看一看，就会发现其实只是衣服喔！",
        },
        shortVerifyZh: {
          'zh-TW': "我知道！那是黑暗中影子被大腦誤認了，開燈看清楚就沒事囉！",
          'zh-CN': "我知道！那是黑暗中影子被大脑误认了，开灯看清楚就没事啰！",
        },
        answerEn:
          "In the dark, our brains can turn shadows into scary shapes, just like making shadow puppets on a wall. Turning on the light helps us see it is just regular stuff!",
        keywordsEn: [
          { word: 'Shadow', phonetic: '/ˈʃæd.oʊ/', meaningZh: { 'zh-TW': '影子', 'zh-CN': '影子' } },
          { word: 'Brave', phonetic: '/breɪv/', meaningZh: { 'zh-TW': '勇敢的', 'zh-CN': '勇敢的' } },
        ],
      },
      '6-8': {
        answerZh: {
          'zh-TW': "床底下沒有怪獸，那是大腦的「空想性錯視」在運作。當房間昏暗時，視覺信號變少，大腦為了保護我們，會把模糊的衣服或陰影快速聯想成生物的臉孔，這是一種遠古留下的警戒機制。只要把燈打開，用真實的視覺去驗證，陰影就會變回原來的物品，不安全感就會立刻消失。",
          'zh-CN': "床底下没有怪兽，那是大脑的“空想性错视”在运作。当房间昏暗时，视觉信号变少，大脑为了保护我们，会把模糊的衣服或阴影快速联想成生物的脸孔，这是一种远古留下的警戒机制。只要把灯打开，用真实的视觉去验证，阴影就会变回原来的物品，不安全感就会立刻消失。",
        },
        shortVerifyZh: {
          'zh-TW': "我知道！這是大腦在黑暗中把陰影誤認成生物的防禦機制，開燈驗證就知道了！",
          'zh-CN': "我知道！这是大脑在黑暗中把阴影误认成生物的防御机制，开灯验证就知道了！",
        },
        answerEn:
          "It is not a monster, but pareidolia, where our brain mistakes dim shadows for faces in the dark. Turning on the light lets our eyes verify that it is just normal furniture.",
        keywordsEn: [
          { word: 'Imagination', phonetic: '/ɪˌmædʒ.ɪˈneɪ.ʃən/', meaningZh: { 'zh-TW': '想像力', 'zh-CN': '想象力' } },
          { word: 'Safe', phonetic: '/seɪf/', meaningZh: { 'zh-TW': '安全的', 'zh-CN': '安全的' } },
        ],
      },
      '9+': {
        answerZh: {
          'zh-TW': '這其實是人類大腦的「空想性錯視（Pareidolia）」與演化警覺機制：在昏暗環境中，視覺訊號減少，大腦傾向將模糊陰影快速識別為臉孔或生物，這曾幫助遠古人類在夜晚保持警覺。了解原理後，開燈驗證就能輕鬆化解不安。',
          'zh-CN': '这其实是人类大脑的“空想性错视（Pareidolia）”与演化警觉机制：在昏暗环境中，视觉信号减少，大脑倾向将模糊阴影快速识别为脸孔或生物，这曾帮助远古人类在夜晚保持警觉。了解原理后，开灯验证就能轻松化解不安。',
        },
        shortVerifyZh: {
          'zh-TW': '答對囉！昏暗中大腦容易產生空想性錯視，把普通陰影誤認成神秘身影。',
          'zh-CN': '答对啦！昏暗中大脑容易产生空想性错视，把普通阴影误认成神秘身影。',
        },
        answerEn:
          'Seeing shapes in the dark is called pareidolia—an ancient brain habit of spotting faces or figures in low light to stay alert. Turning on a light reveals ordinary objects.',
        keywordsEn: [
          { word: 'Illusion', phonetic: '/ɪˈluː.ʒən/', meaningZh: { 'zh-TW': '錯覺', 'zh-CN': '错觉' } },
          { word: 'Perception', phonetic: '/pərˈsep.ʃən/', meaningZh: { 'zh-TW': '感知', 'zh-CN': '感知' } },
        ],
      },
    },
    followUpIds: ['why-sleep', 'moon-shapes'],
    followUpPrompts: [
      { 'zh-TW': '人為什麼每天都要睡覺？', 'zh-CN': '人为什么每天都要睡觉？' },
      { 'zh-TW': '月亮為什麼會變圓又變彎？', 'zh-CN': '月亮为什么会变圆又变弯？' },
    ],
    illustrationKey: 'monster-under-bed',
    cityCount: 16,
    cityName: { 'zh-TW': '台北市', 'zh-CN': '台北市' },
    createdAt: NOW - 1 * DAY,
  },
];

export const SEED_QUESTIONS: QuestionCard[] = [
  ...CORE_SEED_QUESTIONS,
  ...EXPANDED_SEED_QUESTIONS,
  ...EXPANDED_SEED_QUESTIONS_500,
];
