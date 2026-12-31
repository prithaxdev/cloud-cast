import { Fragment, useState, type CSSProperties, type KeyboardEvent } from "react"
import { plainAt, SHAPES, type Shape } from "@/lib/shapes"
import type { Tone } from "@/lib/sky"
import { Num } from "./num"
import { Tile } from "./tile"

type MosaicCell = {
  shape: Shape
  tone: Tone
  label: string
  /** The whole cell in words, for screen readers */
  name: string
}

type Props = {
  columns: number
  count: number
  /** Null while the forecast is on its way: the tiles turn until it lands */
  cells: MosaicCell[] | null
  /** Another forecast is on its way, so these tiles are about to change */
  busy: boolean
  /** Changes with every forecast, to replay the wave */
  wave: number
  selected: number
  onPick: (index: number) => void
  label: string
}

const WAITING: Tone[] = ["lime", "sky", "apricot", "sage", "coral", "steel", "lime-light"]

// Coming back to the page shouldn't replay a wave already seen.
let lastWave = 0

export function Mosaic({ columns, count, cells, busy, wave, selected, onPick, label }: Props) {
  const [seen] = useState(lastWave)
  // The forecast before this one stays just long enough to leave.
  const [shown, setShown] = useState({ wave, cells, old: null as MosaicCell[] | null })
  if (shown.wave !== wave) setShown({ wave, cells, old: shown.cells })

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const col = selected % columns
    const next = {
      ArrowLeft: col > 0 ? selected - 1 : selected,
      ArrowRight: col < columns - 1 ? selected + 1 : selected,
      ArrowUp: selected - columns,
      ArrowDown: selected + columns,
      Home: selected - col,
      End: selected - col + columns - 1,
    }[e.key]
    if (next === undefined) return
    e.preventDefault()
    if (next < 0 || next >= count) return
    onPick(next)
    e.currentTarget.querySelectorAll<HTMLElement>(".cell")[next].focus()
  }

  return (
    <div
      role="group"
      aria-label={label}
      aria-busy={busy || !cells}
      className="mosaic"
      data-still={seen === wave ? "" : undefined}
      style={{ "--cols": columns } as CSSProperties}
      onKeyDown={onKeyDown}
      ref={() => {
        if (cells) lastWave = wave
      }}
    >
      {Array.from({ length: count }, (_, i) => {
        const cell = cells?.[i]
        const step = (i % columns) + Math.floor(i / columns)
        const [x, y] = cell ? place(cell.shape) : [50, 50]
        return (
          <button
            key={i}
            type="button"
            className="cell"
            disabled={!cell}
            tabIndex={i === selected ? 0 : -1}
            aria-pressed={i === selected}
            aria-label={cell?.name ?? "Loading"}
            onClick={() => onPick(i)}
            style={{ "--step": step } as CSSProperties}
          >
            <Tile
              shape={plainAt(i)}
              tone={WAITING[(i * 3 + Math.floor(i / columns) * 2) % WAITING.length]}
              className="cell-plain"
              data-gone={cell ? "" : undefined}
              style={{ "--n": (i * 7) % 16, scale: cell ? "0" : "1" } as CSSProperties}
            />
            {cell && (
              <Fragment key={wave}>
                {shown.old && <Tile shape={shown.old[i].shape} tone={shown.old[i].tone} className="cell-old" />}
                <Tile shape={cell.shape} tone={cell.tone} className="cell-art" />
                <span className="cell-label" style={{ left: `${x}%`, top: `${y}%` }}>
                  <Num>{cell.label}</Num>
                </span>
              </Fragment>
            )}
          </button>
        )
      })}
      <span
        aria-hidden
        className="mosaic-pick handles"
        style={
          {
            "--col": selected % columns,
            "--row": Math.floor(selected / columns),
            opacity: cells ? 1 : 0,
          } as CSSProperties
        }
      />
    </div>
  )
}

// Pictures are drawn a little inside their square, so their labels move too.
function place(shape: Shape): [number, number] {
  const { label, inset } = SHAPES[shape]
  return inset ? [7 + label[0] * 0.86, 7 + label[1] * 0.86] : label
}
