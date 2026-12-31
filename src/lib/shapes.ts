// The tile alphabet from the Loop design system, on a 100 × 100 square. Snow
// and the cloudy night are drawn here in the same language; the system's set
// has neither.

type Plain = "square" | "circle" | "arch" | "corner" | "bite" | "leaf" | "diamond" | "drop"

type Picture = "sun" | "suncloud" | "cloud" | "rain" | "snow" | "storm" | "wind" | "fog" | "moon" | "mooncloud"

export type Shape = Plain | Picture

type Drawing = {
  main: string
  /** Where a label sits, always on the filled part, in % */
  label: [number, number]
  ink?: string
  /** Ink drawn as a line of this width instead of a fill */
  stroke?: number
  /** Ink goes behind the colour */
  under?: boolean
  /** Pictures sit inside their square so neighbours never touch */
  inset?: boolean
}

const ring = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`

const rays = (x: number, y: number, from: number, to: number, w: number) => {
  let d = ""
  for (let i = 0; i < 8; i++) {
    const c = Math.cos((i / 8) * Math.PI * 2)
    const s = Math.sin((i / 8) * Math.PI * 2)
    const at = (u: number, v: number) => `${(x + u * c - v * s).toFixed(1)} ${(y + u * s + v * c).toFixed(1)}`
    d += `M${at(from, -w)}L${at(to, -w)}L${at(to, w)}L${at(from, w)}Z`
  }
  return d
}

const cloud = (x: number, y: number, k: number) =>
  ring(x + 22 * k, y + 42 * k, 20 * k) +
  ring(x + 47 * k, y + 30 * k, 28 * k) +
  ring(x + 76 * k, y + 41 * k, 21 * k) +
  `M${x + 22 * k} ${y + 30 * k}H${x + 76 * k}V${y + 62 * k}H${x + 22 * k}Z`

const raindrop = (x: number, y: number) => `M${x} ${y}L${x + 7} ${y + 13}A7.8 7.8 0 1 1 ${x - 7} ${y + 13}Z`

// A flake is a square on its point, crossed by a bar each way
const flake = (x: number, y: number, r = 9) => {
  const t = 2.4
  const bar = (a: number) => {
    const c = Math.cos(a)
    const s = Math.sin(a)
    const at = (u: number, v: number) => `${(x + u * c - v * s).toFixed(1)} ${(y + u * s + v * c).toFixed(1)}`
    return `M${at(-r, -t)}L${at(r, -t)}L${at(r, t)}L${at(-r, t)}Z`
  }
  return bar(0) + bar(Math.PI / 3) + bar((2 * Math.PI) / 3)
}

const crescent = "M70 4A50 50 0 1 0 96 70A40 40 0 0 1 70 4Z"

export const SHAPES: Record<Shape, Drawing> = {
  square: { main: "M0 0H100V100H0Z", label: [50, 50] },
  circle: {
    main: "M50 0A50 50 0 1 1 50 100A50 50 0 1 1 50 0Z",
    label: [50, 50],
  },
  arch: { main: "M0 100V50A50 50 0 0 1 100 50V100Z", label: [50, 54] },
  corner: { main: "M0 0H100V50A50 50 0 0 1 50 100H0Z", label: [48, 48] },
  bite: { main: "M0 0H100V50A50 50 0 0 0 50 100H0Z", label: [38, 36] },
  leaf: {
    main: "M0 100A100 100 0 0 1 100 0A100 100 0 0 1 0 100Z",
    label: [50, 50],
  },
  diamond: { main: "M50 0L100 50L50 100L0 50Z", label: [50, 50] },
  drop: { main: "M50 0H100V50A50 50 0 1 1 50 0Z", label: [50, 51] },

  sun: {
    main: ring(50, 50, 32) + rays(50, 50, 38, 50, 5),
    label: [50, 50],
    inset: true,
  },
  suncloud: {
    main: cloud(3, 32, 0.95),
    label: [48, 69],
    ink: ring(72, 27, 15) + rays(72, 27, 19, 27, 3),
    under: true,
    inset: true,
  },
  mooncloud: {
    main: cloud(3, 32, 0.95),
    label: [48, 69],
    ink: "M80 2A22 22 0 1 0 96 34A18 18 0 0 1 80 2Z",
    under: true,
    inset: true,
  },
  cloud: { main: cloud(1, 18, 1), label: [49, 56], inset: true },
  rain: {
    main: cloud(1, 1, 1),
    label: [49, 41],
    ink: raindrop(24, 71) + raindrop(50, 77) + raindrop(76, 71),
    inset: true,
  },
  snow: {
    main: cloud(1, 1, 1),
    label: [49, 41],
    ink: flake(24, 79) + flake(50, 87) + flake(76, 79),
    inset: true,
  },
  storm: {
    main: cloud(1, 1, 1),
    label: [49, 40],
    ink: "M54 57L33 82H48L41 100L68 73H53L62 57Z",
    inset: true,
  },
  fog: {
    main: cloud(1, 1, 1),
    label: [49, 41],
    ink: "M4 70H96V78H4ZM18 86H82V94H18Z",
    inset: true,
  },
  wind: {
    main: "M0 34H81A17 17 0 0 1 81 68H0Z",
    label: [47, 51],
    ink: "M10 24H66A10 10 0 1 0 56 14M24 79H76A9 9 0 1 1 67 88",
    stroke: 8,
    inset: true,
  },
  moon: {
    main: crescent,
    label: [34, 55],
    ink: "M80 14L85 24L95 29L85 34L80 44L75 34L65 29L75 24Z",
    inset: true,
  },
}

/** What a tile shows before the forecast lands, by position */
const PLAIN: Plain[] = ["corner", "circle", "leaf", "arch", "square", "drop", "bite", "diamond"]
export const plainAt = (i: number) => PLAIN[(i * 5 + (i >> 2)) % PLAIN.length]
