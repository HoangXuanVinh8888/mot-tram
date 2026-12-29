import type { ReactNode } from 'react'

/**
 * One small picture per shared deck, drawn here: no outside art. Colours are fixed like the mascot's,
 * so a dark detail always sits on a bright fill and reads on both themes. The band behind it comes from
 * `.art-band` in globals.css; `var(--art-bg)` cuts a gap in the band colour.
 */
const O = '#ff7a1a'
const OD = '#e2620c'
const B = '#1f6fe5'
const BL = '#9cc6ff'
const G = '#1fae6a'
const GD = '#12804c'
const GL = '#a6e8c6'
const Y = '#f7b500'
const YL = '#ffe08a'
const P = '#ff8f8f'
const PE = '#ffc09a'
const V = '#7c5ce0'
const VL = '#c3b4ff'
const W = '#ffffff'
const K = '#3a1a05'
const N = '#223a6b'
const GAP = 'var(--art-bg)'

export type Band = 'sky' | 'mint' | 'peach' | 'sun' | 'lilac' | 'rose'
const BANDS: Band[] = ['sky', 'mint', 'peach', 'sun', 'lilac', 'rose']
const BAND_CLASS: Record<Band, string> = {
  sky: 'art-band',
  mint: 'art-band art-mint',
  peach: 'art-band art-peach',
  sun: 'art-band art-sun',
  lilac: 'art-band art-lilac',
  rose: 'art-band art-rose',
}

const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const han = { className: 'font-han', textAnchor: 'middle', fontWeight: 700 } as const
const spark = (x: number, y: number, r = 8) =>
  `M${x} ${y - r}l${r * 0.3} ${r * 0.7} ${r * 0.7} ${r * 0.3}-${r * 0.7} ${r * 0.3}-${r * 0.3} ${r * 0.7}-${r * 0.3}-${r * 0.7}-${r * 0.7}-${r * 0.3} ${r * 0.7}-${r * 0.3}z`

type Art = { band: Band; draw: ReactNode }

/** Keyed by the deck's slug in `content/decks`. Every scene fits a 120 by 96 box. */
const ART: Record<string, Art> = {
  'en-a1-home': {
    band: 'sky',
    draw: (
      <>
        <circle cx="20" cy="22" r="9" fill={Y} />
        <rect x="74" y="22" width="8" height="16" fill={OD} />
        <rect x="34" y="44" width="52" height="38" rx="3" fill={W} />
        <path d="M28 46 60 18l32 28z" fill={O} stroke={O} strokeWidth="4" strokeLinejoin="round" />
        <rect x="54" y="58" width="12" height="24" rx="2" fill={B} />
        <circle cx="63" cy="71" r="1.4" fill={Y} />
        <rect x="40" y="54" width="10" height="10" rx="2" fill={BL} />
        <rect x="70" y="54" width="10" height="10" rx="2" fill={BL} />
        <rect x="99" y="62" width="4" height="20" fill={OD} />
        <circle cx="101" cy="56" r="11" fill={G} />
        <rect x="12" y="81" width="98" height="5" rx="2.5" fill={GD} />
      </>
    ),
  },
  'en-a1-people-time': {
    band: 'peach',
    draw: (
      <>
        <path d="M14 84a19 19 0 0 1 38 0z" fill={B} />
        <circle cx="33" cy="44" r="12" fill={PE} />
        <path d="M21 42a12 12 0 0 1 24 0q-12-7-24 0z" fill={OD} />
        <path d="M66 84a19 19 0 0 1 38 0z" fill={G} />
        <circle cx="85" cy="44" r="12" fill={PE} />
        <path d="M73 44a12 12 0 0 1 24 0q-4-9-12-9t-12 9z" fill={V} />
        <path d="M45 84a14 14 0 0 1 28 0z" fill={Y} stroke={GAP} strokeWidth="3" />
        <circle cx="59" cy="60" r="9" fill={PE} stroke={GAP} strokeWidth="3" />
        <circle cx="104" cy="18" r="12" fill={W} stroke={O} strokeWidth="3.5" />
        <path d="M104 11v7l5 3" {...line} stroke={K} strokeWidth="2.5" />
      </>
    ),
  },
  'en-a2-daily': {
    band: 'sun',
    draw: (
      <>
        <path d="M32 10V5m0 54v-5M10 32H5m54 0h-5M16.5 16.5 13 13m34.5 3.5L51 13M16.5 47.5 13 51" {...line} stroke={O} strokeWidth="3.5" />
        <circle cx="32" cy="32" r="14" fill={O} />
        <path d="M68 40q-5-7 0-14m13 14q-5-7 0-14" {...line} stroke={BL} strokeWidth="3.5" />
        <path d="M92 56h5a8 8 0 0 1 0 16h-5" {...line} stroke={B} strokeWidth="5" />
        <rect x="56" y="46" width="38" height="34" rx="7" fill={B} />
        <ellipse cx="75" cy="50" rx="15" ry="3.5" fill={N} />
        <rect x="10" y="80" width="100" height="5" rx="2.5" fill={OD} />
      </>
    ),
  },
  'en-a2-travel': {
    band: 'mint',
    draw: (
      <>
        <path d="M30 26q16-14 34 2" {...line} stroke={B} strokeWidth="3" strokeDasharray="1 7" />
        <path d="M36 42v-8a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v8" {...line} stroke={OD} strokeWidth="4" />
        <circle cx="30" cy="84" r="4" fill={OD} />
        <circle cx="60" cy="84" r="4" fill={OD} />
        <rect x="20" y="42" width="50" height="40" rx="7" fill={O} />
        <path d="M33 42v40m24-40v40" stroke={OD} strokeWidth="3" />
        <circle cx="45" cy="62" r="7" fill={Y} />
        <path d="M70 30 114 12 98 54 89 39z" fill={B} />
        <path d="M89 39 114 12" stroke={BL} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M89 39l-2 14 8-7z" fill={N} />
      </>
    ),
  },
  'en-b1-feelings': {
    band: 'lilac',
    draw: (
      <>
        <circle cx="30" cy="54" r="22" fill={Y} />
        <circle cx="22" cy="49" r="2.8" fill={K} />
        <circle cx="38" cy="49" r="2.8" fill={K} />
        <path d="M20 59q10 11 20 0" {...line} stroke={K} strokeWidth="3" />
        <circle cx="70" cy="32" r="17" fill={BL} />
        <circle cx="64" cy="29" r="2.4" fill={N} />
        <circle cx="76" cy="29" r="2.4" fill={N} />
        <path d="M63 41q7-6 14 0" {...line} stroke={N} strokeWidth="2.8" />
        <path d="M79 33q4 6 0 9-4-3 0-9z" fill={B} />
        <circle cx="94" cy="66" r="18" fill={P} />
        <path d="M84 58l7 3m13-3-7 3" {...line} stroke={K} strokeWidth="2.8" />
        <circle cx="88" cy="65" r="2.2" fill={K} />
        <circle cx="100" cy="65" r="2.2" fill={K} />
        <path d="M88 75h12" {...line} stroke={K} strokeWidth="2.8" />
      </>
    ),
  },
  'en-b1-work': {
    band: 'rose',
    draw: (
      <>
        <rect x="68" y="56" width="11" height="26" rx="2.5" fill={BL} />
        <rect x="83" y="42" width="11" height="40" rx="2.5" fill={B} />
        <rect x="98" y="28" width="11" height="54" rx="2.5" fill={G} />
        <path d="M66 44 84 30l8 4 14-18" {...line} stroke={Y} strokeWidth="3.5" />
        <path d="M98 14h9v9" {...line} stroke={Y} strokeWidth="3.5" />
        <path d="M26 46v-7a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v7" {...line} stroke={OD} strokeWidth="4" />
        <rect x="10" y="46" width="52" height="36" rx="7" fill={O} />
        <path d="M10 60h52" stroke={OD} strokeWidth="3" />
        <rect x="31" y="55" width="10" height="10" rx="2.5" fill={Y} />
      </>
    ),
  },
  'en-b2-abstract': {
    band: 'sky',
    draw: (
      <>
        <path d="M26 66 48 52m46 12L72 52" {...line} stroke={VL} strokeWidth="2.5" strokeDasharray="2 5" />
        <path d="M60 6v6M34 16l4 4m48-4-4 4M24 40h6m60 0h6" {...line} stroke={Y} strokeWidth="3.5" />
        <circle cx="60" cy="40" r="20" fill={Y} />
        <path d="M51 42l4.5-7 4.5 7 4.5-7 4.5 7" {...line} stroke={W} strokeWidth="2.8" />
        <rect x="51" y="58" width="18" height="7" rx="3" fill={OD} />
        <rect x="54" y="67" width="12" height="5" rx="2.5" fill={OD} />
        <path d="M12 86l11-20 11 20z" fill={V} stroke={V} strokeWidth="3" strokeLinejoin="round" />
        <rect x="86" y="64" width="22" height="22" rx="5" fill={O} />
        <circle cx="60" cy="84" r="7" fill={G} />
      </>
    ),
  },
  'en-b2-opinions': {
    band: 'sun',
    draw: (
      <>
        <path d="M22 50l-6 16 18-14z" fill={B} />
        <rect x="8" y="12" width="62" height="42" rx="14" fill={B} />
        <rect x="19" y="24" width="40" height="6" rx="3" fill={W} />
        <rect x="19" y="36" width="26" height="6" rx="3" fill={BL} />
        <rect x="50" y="42" width="62" height="38" rx="14" fill={O} stroke={GAP} strokeWidth="3" />
        <path d="M94 78l8 13-22-13z" fill={O} />
        <text x="81" y="71" fontSize="28" fontWeight="800" textAnchor="middle" fill={W}>
          ?
        </text>
      </>
    ),
  },
  'en-it-bugs-incidents': {
    band: 'mint',
    draw: (
      <>
        <path d="M30 44 19 38m10 18H17m14 10-11 7m47-29 11-6M68 56h12M66 66l11 7M44 22q-3-9-10-10m22 10q3-9 10-10" {...line} stroke={OD} strokeWidth="3.5" />
        <circle cx="49" cy="30" r="10" fill={OD} />
        <ellipse cx="49" cy="56" rx="19" ry="24" fill={O} />
        <path d="M49 33v46" stroke={OD} strokeWidth="2.5" />
        <circle cx="40" cy="48" r="3.8" fill={K} />
        <circle cx="58" cy="48" r="3.8" fill={K} />
        <circle cx="41" cy="65" r="3.8" fill={K} />
        <circle cx="57" cy="65" r="3.8" fill={K} />
        <path d="M98 48l16 30H82z" fill={Y} stroke={Y} strokeWidth="5" strokeLinejoin="round" />
        <rect x="96.5" y="57" width="3" height="11" rx="1.5" fill={K} />
        <circle cx="98" cy="73" r="2" fill={K} />
      </>
    ),
  },
  'en-it-code': {
    band: 'lilac',
    draw: (
      <>
        <rect x="12" y="14" width="96" height="70" rx="9" fill={W} />
        <path d="M12 23a9 9 0 0 1 9-9h78a9 9 0 0 1 9 9v7H12z" fill={V} />
        <circle cx="22" cy="22" r="2.5" fill={P} />
        <circle cx="30" cy="22" r="2.5" fill={Y} />
        <circle cx="38" cy="22" r="2.5" fill={GL} />
        <path d="M41 44 30 54l11 10m38-20 11 10-11 10" {...line} stroke={O} strokeWidth="4.5" />
        <path d="M66 40 54 68" {...line} stroke={B} strokeWidth="4.5" />
        <rect x="24" y="73" width="30" height="4" rx="2" fill={VL} />
        <rect x="58" y="73" width="16" height="4" rx="2" fill={YL} />
      </>
    ),
  },
  'en-it-database': {
    band: 'peach',
    draw: (
      <>
        <path d="M30 64v12a28 8 0 0 0 56 0V64z" fill={B} />
        <ellipse cx="58" cy="64" rx="28" ry="8" fill={BL} />
        <path d="M30 44v12a28 8 0 0 0 56 0V44z" fill={G} />
        <ellipse cx="58" cy="44" rx="28" ry="8" fill={GL} />
        <path d="M30 24v12a28 8 0 0 0 56 0V24z" fill={V} />
        <ellipse cx="58" cy="24" rx="28" ry="8" fill={VL} />
        <circle cx="38" cy="38" r="2" fill={W} />
        <circle cx="38" cy="58" r="2" fill={W} />
        <circle cx="38" cy="78" r="2" fill={W} />
        <path d={spark(102, 24, 10)} fill={Y} />
        <path d={spark(104, 62, 6)} fill={O} />
      </>
    ),
  },
  'en-it-git-teamwork': {
    band: 'sun',
    draw: (
      <>
        <path d="M96 86a10 10 0 0 1 20 0z" fill={G} />
        <circle cx="106" cy="64" r="7.5" fill={PE} />
        <path d="M70 86a15 15 0 0 1 30 0z" fill={V} stroke={GAP} strokeWidth="3" />
        <circle cx="85" cy="56" r="10" fill={PE} stroke={GAP} strokeWidth="3" />
        <path d="M24 84V14" {...line} stroke={B} strokeWidth="5" />
        <path d="M24 66c0-14 30-10 30-24S24 34 24 20" {...line} stroke={O} strokeWidth="5" />
        <circle cx="24" cy="84" r="7" fill={B} />
        <circle cx="24" cy="66" r="7" fill={B} />
        <circle cx="54" cy="42" r="7" fill={O} />
        <circle cx="24" cy="14" r="7" fill={G} />
        <circle cx="24" cy="84" r="2.5" fill={W} />
        <circle cx="24" cy="66" r="2.5" fill={W} />
        <circle cx="54" cy="42" r="2.5" fill={W} />
        <circle cx="24" cy="14" r="2.5" fill={W} />
      </>
    ),
  },
  'en-it-hardware': {
    band: 'rose',
    draw: (
      <>
        <path d="M38 24v-10m11 10v-10m11 10v-10m11 10v-10M38 76v10m11-10v10m11-10v10m11-10v10M28 34H18m10 11H18m10 11H18m10 11H18m64-33h10M82 45h10M82 56h10M82 67h10" {...line} stroke={Y} strokeWidth="4" />
        <rect x="28" y="24" width="54" height="52" rx="9" fill={G} />
        <rect x="40" y="36" width="30" height="28" rx="5" fill={GD} />
        <rect x="49" y="44" width="12" height="12" rx="3" fill={Y} />
        <rect x="100" y="26" width="12" height="48" rx="3" fill={B} />
        <rect x="103" y="32" width="6" height="8" rx="1.5" fill={BL} />
        <rect x="103" y="45" width="6" height="8" rx="1.5" fill={BL} />
        <rect x="103" y="58" width="6" height="8" rx="1.5" fill={BL} />
      </>
    ),
  },
  'en-it-interview': {
    band: 'mint',
    draw: (
      <>
        <rect x="14" y="14" width="46" height="68" rx="7" fill={W} />
        <circle cx="37" cy="34" r="9" fill={PE} />
        <path d="M25 56a12 10 0 0 1 24 0z" fill={B} />
        <rect x="23" y="62" width="28" height="4" rx="2" fill={BL} />
        <rect x="23" y="70" width="19" height="4" rx="2" fill={BL} />
        <path d="M78 50l-7 13 17-12z" fill={V} />
        <rect x="66" y="18" width="44" height="34" rx="12" fill={V} />
        <path d="M78 35l7 7 13-14" {...line} stroke={W} strokeWidth="4.5" />
        <rect x="76" y="62" width="36" height="22" rx="10" fill={O} />
        <circle cx="86" cy="73" r="2.5" fill={W} />
        <circle cx="94" cy="73" r="2.5" fill={W} />
        <circle cx="102" cy="73" r="2.5" fill={W} />
      </>
    ),
  },
  'en-it-meetings': {
    band: 'sky',
    draw: (
      <>
        <rect x="52" y="74" width="16" height="9" fill={BL} />
        <rect x="38" y="82" width="44" height="5" rx="2.5" fill={B} />
        <rect x="12" y="10" width="96" height="66" rx="9" fill={W} />
        <rect x="18" y="16" width="40" height="26" rx="5" fill={BL} />
        <rect x="62" y="16" width="40" height="26" rx="5" fill={YL} />
        <rect x="18" y="46" width="40" height="24" rx="5" fill={GL} />
        <rect x="62" y="46" width="40" height="24" rx="5" fill={VL} />
        <circle cx="38" cy="26" r="5.5" fill={B} />
        <path d="M28 42a10 9 0 0 1 20 0z" fill={B} />
        <circle cx="82" cy="26" r="5.5" fill={O} />
        <path d="M72 42a10 9 0 0 1 20 0z" fill={O} />
        <circle cx="38" cy="55" r="5.5" fill={GD} />
        <path d="M28 70a10 9 0 0 1 20 0z" fill={GD} />
        <circle cx="82" cy="55" r="5.5" fill={V} />
        <path d="M72 70a10 9 0 0 1 20 0z" fill={V} />
      </>
    ),
  },
  'en-it-web': {
    band: 'peach',
    draw: (
      <>
        <rect x="10" y="14" width="100" height="70" rx="9" fill={W} />
        <path d="M10 23a9 9 0 0 1 9-9h82a9 9 0 0 1 9 9v8H10z" fill={G} />
        <circle cx="20" cy="22.5" r="2.5" fill={W} />
        <circle cx="28" cy="22.5" r="2.5" fill={W} />
        <rect x="38" y="18.5" width="62" height="8" rx="4" fill={GL} />
        <circle cx="54" cy="58" r="18" fill={BL} />
        <ellipse cx="54" cy="58" rx="7.5" ry="18" fill="none" stroke={B} strokeWidth="2.5" />
        <path d="M36 58h36" stroke={B} strokeWidth="2.5" />
        <circle cx="54" cy="58" r="18" fill="none" stroke={B} strokeWidth="2.5" />
        <path d="M80 56l20 8-8.5 3L88 76z" fill={O} stroke={W} strokeWidth="2" strokeLinejoin="round" />
      </>
    ),
  },
  'zh-hsk1-an-uong': {
    band: 'mint',
    draw: (
      <>
        <path d="M34 26q-5-7 0-14m14 12q-5-7 0-14" {...line} stroke={BL} strokeWidth="3.5" />
        <path d="M56 46 90 8m-26 40 36-34" {...line} stroke={OD} strokeWidth="4" />
        <path d="M22 50q8-16 30-16t30 16z" fill={W} />
        <path d="M18 50h68a34 32 0 0 1-68 0z" fill={O} />
        <path d="M21 60h62" stroke={Y} strokeWidth="4" />
        <rect x="40" y="80" width="24" height="5" rx="2.5" fill={OD} />
        <path d="M90 62h24v8a12 12 0 0 1-24 0z" fill={G} />
        <ellipse cx="102" cy="62" rx="12" ry="3" fill={GD} />
        <rect x="94" y="82" width="16" height="4" rx="2" fill={GD} />
      </>
    ),
  },
  'zh-hsk1-chao-hoi': {
    band: 'lilac',
    draw: (
      <>
        <path d="M11 34q-6 10 0 20M4 28q-9 16 0 32" {...line} stroke={Y} strokeWidth="3.5" />
        <rect x="22" y="76" width="22" height="16" rx="4" fill={O} />
        <path d="M46 62l10-9" {...line} stroke={PE} strokeWidth="8" />
        <rect x="18" y="34" width="7" height="26" rx="3.5" fill={PE} />
        <rect x="26" y="28" width="7" height="30" rx="3.5" fill={PE} />
        <rect x="34" y="29" width="7" height="30" rx="3.5" fill={PE} />
        <rect x="42" y="35" width="7" height="26" rx="3.5" fill={PE} />
        <rect x="18" y="48" width="31" height="32" rx="11" fill={PE} />
        <path d="M72 46l-7 14 18-13z" fill={W} />
        <rect x="58" y="10" width="56" height="38" rx="14" fill={W} />
        <text x="86" y="38" fontSize="22" fill={GD} lang="zh-Hans" {...han}>
          你好
        </text>
      </>
    ),
  },
  'zh-hsk1-di-lai-noi-chon': {
    band: 'sky',
    draw: (
      <>
        <path d="M8 34l26-8v52L8 86z" fill={GL} />
        <path d="M34 26l28 8v52l-28-8z" fill={W} />
        <path d="M62 34l26-8v52l-26 8z" fill={GL} />
        <path d="M16 74q16-22 32-8t24-18" {...line} stroke={B} strokeWidth="3" strokeDasharray="1 7" />
        <path d="M76 6a14 14 0 0 1 14 14c0 11-14 24-14 24S62 31 62 20A14 14 0 0 1 76 6z" fill={O} />
        <circle cx="76" cy="20" r="5.5" fill={W} />
        <circle cx="91" cy="86" r="4" fill={OD} />
        <circle cx="107" cy="86" r="4" fill={OD} />
        <rect x="82" y="60" width="34" height="24" rx="6" fill={Y} />
        <rect x="87" y="65" width="10" height="8" rx="2" fill={W} />
        <rect x="101" y="65" width="10" height="8" rx="2" fill={W} />
      </>
    ),
  },
  'zh-hsk1-dong-tu': {
    band: 'sun',
    draw: (
      <>
        <path d="M8 28h20M4 44h16m-8 16h12" {...line} stroke={O} strokeWidth="3.5" />
        <rect x="18" y="86" width="94" height="4" rx="2" fill={G} />
        <path d="M60 58 46 72l-16-3" {...line} stroke={OD} strokeWidth="8" />
        <path d="M66 38 52 44l-6 12" {...line} stroke={BL} strokeWidth="6.5" />
        <path d="M60 58l16 8-3 18" {...line} stroke={O} strokeWidth="8" />
        <path d="M70 34 60 58" {...line} stroke={B} strokeWidth="11" />
        <path d="M70 38l14 9 9-9" {...line} stroke={B} strokeWidth="6.5" />
        <circle cx="76" cy="20" r="9" fill={PE} />
        <path d="M67 18a9 9 0 0 1 17-3q-9-2-17 3z" fill={OD} />
        <path d="M24 67l-6 3m53 16h10" {...line} stroke={V} strokeWidth="6" />
      </>
    ),
  },
  'zh-hsk1-gia-dinh-nha': {
    band: 'mint',
    draw: (
      <>
        <path d="M100 32c-11-8-13-14-9-19 3-3 8-1 9 3 1-4 6-6 9-3 4 5 2 11-9 19z" fill={P} />
        <rect x="28" y="52" width="60" height="32" rx="2" fill={W} />
        <rect x="28" y="52" width="7" height="32" fill={P} />
        <rect x="81" y="52" width="7" height="32" fill={P} />
        <rect x="50" y="60" width="16" height="24" rx="2" fill={G} />
        <circle cx="62" cy="73" r="1.5" fill={Y} />
        <path d="M12 48q16-3 22-16h48q6 13 22 16l-4 7H16z" fill={O} stroke={O} strokeWidth="2" strokeLinejoin="round" />
        <rect x="36" y="24" width="44" height="8" rx="4" fill={OD} />
        <path d="M21 55v5m74-5v5" stroke={OD} strokeWidth="2" />
        <rect x="16.5" y="60" width="9" height="12" rx="4.5" fill={Y} />
        <rect x="90.5" y="60" width="9" height="12" rx="4.5" fill={Y} />
        <rect x="10" y="84" width="100" height="4" rx="2" fill={GD} />
      </>
    ),
  },
  'zh-hsk1-so-thoi-gian': {
    band: 'peach',
    draw: (
      <>
        <circle cx="42" cy="48" r="30" fill={W} stroke={V} strokeWidth="6" />
        <path d="M42 25v5m0 36v5M19 48h5m36 0h5" {...line} stroke={VL} strokeWidth="3.5" />
        <path d="M42 48V32" {...line} stroke={N} strokeWidth="4.5" />
        <path d="M42 48l13 7" {...line} stroke={O} strokeWidth="4.5" />
        <circle cx="42" cy="48" r="3.5" fill={N} />
        <rect x="86" y="8" width="24" height="24" rx="7" fill={Y} />
        <rect x="86" y="36" width="24" height="24" rx="7" fill={G} />
        <rect x="86" y="64" width="24" height="24" rx="7" fill={B} />
        <text x="98" y="25.5" fontSize="15" fill={K} lang="zh-Hans" {...han}>
          一
        </text>
        <text x="98" y="53.5" fontSize="15" fill={W} lang="zh-Hans" {...han}>
          二
        </text>
        <text x="98" y="81.5" fontSize="15" fill={W} lang="zh-Hans" {...han}>
          三
        </text>
      </>
    ),
  },
  'zh-hsk2-hang-ngay': {
    band: 'rose',
    draw: (
      <>
        <circle cx="26" cy="28" r="10" fill={Y} />
        <circle cx="70" cy="28" r="10" fill={Y} />
        <path d="M32 74l-6 10m44-10 6 10" {...line} stroke={B} strokeWidth="5.5" />
        <rect x="44.5" y="16" width="7" height="10" rx="2" fill={B} />
        <circle cx="48" cy="52" r="26" fill={W} stroke={B} strokeWidth="6" />
        <path d="M48 52V37m0 15h11" {...line} stroke={N} strokeWidth="4" />
        <path d="M96 64 93 32" {...line} stroke={V} strokeWidth="4.5" />
        <rect x="87" y="22" width="10" height="13" rx="3" fill={W} />
        <path d="M104 64l4-26" {...line} stroke={G} strokeWidth="4.5" />
        <rect x="104" y="27" width="9" height="13" rx="3" fill={W} />
        <rect x="88" y="58" width="24" height="28" rx="5" fill={O} />
        <rect x="88" y="66" width="24" height="5" fill={OD} />
      </>
    ),
  },
  'zh-hsk2-mua-sam-suc-khoe': {
    band: 'sun',
    draw: (
      <>
        <path d="M30 38v-8a11 11 0 0 1 22 0v8" {...line} stroke={OD} strokeWidth="4.5" />
        <path d="M16 36h50l4 50H12z" fill={O} stroke={O} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="41" cy="62" r="11" fill={W} />
        <text x="41" y="68" fontSize="16" fontWeight="800" textAnchor="middle" fill={OD}>
          ¥
        </text>
        <rect x="74" y="20" width="40" height="40" rx="11" fill={W} />
        <rect x="90" y="28" width="8" height="24" rx="2.5" fill={G} />
        <rect x="82" y="36" width="24" height="8" rx="2.5" fill={G} />
        <rect x="78" y="70" width="34" height="14" rx="7" fill={B} />
        <path d="M95 70h10a7 7 0 0 1 0 14H95z" fill={BL} />
      </>
    ),
  },
  'zh-hsk2-truong-lop-cong-viec': {
    band: 'sky',
    draw: (
      <>
        <path d="M24 66l-6 20m52-20 6 20" {...line} stroke={OD} strokeWidth="4.5" />
        <rect x="10" y="10" width="74" height="54" rx="6" fill={GD} stroke={O} strokeWidth="4.5" />
        <text x="47" y="48" fontSize="30" fill={W} lang="zh-Hans" {...han}>
          学
        </text>
        <rect x="24" y="64" width="46" height="5" rx="2" fill={OD} />
        <g transform="rotate(24 100 50)">
          <rect x="94" y="16" width="12" height="8" rx="3" fill={P} />
          <rect x="94" y="23" width="12" height="42" fill={Y} />
          <path d="M94 65h12l-6 13z" fill={PE} />
          <path d="M97.5 72.5h5L100 78z" fill={K} />
        </g>
      </>
    ),
  },
  'zh-hsk3-cam-xuc': {
    band: 'lilac',
    draw: (
      <>
        <path d="M46 86C16 64 8 44 19 30c9-10 22-7 27 4 5-11 18-14 27-4 11 14 3 34-27 56z" fill={P} />
        <path d="M32 48q5-6 10 0m9 0q5-6 10 0" {...line} stroke={K} strokeWidth="3.2" />
        <path d="M38 60q8 8 16 0" {...line} stroke={K} strokeWidth="3.2" />
        <path d="M84 52v7m10-5v7m10-9v7" {...line} stroke={B} strokeWidth="3.5" />
        <circle cx="84" cy="34" r="8" fill={BL} />
        <circle cx="95" cy="28" r="10" fill={BL} />
        <circle cx="105" cy="35" r="8" fill={BL} />
        <rect x="78" y="33" width="34" height="11" rx="5.5" fill={BL} />
        <path d={spark(96, 78, 9)} fill={Y} />
      </>
    ),
  },
  'zh-hsk3-cong-viec': {
    band: 'peach',
    draw: (
      <>
        <rect x="58" y="44" width="26" height="40" rx="3" fill={G} />
        <rect x="63" y="50" width="6" height="7" rx="1.5" fill={GL} />
        <rect x="73" y="50" width="6" height="7" rx="1.5" fill={GL} />
        <rect x="63" y="62" width="6" height="7" rx="1.5" fill={GL} />
        <rect x="73" y="62" width="6" height="7" rx="1.5" fill={GL} />
        <rect x="16" y="14" width="44" height="70" rx="4" fill={B} />
        {[22, 34, 46].flatMap((x) => [22, 34, 46, 58].map((y) => <rect key={`${x} ${y}`} x={x} y={y} width="8" height="8" rx="2" fill={(x + y) % 24 === 8 ? Y : BL} />))}
        <rect x="33" y="72" width="10" height="12" rx="2" fill={W} />
        <rect x="8" y="84" width="84" height="4" rx="2" fill={GD} />
        <path d="M102 4v18" stroke={O} strokeWidth="3.5" strokeLinecap="round" />
        <rect x="88" y="20" width="28" height="38" rx="6" fill={W} />
        <circle cx="102" cy="33" r="6" fill={PE} />
        <rect x="94" y="44" width="16" height="3.5" rx="1.75" fill={BL} />
        <rect x="96" y="50" width="12" height="3.5" rx="1.75" fill={BL} />
      </>
    ),
  },
  'zh-it-co-ban': {
    band: 'mint',
    draw: (
      <>
        <rect x="42" y="62" width="12" height="12" fill={VL} />
        <rect x="30" y="72" width="36" height="5" rx="2.5" fill={VL} />
        <rect x="10" y="10" width="76" height="54" rx="8" fill={W} />
        <rect x="15" y="15" width="66" height="44" rx="5" fill={V} />
        <text x="48" y="47" fontSize="27" fill={W} lang="zh-Hans" {...han}>
          码
        </text>
        <rect x="80" y="54" width="32" height="32" rx="8" fill={OD} stroke={GAP} strokeWidth="3" />
        <rect x="80" y="50" width="32" height="31" rx="8" fill={O} />
        <text x="96" y="72.5" fontSize="18" fill={W} lang="zh-Hans" {...han}>
          中
        </text>
      </>
    ),
  },
}

/** A person's own deck: their notebook and pencil. */
const OWN: ReactNode = (
  <>
    <rect x="22" y="12" width="56" height="72" rx="7" fill={O} />
    <path d="M22 19a7 7 0 0 1 7-7h7v72h-7a7 7 0 0 1-7-7z" fill={OD} />
    <rect x="44" y="26" width="26" height="15" rx="4" fill={W} />
    <rect x="48" y="31.5" width="18" height="4" rx="2" fill={YL} />
    <path d="M44 54h26m-26 10h18" {...line} stroke={OD} strokeWidth="3.5" />
    <g transform="rotate(28 96 50)">
      <rect x="90" y="14" width="12" height="8" rx="3" fill={P} />
      <rect x="90" y="21" width="12" height="44" fill={B} />
      <path d="M90 65h12l-6 13z" fill={PE} />
      <path d="M93.5 72.5h5L96 78z" fill={K} />
    </g>
    <path d={spark(100, 16, 8)} fill={Y} />
  </>
)

/** A shared deck this file has no picture for yet: a fan of cards. */
const CARDS: ReactNode = (
  <>
    <g transform="rotate(-14 40 60)">
      <rect x="18" y="24" width="40" height="54" rx="7" fill={B} />
      <text x="38" y="60" fontSize="24" fontWeight="800" textAnchor="middle" fill={W}>
        A
      </text>
    </g>
    <g transform="rotate(14 82 60)">
      <rect x="62" y="24" width="40" height="54" rx="7" fill={G} />
      <text x="82" y="60" fontSize="22" fill={W} lang="zh-Hans" {...han}>
        文
      </text>
    </g>
    <rect x="40" y="14" width="40" height="56" rx="7" fill={W} stroke={GAP} strokeWidth="3" />
    <path d="M56 28v8c0 2-1 3-2 5l-6 10c-2 4 0 8 4 8h16c4 0 6-4 4-8l-6-10c-1-2-2-3-2-5v-8z" fill={O} />
    <rect x="53" y="25" width="14" height="5" rx="2.5" fill={OD} />
    <path d={spark(98, 16, 7)} fill={Y} />
  </>
)

function hash(text: string) {
  let sum = 0
  for (const char of text) sum = (sum * 31 + char.charCodeAt(0)) >>> 0
  return sum
}

type Source = { id: string; slug?: string | null; owned: boolean }

const pick = (deck: Source): Art => {
  const known = deck.slug ? ART[deck.slug] : undefined
  return known ?? { band: BANDS[hash(deck.id) % BANDS.length]!, draw: deck.owned ? OWN : CARDS }
}

/** The class for the coloured band behind a deck's picture. */
export const deckBand = (deck: Source) => BAND_CLASS[pick(deck).band]

/** The picture of a deck. Decorative: the title is always written next to it. */
export function DeckArt({ deck, className = '' }: { deck: Source; className?: string }) {
  return (
    <svg viewBox="0 0 120 96" aria-hidden="true" focusable="false" className={`deck-art ${className}`}>
      {pick(deck).draw}
    </svg>
  )
}

