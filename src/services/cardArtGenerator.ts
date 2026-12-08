import type { ThemeId } from '../types/kaiwhy';

const THEME_PALETTES: Record<
  ThemeId,
  { skyTop: string; skyBottom: string; hill1: string; hill2: string; accent: string; badge: string }
> = {
  animals: {
    skyTop: '#FFF3D1',
    skyBottom: '#DDF6E8',
    hill1: '#8CD9A8',
    hill2: '#5BBF82',
    accent: '#FF9E57',
    badge: '#2D9D6F',
  },
  space: {
    skyTop: '#242B5E',
    skyBottom: '#4A5299',
    hill1: '#353C7A',
    hill2: '#2B3166',
    accent: '#FFD95A',
    badge: '#7C8BFF',
  },
  body: {
    skyTop: '#FFF0F3',
    skyBottom: '#FFE0E8',
    hill1: '#FFB8C6',
    hill2: '#FF94A8',
    accent: '#FF6B81',
    badge: '#E55B6E',
  },
  nature: {
    skyTop: '#B9E6FF',
    skyBottom: '#FFF8E3',
    hill1: '#95DF9E',
    hill2: '#63C477',
    accent: '#FFD24C',
    badge: '#2B8FD6',
  },
  life: {
    skyTop: '#FFF4D6',
    skyBottom: '#FFE6C4',
    hill1: '#FFCA7A',
    hill2: '#F5A64B',
    accent: '#FF6B6B',
    badge: '#E08B1F',
  },
  wonder: {
    skyTop: '#EFE3FF',
    skyBottom: '#FFEBF5',
    hill1: '#CFA8FF',
    hill2: '#B07EF2',
    accent: '#FFD166',
    badge: '#9B5DE5',
  },
};

function wrapSvg(body: string, bgTop: string, bgBottom: string, idPrefix: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260" width="100%" height="100%" role="img">
  <defs>
    <linearGradient id="${idPrefix}-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${bgTop}" />
      <stop offset="100%" stop-color="${bgBottom}" />
    </linearGradient>
    <filter id="${idPrefix}-soft" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#3A2E2A" flood-opacity="0.10" />
    </filter>
  </defs>
  <rect width="400" height="260" rx="20" fill="url(#${idPrefix}-bg)" />
  <circle cx="36" cy="30" r="3" fill="#FFFFFF" opacity="0.65" />
  <circle cx="362" cy="40" r="4" fill="#FFFFFF" opacity="0.55" />
  <circle cx="340" cy="24" r="2.2" fill="#FFFFFF" opacity="0.7" />
  ${body}
</svg>`;
}

const STORYBOOK_SCENES: Record<string, string> = {
  'sky-blue': wrapSvg(
    `
    <circle cx="322" cy="64" r="34" fill="#FFE066" />
    <circle cx="322" cy="64" r="44" fill="#FFE066" opacity="0.28" />
    <g stroke="#FFE066" stroke-width="4" stroke-linecap="round" opacity="0.85">
      <line x1="274" y1="64" x2="258" y2="64" />
      <line x1="286" y1="96" x2="274" y2="108" />
      <line x1="322" y1="112" x2="322" y2="128" />
    </g>
    <g fill="#FFFFFF" filter="url(#sky-soft)">
      <ellipse cx="115" cy="86" rx="44" ry="22" />
      <circle cx="94" cy="76" r="20" />
      <circle cx="122" cy="72" r="24" />
      <circle cx="146" cy="82" r="18" />
    </g>
    <g fill="#FFFFFF" opacity="0.92">
      <ellipse cx="235" cy="128" rx="34" ry="16" />
      <circle cx="220" cy="120" r="16" />
      <circle cx="244" cy="118" r="18" />
    </g>
    <g fill="#53B7FF" opacity="0.85">
      <circle cx="176" cy="64" r="5" />
      <circle cx="195" cy="82" r="6" />
      <circle cx="158" cy="106" r="4.5" />
      <circle cx="272" cy="144" r="5" />
    </g>
    <path d="M0 205 Q100 168 210 198 T400 186 L400 260 L0 260 Z" fill="#8CD99B" />
    <path d="M0 225 Q140 195 270 220 T400 212 L400 260 L0 260 Z" fill="#63C27A" />
    <circle cx="90" cy="218" r="5" fill="#FF85A1" />
    <circle cx="114" cy="228" r="4" fill="#FFD166" />
    <circle cx="290" cy="222" r="5" fill="#FFFFFF" />
    `,
    '#6EC6FF',
    '#CFEFFF',
    'sky',
  ),

  'rainbow-colors': wrapSvg(
    `
    <g fill="none" stroke-linecap="round">
      <path d="M60 210 A140 140 0 0 1 340 210" stroke="#FF6B6B" stroke-width="14" />
      <path d="M74 210 A126 126 0 0 1 326 210" stroke="#FFA94D" stroke-width="14" />
      <path d="M88 210 A112 112 0 0 1 312 210" stroke="#FFE066" stroke-width="14" />
      <path d="M102 210 A98 98 0 0 1 298 210" stroke="#69DB7C" stroke-width="14" />
      <path d="M116 210 A84 84 0 0 1 284 210" stroke="#4DABF7" stroke-width="14" />
      <path d="M130 210 A70 70 0 0 1 270 210" stroke="#748FFC" stroke-width="14" />
      <path d="M144 210 A56 56 0 0 1 256 210" stroke="#B197FC" stroke-width="14" />
    </g>
    <circle cx="330" cy="56" r="24" fill="#FFE066" />
    <g fill="#FFFFFF" filter="url(#rb-soft)">
      <circle cx="72" cy="206" r="24" />
      <circle cx="102" cy="198" r="28" />
      <circle cx="132" cy="210" r="22" />
      <circle cx="272" cy="210" r="22" />
      <circle cx="302" cy="198" r="28" />
      <circle cx="332" cy="206" r="24" />
    </g>
    <path d="M200 44 L204 54 L214 58 L204 62 L200 72 L196 62 L186 58 L196 54 Z" fill="#FFE066" />
    `,
    '#A8E0FF',
    '#FFF5DC',
    'rb',
  ),

  'thunder-lightning': wrapSvg(
    `
    <g fill="#6B7EA8" filter="url(#th-soft)">
      <ellipse cx="200" cy="96" rx="108" ry="38" />
      <circle cx="144" cy="78" r="36" />
      <circle cx="204" cy="64" r="44" />
      <circle cx="262" cy="82" r="34" />
    </g>
    <circle cx="182" cy="82" r="4" fill="#FFFFFF" />
    <circle cx="218" cy="82" r="4" fill="#FFFFFF" />
    <path d="M192 96 Q200 103 208 96" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round" />
    <polygon points="204,116 172,172 198,172 182,226 234,158 206,158 222,116" fill="#FFE066" stroke="#FFB703" stroke-width="3" stroke-linejoin="round" />
    <g stroke="#8ECAE6" stroke-width="4" stroke-linecap="round" opacity="0.85">
      <line x1="120" y1="146" x2="112" y2="170" />
      <line x1="144" y1="158" x2="136" y2="182" />
      <line x1="266" y1="148" x2="258" y2="172" />
      <line x1="292" y1="160" x2="284" y2="184" />
    </g>
    <path d="M0 226 Q200 202 400 228 L400 260 L0 260 Z" fill="#52796F" />
    `,
    '#3B4A73',
    '#8FA5D1',
    'th',
  ),

  'clouds-float': wrapSvg(
    `
    <g fill="#FFFFFF" filter="url(#cl-soft)">
      <ellipse cx="200" cy="130" rx="88" ry="36" />
      <circle cx="152" cy="112" r="34" />
      <circle cx="202" cy="94" r="42" />
      <circle cx="250" cy="114" r="32" />
    </g>
    <circle cx="184" cy="122" r="4.5" fill="#4A5568" />
    <circle cx="216" cy="122" r="4.5" fill="#4A5568" />
    <circle cx="173" cy="130" r="6" fill="#FFB3C1" opacity="0.7" />
    <circle cx="227" cy="130" r="6" fill="#FFB3C1" opacity="0.7" />
    <path d="M192 134 Q200 142 208 134" stroke="#4A5568" stroke-width="3" fill="none" stroke-linecap="round" />
    <g stroke="#74C0FC" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.7">
      <path d="M124 218 Q134 196 124 176" />
      <path d="M200 226 Q210 204 200 184" />
      <path d="M276 218 Q286 196 276 176" />
    </g>
    <g fill="#A5D8FF" opacity="0.9">
      <circle cx="96" cy="150" r="5" />
      <circle cx="306" cy="144" r="6" />
      <circle cx="322" cy="166" r="4" />
    </g>
    `,
    '#8ED1FC',
    '#E8F7FF',
    'cl',
  ),

  'ocean-salty': wrapSvg(
    `
    <circle cx="330" cy="54" r="26" fill="#FFE066" />
    <path d="M0 132 Q50 112 100 132 T200 132 T300 132 T400 132 L400 260 L0 260 Z" fill="#4DABF7" />
    <path d="M0 168 Q60 148 120 168 T240 168 T360 168 T420 168 L400 260 L0 260 Z" fill="#228BE6" />
    <g fill="#FFFFFF" opacity="0.85">
      <rect x="86" y="184" width="12" height="12" rx="2" transform="rotate(18 92 190)" />
      <rect x="130" y="210" width="10" height="10" rx="2" transform="rotate(-12 135 215)" />
      <rect x="256" y="196" width="13" height="13" rx="2" transform="rotate(28 262 202)" />
      <rect x="304" y="216" width="10" height="10" rx="2" transform="rotate(-22 309 221)" />
    </g>
    <g transform="translate(175,180)">
      <ellipse cx="26" cy="18" rx="28" ry="18" fill="#FF922B" />
      <polygon points="52,18 72,4 72,32" fill="#FF922B" />
      <circle cx="14" cy="14" r="4" fill="#FFFFFF" />
      <circle cx="13" cy="14" r="2" fill="#2B2D42" />
      <path d="M8 22 Q14 27 20 22" stroke="#FFFFFF" stroke-width="2.5" fill="none" stroke-linecap="round" />
    </g>
    <circle cx="164" cy="170" r="4" fill="#E7F5FF" opacity="0.8" />
    <circle cx="156" cy="156" r="6" fill="#E7F5FF" opacity="0.7" />
    `,
    '#B8E6FF',
    '#FFF6DF',
    'oc',
  ),

  'winter-snow': wrapSvg(
    `
    <path d="M0 198 Q110 162 220 194 T400 184 L400 260 L0 260 Z" fill="#FFFFFF" />
    <g transform="translate(260,126)" filter="url(#sn-soft)">
      <circle cx="30" cy="68" r="28" fill="#FFFFFF" stroke="#D0EBFF" stroke-width="2" />
      <circle cx="30" cy="30" r="20" fill="#FFFFFF" stroke="#D0EBFF" stroke-width="2" />
      <rect x="14" y="42" width="32" height="9" rx="4" fill="#FF6B6B" />
      <circle cx="23" cy="27" r="2.8" fill="#334155" />
      <circle cx="37" cy="27" r="2.8" fill="#334155" />
      <polygon points="30,31 45,35 30,38" fill="#FF922B" />
    </g>
    <g stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round">
      <g transform="translate(120,92)">
        <line x1="0" y1="-26" x2="0" y2="26" />
        <line x1="-22" y1="-13" x2="22" y2="13" />
        <line x1="-22" y1="13" x2="22" y2="-13" />
      </g>
      <g transform="translate(204,64) scale(0.7)">
        <line x1="0" y1="-26" x2="0" y2="26" />
        <line x1="-22" y1="-13" x2="22" y2="13" />
        <line x1="-22" y1="13" x2="22" y2="-13" />
      </g>
    </g>
    <g fill="#FFFFFF" opacity="0.9">
      <circle cx="62" cy="54" r="5" />
      <circle cx="170" cy="134" r="4.5" />
      <circle cx="330" cy="68" r="5" />
      <circle cx="92" cy="158" r="4" />
    </g>
    `,
    '#7CC6FE',
    '#DDF2FF',
    'sn',
  ),

  'dinosaurs-extinct': wrapSvg(
    `
    <circle cx="322" cy="56" r="22" fill="#FF922B" />
    <path d="M302 44 L232 16" stroke="#FFE066" stroke-width="8" stroke-linecap="round" opacity="0.7" />
    <path d="M298 62 L248 44" stroke="#FFA94D" stroke-width="5" stroke-linecap="round" opacity="0.6" />
    <path d="M0 198 Q120 166 240 194 T400 186 L400 260 L0 260 Z" fill="#8CD99B" />
    <g transform="translate(115,104)" filter="url(#dn-soft)">
      <path d="M18 84 Q16 54 50 50 L82 48 Q98 48 106 20 Q112 2 132 8 Q146 14 142 30 Q138 42 120 42 Q112 72 96 92 L96 116 L78 116 L78 96 L46 96 L46 116 L28 116 L28 92 Q4 96 0 74 Z" fill="#40C057" />
      <circle cx="128" cy="18" r="3.5" fill="#2B2D42" />
      <path d="M132 28 Q138 30 140 26" stroke="#2B2D42" stroke-width="2" fill="none" />
      <circle cx="58" cy="66" r="6" fill="#8CE99A" />
      <circle cx="78" cy="74" r="5" fill="#8CE99A" />
    </g>
    <polygon points="320,188 354,118 388,188" fill="#8D6E63" />
    <polygon points="344,138 354,118 364,138" fill="#FF7043" />
    `,
    '#FFE6B8',
    '#FFF5DF',
    'dn',
  ),

  'dog-wag-tail': wrapSvg(
    `
    <path d="M0 202 Q200 176 400 202 L400 260 L0 260 Z" fill="#95DF9E" />
    <g transform="translate(118,96)" filter="url(#dg-soft)">
      <path d="M22 66 Q-6 44 6 24" stroke="#E09F5A" stroke-width="12" fill="none" stroke-linecap="round" />
      <path d="M-2 16 Q10 8 22 14" stroke="#FF6B6B" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="4 4" />
      <ellipse cx="76" cy="76" rx="52" ry="34" fill="#F2B872" />
      <circle cx="122" cy="48" r="30" fill="#F2B872" />
      <ellipse cx="102" cy="46" rx="11" ry="20" fill="#C97F3A" transform="rotate(14 102 46)" />
      <ellipse cx="144" cy="48" rx="10" ry="18" fill="#C97F3A" transform="rotate(-14 144 48)" />
      <circle cx="116" cy="44" r="4" fill="#2B2D42" />
      <circle cx="132" cy="44" r="4" fill="#2B2D42" />
      <ellipse cx="124" cy="54" rx="6" ry="4.5" fill="#3D2C2E" />
      <path d="M118 62 Q124 68 130 62" stroke="#3D2C2E" stroke-width="2.5" fill="none" stroke-linecap="round" />
      <rect x="44" y="96" width="14" height="32" rx="7" fill="#E09F5A" />
      <rect x="92" y="96" width="14" height="32" rx="7" fill="#E09F5A" />
    </g>
    <path d="M278 82 C278 72 292 72 292 82 C292 92 278 100 278 100 C278 100 264 92 264 82 C264 72 278 72 278 82 Z" fill="#FF6B81" />
    `,
    '#FFF3D6',
    '#E6FAEB',
    'dg',
  ),

  'cat-purr': wrapSvg(
    `
    <ellipse cx="200" cy="212" rx="126" ry="26" fill="#FFD6E0" />
    <g transform="translate(128,92)" filter="url(#ct-soft)">
      <ellipse cx="72" cy="96" rx="58" ry="38" fill="#FFB870" />
      <circle cx="72" cy="52" r="36" fill="#FFB870" />
      <polygon points="42,30 48,2 66,22" fill="#FFB870" />
      <polygon points="102,30 96,2 78,22" fill="#FFB870" />
      <polygon points="48,24 51,10 61,22" fill="#FF9EBB" />
      <polygon points="96,24 93,10 83,22" fill="#FF9EBB" />
      <path d="M54 50 Q60 44 66 50" stroke="#3D2C2E" stroke-width="3" fill="none" stroke-linecap="round" />
      <path d="M78 50 Q84 44 90 50" stroke="#3D2C2E" stroke-width="3" fill="none" stroke-linecap="round" />
      <polygon points="69,58 75,58 72,62" fill="#FF6B81" />
      <path d="M64 66 Q72 72 80 66" stroke="#3D2C2E" stroke-width="2.5" fill="none" stroke-linecap="round" />
    </g>
    <g stroke="#FF85A1" stroke-width="3" fill="none" stroke-linecap="round">
      <path d="M270 112 Q284 104 286 118" />
      <path d="M286 96 Q304 86 308 106" />
    </g>
    `,
    '#FFF0F5',
    '#FFF8E7',
    'ct',
  ),

  'birds-fly': wrapSvg(
    `
    <g fill="#FFFFFF" opacity="0.88">
      <ellipse cx="94" cy="78" rx="34" ry="16" />
      <circle cx="80" cy="70" r="16" />
      <circle cx="104" cy="68" r="18" />
      <ellipse cx="316" cy="108" rx="36" ry="16" />
      <circle cx="300" cy="98" r="16" />
      <circle cx="326" cy="98" r="18" />
    </g>
    <g transform="translate(148,96)" filter="url(#bd-soft)">
      <path d="M44 38 Q12 -6 -10 18 Q10 42 36 48 Z" fill="#4DABF7" />
      <ellipse cx="56" cy="48" rx="38" ry="26" fill="#339AF0" />
      <path d="M48 42 Q82 -10 110 14 Q94 42 66 50 Z" fill="#74C0FC" />
      <circle cx="86" cy="38" r="18" fill="#339AF0" />
      <polygon points="102,36 120,42 102,48" fill="#FFD43B" />
      <circle cx="90" cy="35" r="3.5" fill="#FFFFFF" />
      <circle cx="91" cy="35" r="2" fill="#2B2D42" />
    </g>
    <path d="M62 192 Q130 176 200 192 T340 188" stroke="#FFFFFF" stroke-width="4" fill="none" stroke-linecap="round" stroke-dasharray="10 10" opacity="0.8" />
    `,
    '#8FD3FE',
    '#E8F7FF',
    'bd',
  ),

  'moon-shapes': wrapSvg(
    `
    <g fill="#FFF3BF">
      <circle cx="66" cy="52" r="3" />
      <circle cx="144" cy="38" r="2.5" />
      <circle cx="290" cy="46" r="3.5" />
      <circle cx="344" cy="92" r="2.5" />
      <circle cx="88" cy="180" r="3" />
      <circle cx="324" cy="196" r="3" />
    </g>
    <circle cx="122" cy="130" r="46" fill="#FFE066" filter="url(#mn-soft)" />
    <circle cx="108" cy="116" r="8" fill="#F5C842" opacity="0.6" />
    <circle cx="136" cy="142" r="11" fill="#F5C842" opacity="0.55" />
    <circle cx="112" cy="148" r="5" fill="#F5C842" opacity="0.6" />
    <path d="M276 84 A46 46 0 1 0 276 176 A34 44 0 1 1 276 84 Z" fill="#FFE066" filter="url(#mn-soft)" />
    <path d="M186 130 L218 130" stroke="#A5B4FC" stroke-width="3" stroke-dasharray="6 6" stroke-linecap="round" />
    `,
    '#1F2552',
    '#3E4685',
    'mn',
  ),

  'space-dark': wrapSvg(
    `
    <g fill="#FFF9DB">
      <circle cx="52" cy="44" r="3" />
      <circle cx="122" cy="68" r="2.5" />
      <circle cx="268" cy="42" r="3.5" />
      <circle cx="348" cy="72" r="2.5" />
      <circle cx="84" cy="196" r="3" />
      <circle cx="332" cy="202" r="3.5" />
    </g>
    <circle cx="134" cy="142" r="44" fill="#4DABF7" filter="url(#sp-soft)" />
    <path d="M114 114 Q130 124 126 142 Q112 154 102 140 Z" fill="#69DB7C" />
    <path d="M144 126 Q164 132 162 156 Q146 164 138 148 Z" fill="#69DB7C" />
    <g transform="translate(238,88) rotate(-25)" filter="url(#sp-soft)">
      <path d="M28 0 Q52 24 46 68 L10 68 Q4 24 28 0 Z" fill="#FFFFFF" />
      <path d="M28 0 Q42 14 44 26 L12 26 Q14 14 28 0 Z" fill="#FF6B6B" />
      <circle cx="28" cy="42" r="10" fill="#74C0FC" stroke="#3B5BDB" stroke-width="3" />
      <polygon points="10,54 -6,74 10,72" fill="#FF6B6B" />
      <polygon points="46,54 62,74 46,72" fill="#FF6B6B" />
      <polygon points="18,68 28,96 38,68" fill="#FFD43B" />
    </g>
    `,
    '#171C42',
    '#2F366E',
    'sp',
  ),

  'stars-twinkle': wrapSvg(
    `
    <g fill="#FFE066" filter="url(#st-soft)">
      <path d="M200 44 L214 90 L262 104 L214 118 L200 164 L186 118 L138 104 L186 90 Z" />
      <path d="M98 118 L106 142 L130 150 L106 158 L98 182 L90 158 L66 150 L90 142 Z" opacity="0.88" />
      <path d="M306 96 L312 116 L332 122 L312 128 L306 148 L300 128 L280 122 L300 116 Z" opacity="0.85" />
    </g>
    <circle cx="192" cy="102" r="3" fill="#4A3F35" />
    <circle cx="208" cy="102" r="3" fill="#4A3F35" />
    <path d="M195 110 Q200 116 205 110" stroke="#4A3F35" stroke-width="2.5" fill="none" stroke-linecap="round" />
    <path d="M0 210 Q100 186 200 206 T400 198 L400 260 L0 260 Z" fill="#3B4280" />
    `,
    '#202659',
    '#4A519B',
    'st',
  ),

  'why-sleep': wrapSvg(
    `
    <path d="M294 34 A24 24 0 1 0 294 82 A18 22 0 1 1 294 34 Z" fill="#FFE066" />
    <rect x="64" y="148" width="272" height="72" rx="22" fill="#A5D8FF" filter="url(#sl-soft)" />
    <rect x="78" y="132" width="84" height="36" rx="16" fill="#FFFFFF" />
    <circle cx="122" cy="134" r="24" fill="#FFD8B8" />
    <path d="M112 132 Q116 128 120 132" stroke="#4A3F35" stroke-width="2.5" fill="none" stroke-linecap="round" />
    <path d="M126 132 Q130 128 134 132" stroke="#4A3F35" stroke-width="2.5" fill="none" stroke-linecap="round" />
    <path d="M118 142 Q122 146 126 142" stroke="#E07A5F" stroke-width="2.5" fill="none" stroke-linecap="round" />
    <rect x="132" y="146" width="194" height="62" rx="18" fill="#748FFC" />
    <text x="178" y="96" font-size="24" font-weight="700" fill="#FFE066" font-family="sans-serif">Z</text>
    <text x="206" y="76" font-size="18" font-weight="700" fill="#FFF3BF" font-family="sans-serif">z</text>
    <text x="226" y="60" font-size="14" font-weight="700" fill="#FFFFFF" font-family="sans-serif">z</text>
    `,
    '#343B78',
    '#6B73B8',
    'sl',
  ),

  'why-hiccup': wrapSvg(
    `
    <circle cx="200" cy="128" r="64" fill="#FFD8B8" filter="url(#hc-soft)" />
    <path d="M144 106 Q200 50 256 106" fill="#5C4742" />
    <circle cx="178" cy="120" r="5" fill="#2B2D42" />
    <circle cx="222" cy="120" r="5" fill="#2B2D42" />
    <circle cx="164" cy="136" r="9" fill="#FF9EBB" opacity="0.65" />
    <circle cx="236" cy="136" r="9" fill="#FF9EBB" opacity="0.65" />
    <ellipse cx="200" cy="148" rx="10" ry="12" fill="#FF6B81" />
    <g fill="#74C0FC" opacity="0.9">
      <circle cx="278" cy="96" r="14" />
      <circle cx="304" cy="70" r="10" />
      <circle cx="112" cy="92" r="12" />
    </g>
    `,
    '#FFF0F5',
    '#FFE8D6',
    'hc',
  ),

  'too-much-sugar': wrapSvg(
    `
    <g transform="translate(86,86)" filter="url(#sg-soft)">
      <path d="M40 24 Q20 24 20 56 Q20 108 38 112 Q48 112 52 88 Q56 112 66 112 Q84 108 84 56 Q84 24 64 24 Q52 24 52 34 Q52 24 40 24 Z" fill="#FFFFFF" stroke="#B5DEFF" stroke-width="3" />
      <circle cx="42" cy="58" r="3.5" fill="#334155" />
      <circle cx="62" cy="58" r="3.5" fill="#334155" />
      <path d="M46 70 Q52 76 58 70" stroke="#334155" stroke-width="2.5" fill="none" stroke-linecap="round" />
    </g>
    <g transform="translate(230,96)" filter="url(#sg-soft)">
      <line x1="36" y1="62" x2="36" y2="122" stroke="#E9ECEF" stroke-width="7" stroke-linecap="round" />
      <circle cx="36" cy="36" r="32" fill="#FF6B81" />
      <path d="M36 16 A20 20 0 1 1 20 48" stroke="#FFFFFF" stroke-width="6" fill="none" stroke-linecap="round" />
    </g>
    <path d="M180 60 L185 72 L198 76 L185 80 L180 92 L175 80 L162 76 L175 72 Z" fill="#FFE066" />
    `,
    '#FFEBF2',
    '#E8F7FF',
    'sg',
  ),

  'why-yawn': wrapSvg(
    `
    <circle cx="136" cy="134" r="46" fill="#FFD8B8" filter="url(#yw-soft)" />
    <path d="M116 122 Q124 116 132 122" stroke="#3D2C2E" stroke-width="3" fill="none" stroke-linecap="round" />
    <path d="M140 122 Q148 116 156 122" stroke="#3D2C2E" stroke-width="3" fill="none" stroke-linecap="round" />
    <ellipse cx="136" cy="148" rx="14" ry="16" fill="#FF758F" />
    <circle cx="268" cy="134" r="46" fill="#F6C89F" filter="url(#yw-soft)" />
    <path d="M248 122 Q256 116 264 122" stroke="#3D2C2E" stroke-width="3" fill="none" stroke-linecap="round" />
    <path d="M272 122 Q280 116 288 122" stroke="#3D2C2E" stroke-width="3" fill="none" stroke-linecap="round" />
    <ellipse cx="268" cy="148" rx="14" ry="16" fill="#FF758F" />
    <path d="M190 126 Q202 114 214 126" stroke="#9B5DE5" stroke-width="3.5" fill="none" stroke-linecap="round" />
    <path d="M190 144 Q202 132 214 144" stroke="#9B5DE5" stroke-width="3.5" fill="none" stroke-linecap="round" />
    `,
    '#F3E8FF',
    '#FFF5EB',
    'yw',
  ),

  'airplane-fly': wrapSvg(
    `
    <g fill="#FFFFFF" opacity="0.9">
      <ellipse cx="90" cy="176" rx="44" ry="18" />
      <circle cx="72" cy="166" r="18" />
      <circle cx="104" cy="166" r="20" />
      <ellipse cx="322" cy="82" rx="38" ry="16" />
      <circle cx="308" cy="74" r="16" />
      <circle cx="332" cy="74" r="18" />
    </g>
    <g transform="translate(96,88) rotate(-8)" filter="url(#ap-soft)">
      <polygon points="88,40 140,-12 162,-10 132,42" fill="#FF6B6B" />
      <rect x="26" y="34" width="166" height="42" rx="21" fill="#FFFFFF" />
      <polygon points="34,38 14,8 38,8 56,38" fill="#FF6B6B" />
      <polygon points="94,68 148,112 168,108 134,68" fill="#FF8787" />
      <circle cx="164" cy="52" r="7" fill="#74C0FC" />
      <circle cx="140" cy="52" r="6" fill="#74C0FC" />
      <circle cx="116" cy="52" r="6" fill="#74C0FC" />
      <circle cx="92" cy="52" r="6" fill="#74C0FC" />
    </g>
    `,
    '#7CC6FE',
    '#E8F7FF',
    'ap',
  ),

  'ice-cream-melt': wrapSvg(
    `
    <circle cx="324" cy="54" r="26" fill="#FFE066" />
    <g transform="translate(154,54)" filter="url(#ic-soft)">
      <polygon points="20,96 72,96 46,184" fill="#F4B266" />
      <circle cx="46" cy="74" r="34" fill="#FF9EBB" />
      <circle cx="46" cy="36" r="28" fill="#FFF3BF" />
      <circle cx="46" cy="8" r="9" fill="#FF6B6B" />
      <path d="M20 88 Q20 112 28 112 Q36 112 36 96" fill="#FF9EBB" />
      <circle cx="72" cy="126" r="6" fill="#FF9EBB" />
      <circle cx="24" cy="144" r="5" fill="#FFF3BF" />
    </g>
    <ellipse cx="200" cy="240" rx="54" ry="10" fill="#FF9EBB" opacity="0.55" />
    `,
    '#FFF1D6',
    '#FFE6EE',
    'ic',
  ),

  'sunset-red': wrapSvg(
    `
    <circle cx="200" cy="168" r="56" fill="#FF7B54" />
    <circle cx="200" cy="168" r="74" fill="#FFB26B" opacity="0.32" />
    <g fill="#FFD6A5" opacity="0.82">
      <ellipse cx="104" cy="82" rx="48" ry="16" />
      <ellipse cx="298" cy="96" rx="54" ry="18" />
    </g>
    <path d="M0 176 Q100 162 200 176 T400 172 L400 260 L0 260 Z" fill="#6D597A" />
    <path d="M138 206 Q200 198 262 206" stroke="#FFB26B" stroke-width="5" stroke-linecap="round" opacity="0.8" />
    <path d="M164 224 Q200 218 236 224" stroke="#FFD6A5" stroke-width="4" stroke-linecap="round" opacity="0.7" />
    `,
    '#FF9A76',
    '#FFD89B',
    'ss',
  ),

  'why-people-die': wrapSvg(
    `
    <path d="M0 202 Q130 170 250 198 T400 186 L400 260 L0 260 Z" fill="#95D5B2" />
    <rect x="190" y="132" width="20" height="72" rx="8" fill="#B07D62" />
    <circle cx="200" cy="108" r="46" fill="#74C69D" filter="url(#lf-soft)" />
    <circle cx="172" cy="120" r="30" fill="#95D5B2" />
    <circle cx="228" cy="120" r="30" fill="#52B788" />
    <g fill="#FFD166">
      <ellipse cx="118" cy="152" rx="10" ry="6" transform="rotate(-24 118 152)" />
      <ellipse cx="286" cy="144" rx="10" ry="6" transform="rotate(24 286 144)" />
    </g>
    <path d="M298 62 L303 74 L316 78 L303 82 L298 94 L293 82 L280 78 L293 74 Z" fill="#FFE066" />
    <path d="M104 68 C104 58 118 58 118 68 C118 78 104 86 104 86 C104 86 90 78 90 68 C90 58 104 58 104 68 Z" fill="#FF8FA3" />
    `,
    '#FDE8F0',
    '#FFF6DF',
    'lf',
  ),

  'monster-under-bed': wrapSvg(
    `
    <rect x="64" y="122" width="272" height="58" rx="18" fill="#B8C0FF" filter="url(#mb-soft)" />
    <rect x="78" y="176" width="16" height="44" rx="6" fill="#9D8189" />
    <rect x="306" y="176" width="16" height="44" rx="6" fill="#9D8189" />
    <g transform="translate(154,174)">
      <circle cx="46" cy="24" r="24" fill="#FFD166" />
      <circle cx="28" cy="6" r="10" fill="#FFD166" />
      <circle cx="64" cy="6" r="10" fill="#FFD166" />
      <circle cx="38" cy="22" r="3" fill="#3D2C2E" />
      <circle cx="54" cy="22" r="3" fill="#3D2C2E" />
      <path d="M40 31 Q46 36 52 31" stroke="#3D2C2E" stroke-width="2.5" fill="none" stroke-linecap="round" />
    </g>
    <path d="M318 46 L324 62 L340 68 L324 74 L318 90 L312 74 L296 68 L312 62 Z" fill="#FFE066" />
    <circle cx="110" cy="68" r="20" fill="#FFE066" opacity="0.85" />
    `,
    '#E8E4FF',
    '#FFF3E6',
    'mb',
  ),
};

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function generateProceduralStorybookSvg(question: string, theme: ThemeId): string {
  const palette = THEME_PALETTES[theme] ?? THEME_PALETTES.wonder;
  const h = hashString(question + theme);
  const sunX = 72 + (h % 256);
  const cloudX = 88 + ((h >> 3) % 180);
  const starX = 64 + ((h >> 6) % 272);
  const idPrefix = `proc-${h.toString(36).slice(0, 6)}`;

  const mascotBody =
    theme === 'space'
      ? `<circle cx="200" cy="128" r="46" fill="#FFD166" filter="url(#${idPrefix}-soft)" />
         <ellipse cx="200" cy="128" rx="76" ry="18" fill="none" stroke="#A5B4FC" stroke-width="7" transform="rotate(-14 200 128)" />`
      : theme === 'animals'
        ? `<circle cx="200" cy="134" r="44" fill="${palette.accent}" filter="url(#${idPrefix}-soft)" />
           <circle cx="168" cy="96" r="16" fill="${palette.accent}" />
           <circle cx="232" cy="96" r="16" fill="${palette.accent}" />
           <circle cx="186" cy="130" r="4.5" fill="#2B2D42" />
           <circle cx="214" cy="130" r="4.5" fill="#2B2D42" />
           <path d="M190 146 Q200 154 210 146" stroke="#2B2D42" stroke-width="3" fill="none" stroke-linecap="round" />`
        : `<circle cx="200" cy="126" r="46" fill="#FFFFFF" filter="url(#${idPrefix}-soft)" />
           <circle cx="200" cy="126" r="36" fill="${palette.accent}" opacity="0.22" />
           <text x="200" y="140" text-anchor="middle" font-size="44" font-weight="800" fill="${palette.badge}" font-family="sans-serif">?</text>`;

  const body = `
    <circle cx="${sunX}" cy="58" r="24" fill="#FFE066" opacity="0.9" />
    <g fill="#FFFFFF" opacity="0.72">
      <ellipse cx="${cloudX}" cy="78" rx="38" ry="15" />
      <circle cx="${cloudX - 14}" cy="70" r="15" />
      <circle cx="${cloudX + 12}" cy="70" r="17" />
    </g>
    <path d="M${starX} 42 L${starX + 4} 52 L${starX + 14} 56 L${starX + 4} 60 L${starX} 70 L${starX - 4} 60 L${starX - 14} 56 L${starX - 4} 52 Z" fill="#FFE066" />
    <path d="M0 198 Q120 166 240 194 T400 186 L400 260 L0 260 Z" fill="${palette.hill1}" />
    <path d="M0 220 Q150 194 290 218 T400 210 L400 260 L0 260 Z" fill="${palette.hill2}" />
    ${mascotBody}
  `;

  return wrapSvg(body, palette.skyTop, palette.skyBottom, idPrefix);
}

export function getCardArtSvg(
  illustrationKey: string,
  theme: ThemeId,
  customSvg?: string,
  fallbackSeed = 'kaiwhy',
): string {
  if (customSvg && customSvg.trim().startsWith('<svg')) {
    return customSvg;
  }
  const scene = STORYBOOK_SCENES[illustrationKey];
  if (scene) {
    return scene;
  }
  return generateProceduralStorybookSvg(fallbackSeed + illustrationKey, theme);
}

export function getCardArtDataUrl(
  illustrationKey: string,
  theme: ThemeId,
  customSvg?: string,
  fallbackSeed = 'kaiwhy',
): string {
  const svg = getCardArtSvg(illustrationKey, theme, customSvg, fallbackSeed);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
