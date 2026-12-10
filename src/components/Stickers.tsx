import { memo, type ReactNode, type SVGProps } from 'react'

/**
 * Die-cut stickers scattered over the wall. All original, hand-built SVG:
 * every sticker is an ink line, a fat white "die-cut" border, then the coloured art.
 * (The offset shadow is added by CSS so it can grow while a sticker is held.)
 */
const INK = '#1a1917'
const SUN = '#f2b544'
const ACCENT = '#df5530'

type Shape = (p: SVGProps<SVGElement>) => ReactNode

/** draws a silhouette three times: outer ink line → white die-cut border → coloured fill */
function Die({ shape, fill }: { shape: Shape; fill: string }) {
  return (
    <>
      {shape({ fill: INK, stroke: INK, strokeWidth: 15, strokeLinejoin: 'round' })}
      {shape({ fill: '#fff', stroke: '#fff', strokeWidth: 10.5, strokeLinejoin: 'round' })}
      {shape({ fill, stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' })}
    </>
  )
}

const P = (d: string): Shape => (p) => <path d={d} {...(p as SVGProps<SVGPathElement>)} />

function starPath(cx: number, cy: number, ro: number, ri: number, n: number, rot = -90) {
  let d = ''
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? ri : ro
    const a = ((rot + (i * 180) / n) * Math.PI) / 180
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)} `
  }
  return d + 'Z'
}

const line = { stroke: INK, strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const

export interface StickerDef {
  id: string
  w: number
  h: number
  vb: string
  art: ReactNode
}

export const STICKERS: StickerDef[] = [
  {
    id: 'star',
    w: 108,
    h: 108,
    vb: '0 0 120 120',
    art: (
      <>
        <Die shape={P(starPath(60, 63, 48, 22, 5))} fill={SUN} />
        <circle cx="52" cy="62" r="3.2" fill={INK} />
        <circle cx="68" cy="62" r="3.2" fill={INK} />
        <path d="M53 71 Q60 77 67 71" {...line} />
      </>
    ),
  },
  {
    id: 'heart',
    w: 100,
    h: 100,
    vb: '0 0 120 120',
    art: (
      <>
        <Die shape={P('M60 102 C22 78 10 54 24 36 C36 21 53 25 60 39 C67 25 84 21 96 36 C110 54 98 78 60 102 Z')} fill="#ef8a9a" />
        <ellipse cx="37" cy="46" rx="5.5" ry="9" transform="rotate(-35 37 46)" fill="#fff" opacity=".85" />
      </>
    ),
  },
  {
    id: 'batch',
    w: 188,
    h: 70,
    vb: '0 0 200 76',
    art: (
      <>
        <Die shape={(p) => <rect x="10" y="10" width="180" height="56" rx="28" {...(p as SVGProps<SVGRectElement>)} />} fill={ACCENT} />
        <text x="100" y="45" textAnchor="middle" fontFamily="Inter Tight Variable, sans-serif" fontWeight="800" fontSize="17" letterSpacing="1" fill="#fff">
          CLASS OF 2027
        </text>
      </>
    ),
  },
  {
    id: 'cap',
    w: 104,
    h: 104,
    vb: '0 0 120 120',
    art: (
      <>
        <Die shape={(p) => <circle cx="60" cy="60" r="47" {...(p as SVGProps<SVGCircleElement>)} />} fill="#e6edf4" />
        <path d="M37 62 V77 Q60 91 83 77 V62 L60 71 Z" fill={INK} />
        <path d="M60 33 L101 51 L60 69 L19 51 Z" fill={INK} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <path d="M60 51 L91 57 V78" stroke={SUN} strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x="87.5" y="76" width="7" height="13" rx="2" fill={SUN} />
      </>
    ),
  },
  {
    id: 'core',
    w: 176,
    h: 64,
    vb: '0 0 200 72',
    art: (
      <>
        <Die shape={(p) => <rect x="10" y="10" width="180" height="52" rx="26" {...(p as SVGProps<SVGRectElement>)} />} fill="#8fae8b" />
        <text x="107" y="44" textAnchor="middle" fontFamily="Instrument Serif, Georgia, serif" fontStyle="italic" fontSize="27" fill="#fff">
          core memory
        </text>
        <path d={starPath(28, 36, 8, 3, 4, 0)} fill="#fff" />
      </>
    ),
  },
  {
    id: 'coffee',
    w: 96,
    h: 96,
    vb: '0 0 120 120',
    art: (
      <>
        <Die shape={(p) => <circle cx="60" cy="60" r="47" {...(p as SVGProps<SVGCircleElement>)} />} fill="#f7efd6" />
        <path d="M76 58 h5 a9 9 0 0 1 0 18 h-6" {...line} />
        <path d="M36 50 H80 L76 88 Q75 93 70 93 H46 Q41 93 40 88 Z" fill="#fffdf8" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M38.6 63 H77.6 L76.4 75 H39.8 Z" fill={ACCENT} />
        <path d="M50 42 q-5 -6 0 -12 q5 -6 0 -12 M62 42 q-5 -6 0 -12 q5 -6 0 -12" {...line} strokeWidth={2.5} />
      </>
    ),
  },
  {
    id: 'plane',
    w: 110,
    h: 100,
    vb: '0 0 120 110',
    art: (
      <>
        <Die shape={P('M12 58 L108 14 L80 98 L58 72 Z')} fill="#cfe0f0" />
        <path d="M58 72 L56 94 L68 82" fill="#9fbfdc" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M58 72 L108 14" {...line} />
      </>
    ),
  },
  {
    id: 'bolt',
    w: 84,
    h: 104,
    vb: '0 0 100 124',
    art: <Die shape={P('M60 10 L18 70 H48 L38 114 L84 50 H54 Z')} fill={SUN} />,
  },
  {
    id: 'besties',
    w: 128,
    h: 100,
    vb: '0 0 140 110',
    art: (
      <>
        <Die shape={P('M22 12 H118 Q130 12 130 24 V68 Q130 80 118 80 H58 L34 100 L39 80 H22 Q10 80 10 68 V24 Q10 12 22 12 Z')} fill="#fffdf8" />
        <text x="70" y="58" textAnchor="middle" fontFamily="Instrument Serif, Georgia, serif" fontStyle="italic" fontSize="36" fill={INK}>
          besties
        </text>
      </>
    ),
  },
  {
    id: 'sun',
    w: 108,
    h: 108,
    vb: '0 0 120 120',
    art: (
      <>
        <Die shape={P(starPath(60, 60, 50, 36, 12))} fill={SUN} />
        <circle cx="60" cy="60" r="25" fill="#f4893b" stroke={INK} strokeWidth="3" />
        <path d="M49 58 q4 -4 8 0 M63 58 q4 -4 8 0" {...line} strokeWidth={2.6} />
        <path d="M52 66 Q60 73 68 66" {...line} strokeWidth={2.6} />
      </>
    ),
  },
  {
    id: 'notes',
    w: 94,
    h: 94,
    vb: '0 0 120 120',
    art: (
      <>
        <Die shape={(p) => <circle cx="60" cy="60" r="47" {...(p as SVGProps<SVGCircleElement>)} />} fill="#ece7f3" />
        <path d="M49 79 V39 L83 32 V72" {...line} strokeWidth={3.4} />
        <path d="M49 46 L83 39" {...line} strokeWidth={6} />
        <ellipse cx="42" cy="80" rx="8" ry="6" transform="rotate(-20 42 80)" fill={INK} />
        <ellipse cx="76" cy="73" rx="8" ry="6" transform="rotate(-20 76 73)" fill={INK} />
      </>
    ),
  },
]

export const stickerById = new Map(STICKERS.map((s) => [s.id, s]))

export const StickerArt = memo(function StickerArt({ id }: { id: string }) {
  const s = stickerById.get(id)
  if (!s) return null
  return (
    <svg viewBox={s.vb} className="sticker-svg" aria-hidden overflow="visible">
      {s.art}
    </svg>
  )
})
