import type { ReactNode } from "react"

// Solid black figures for the colour cards, 100 high.

const times = <T,>(n: number, draw: (i: number) => T) => Array.from({ length: n }, (_, i) => draw(i))

type Glyph = { width: number; art: ReactNode; turns?: boolean }

const GLYPHS = {
  rays: {
    width: 100,
    turns: true,
    art: (
      <>
        {times(8, (i) => (
          <rect key={i} x="44" width="12" height="27" transform={`rotate(${i * 45} 50 50)`} />
        ))}
        <circle cx="50" cy="50" r="17" />
      </>
    ),
  },
  petals: {
    width: 100,
    turns: true,
    art: times(4, (i) => (
      <path key={i} d="M50 50C20 40 20 0 50 0C80 0 80 40 50 50Z" transform={`rotate(${i * 90} 50 50)`} />
    )),
  },
  bars: {
    width: 190,
    art: [38, 62, 84, 100, 76, 50, 30].map((h, i) => <rect key={i} x={i * 28} y={100 - h} width="16" height={h} />),
  },
  steps: {
    width: 180,
    art: [70, 52, 26, 0, 20, 58].map((y, i) => <circle key={i} cx={15 + i * 30} cy={15 + y} r="15" />),
  },
  halves: {
    width: 200,
    art: times(4, (i) => (
      <path
        key={i}
        d={i % 2 ? "M0 50A25 50 0 0 0 50 50Z" : "M0 50A25 50 0 0 1 50 50Z"}
        transform={`translate(${i * 50} 0)`}
      />
    )),
  },
  phases: {
    width: 210,
    art: (
      <>
        <circle cx="35" cy="50" r="35" />
        <path d="M110 15A35 35 0 0 0 110 85Z" />
        <path d="M165 15A35 35 0 0 0 165 85A48 48 0 0 1 165 15Z" />
      </>
    ),
  },
} satisfies Record<string, Glyph>

export type GlyphName = keyof typeof GLYPHS

export function Glyph({ name }: { name: GlyphName }) {
  const { width, art, turns }: Glyph = GLYPHS[name]
  return (
    <svg viewBox={`0 0 ${width} 100`} fill="currentColor" aria-hidden data-turn={turns ? "" : undefined}>
      {art}
    </svg>
  )
}
