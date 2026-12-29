export type Mood = 'hello' | 'happy' | 'sleepy' | 'sad'

type Props = {
  mood?: Mood
  /** Width in pixels; the height follows (10:11). */
  size?: number
  /** No floating, blinking or waving. For small or repeated uses. Reduced motion turns it off anyway. */
  still?: boolean
  /** Give a label only when the picture says something the text around it does not. */
  label?: string
  className?: string
}

const DARK = '#3a1a05'
const ORANGE = '#ff7a1a'
const SHADE = '#e2620c'

function Eyes({ mood }: { mood: Mood }) {
  if (mood === 'happy') {
    return (
      <g fill="none" stroke={DARK} strokeWidth="5" strokeLinecap="round">
        <path d="M56 109q8-11 16 0" />
        <path d="M88 109q8-11 16 0" />
      </g>
    )
  }
  if (mood === 'sleepy') {
    return (
      <g fill="none" stroke={DARK} strokeWidth="5" strokeLinecap="round">
        <path d="M56 105q8 8 16 0" />
        <path d="M88 105q8 8 16 0" />
      </g>
    )
  }
  const y = mood === 'sad' ? 107 : 105
  return (
    <g>
      <g className="mascot-blink">
        <ellipse cx="64" cy={y} rx="7" ry="8.5" fill={DARK} />
        <ellipse cx="96" cy={y} rx="7" ry="8.5" fill={DARK} />
        <circle cx="66.5" cy={y - 3.5} r="2.6" fill="#fff" />
        <circle cx="98.5" cy={y - 3.5} r="2.6" fill="#fff" />
      </g>
      {mood === 'sad' && (
        <g fill="none" stroke={DARK} strokeWidth="4" strokeLinecap="round">
          <path d="M54 94l13-5" />
          <path d="M106 94l-13-5" />
        </g>
      )}
    </g>
  )
}

function Mouth({ mood }: { mood: Mood }) {
  if (mood === 'sleepy') return <ellipse cx="80" cy="122" rx="4.5" ry="5.5" fill={DARK} />
  if (mood === 'sad') return <path d="M70 126q10-9 20 0" fill="none" stroke={DARK} strokeWidth="4.5" strokeLinecap="round" />
  return (
    <g>
      <path d="M67 116h26c0 9-5.5 15-13 15s-13-6-13-15z" fill={DARK} stroke={DARK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M73 127.500c2-3.5 12-3.5 14 0-1.8 2.2-4.2 3.5-7 3.500s-5.2-1.3-7-3.500z" fill="#ff8f8f" />
    </g>
  )
}

const CAP_TILT: Record<Mood, number> = { hello: -8, happy: -8, sleepy: -17, sad: -3 }

/**
 * The flask from the logo with a face. Drawn here, no outside art.
 * Use it sparingly: landing, sign-in, the main card of the home page, empty and finished screens.
 */
export function Mascot({ mood = 'hello', size = 160, still = false, label, className = '' }: Props) {
  return (
    <svg
      viewBox="0 0 160 176"
      width={size}
      height={(size * 176) / 160}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      className={`mascot ${still ? '' : 'mascot-live'} ${className}`}
    >
      <ellipse cx="80" cy="170" rx="46" ry="5" className="fill-ink/10" />
      <g className="mascot-body">
        {mood === 'hello' && (
          <path className="mascot-wave" d="M124 124q15-5 22-24" fill="none" stroke={ORANGE} strokeWidth="11" strokeLinecap="round" />
        )}
        <path
          d="M66 50v18c0 6-3 10-7 15-15 18-28 37-34 55-5 13 3 26 17 26h76c14 0 22-13 17-26-6-18-19-37-34-55-4-5-7-9-7-15V50z"
          fill={ORANGE}
        />
        <path d="M118 164H42c-9 0-15.6-5.4-17.7-12.400C29 156 36 158 44 158h72c8 0 15-2 19.7-6.400C133.6 158.6 127 164 118 164z" fill={SHADE} />
        <path
          d="M40.5 136c12-8.5 26-7.5 39.5 2 13.5-9.5 27.5-10.5 39.5-2l4.3 6.700c3.3 5.2-.4 11.3-6.3 11.300h-75c-5.9 0-9.6-6.1-6.3-11.300z"
          fill="#1f6fe5"
        />
        <path d="M46 141.500c10-5 22-4 34 4 12-8 24-9 34-4" fill="none" stroke="#9cc6ff" strokeWidth="3" strokeLinecap="round" />
        <path d="M80 139.500v13" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M58 90q-7 8-11 16" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="6" strokeLinecap="round" />
        <rect x="56" y="40" width="48" height="15" rx="7.5" fill={ORANGE} />
        <rect x="56" y="48" width="48" height="7" rx="3.5" fill={SHADE} />
        <circle cx="50" cy="120" r="6.5" fill="#ffab73" />
        <circle cx="110" cy="120" r="6.5" fill="#ffab73" />
        <Eyes mood={mood} />
        <Mouth mood={mood} />
        {mood === 'sad' && <path d="M51 114c-4 6-5 9-5 11a5 5 0 0 0 10 0c0-2-1-5-5-11z" fill="#6fb0ff" />}
        <g transform={`rotate(${CAP_TILT[mood]} 80 42)`}>
          <path d="M59 27h42v15c-13.5 6.5-28.5 6.5-42 0z" fill="#12804c" />
          <path d="M80 6l44 17-44 17-44-17z" fill="#1fae6a" />
          <circle cx="80" cy="23" r="3.5" fill="#12804c" />
          <path d="M80 23l32 1v17" fill="none" stroke="#f7b500" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="108.5" y="39" width="7" height="11" rx="3" fill="#f7b500" />
        </g>
      </g>
      {mood === 'happy' && (
        <g fill="#f7b500">
          <path d="M22 62l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
          <path d="M142 70l2.2 6 6 2.2-6 2.2-2.2 6-2.2-6-6-2.2 6-2.200z" />
        </g>
      )}
      {mood === 'sleepy' && (
        <g className="fill-muted" fontWeight="800">
          <text x="122" y="70" fontSize="20">
            z
          </text>
          <text x="136" y="52" fontSize="15">
            z
          </text>
        </g>
      )}
    </svg>
  )
}
