import type { CSSProperties } from "react"
import { SHAPES, type Shape } from "@/lib/shapes"
import { fill, type Tone } from "@/lib/sky"

type ArtProps = {
  "data-gone"?: string
  shape: Shape
  tone: Tone
  className?: string
  style?: CSSProperties
}

/** One flat shape on its square. Decorative: say what it means beside it. */
export function Tile({ shape, tone, ...svg }: ArtProps) {
  const { main, ink, stroke, under, inset } = SHAPES[shape]
  const colour = <path d={main} fill={fill(tone)} />
  const mark =
    ink &&
    (stroke ? (
      <path d={ink} fill="none" stroke="var(--ink)" strokeWidth={stroke} />
    ) : (
      <path d={ink} fill="var(--ink)" />
    ))
  return (
    <svg viewBox="0 0 100 100" aria-hidden {...svg}>
      <g transform={inset ? "translate(7 7) scale(.86)" : undefined}>
        {under && mark}
        {colour}
        {!under && mark}
      </g>
    </svg>
  )
}
