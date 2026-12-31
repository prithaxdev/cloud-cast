import type { CSSProperties } from "react"
import type { Forecast, Hour } from "@/types"
import { outings } from "@/lib/activities"
import { useUnit } from "@/lib/settings"
import { SHAPES } from "@/lib/shapes"
import { falls, fill, heat, SKIES, skyOf, skyOfDay } from "@/lib/sky"
import { weekday } from "@/lib/time"
import { degrees, temp } from "@/lib/units"
import { Num } from "./num"
import { Tile } from "./tile"
import { Button } from "./ui"

/** The weather now, as one big tile */
export function NowTile({ now }: { now: Hour }) {
  const unit = useUnit()
  const sky = SKIES[skyOf(now)]
  const { label, inset } = SHAPES[sky.shape]
  const [x, y] = inset ? label.map((v) => 7 + v * 0.86) : label
  return (
    <div
      className="mosaic self-start"
      style={{ "--cols": 1, "--step": 0 } as CSSProperties}
      role="img"
      aria-label={`${degrees(now.temp, unit)} degrees, ${sky.name.toLowerCase()}`}
    >
      <div className="cell">
        <Tile shape={sky.shape} tone={heat(now.temp)} className="cell-art" />
        <span
          className="cell-label"
          style={{ left: `${x}%`, top: `${y}%`, fontSize: "24cqw", fontWeight: 500, letterSpacing: "-0.06em" }}
        >
          <Num>{temp(now.temp, unit)}</Num>
        </span>
      </div>
    </div>
  )
}

export function Days({ forecast: { days, hours } }: { forecast: Forecast }) {
  const unit = useUnit()
  const low = Math.min(...days.map((d) => d.low))
  const range = Math.max(1, Math.max(...days.map((d) => d.high)) - low)

  return (
    <div>
      <h2 className="mb-8 type-title">Seven days</h2>
      <ol className="border-b border-rule">
        {days.map((d, i) => {
          const sky = SKIES[skyOfDay(d, hours)]
          const tone = heat(d.high)
          return (
            <li
              key={d.date}
              className="grid min-h-[71px] grid-cols-[44px_36px_90px_28px_minmax(0,1fr)_30px] items-center gap-2 border-t border-rule md:grid-cols-[52px_48px_132px_40px_minmax(0,1fr)_44px] md:gap-4"
            >
              <span className="type-strong">{i ? weekday(d.date) : "Today"}</span>
              <Tile shape={sky.shape} tone={tone} className="w-full" />
              <span className="type-small leading-[18px]">
                {sky.name}
                <br />
                <span className="text-ink-soft">
                  {d.rain >= 10 ? `${d.rain}% ${falls({ code: d.code, temp: d.high })}` : "Dry"}
                </span>
              </span>
              <span className="text-right text-ink-soft">
                <span className="sr-only">Low </span>
                {temp(d.low, unit)}
              </span>
              <span className="block h-6 bg-paper" aria-hidden>
                <span
                  className="wipe block h-full"
                  style={{
                    marginLeft: `${((d.low - low) / range) * 100}%`,
                    width: `${Math.max(3, ((d.high - d.low) / range) * 100)}%`,
                    background: fill(tone),
                  }}
                />
              </span>
              <span className="type-strong">
                <span className="sr-only">High </span>
                {temp(d.high, unit)}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export function BestTimes({ forecast }: { forecast: Forecast }) {
  return (
    <div className="flex flex-1 flex-col gap-4 rounded-md bg-paper p-6">
      <h2 className="type-subhead">Best times today</h2>
      <ul>
        {outings(forecast).map((o) => (
          <li key={o.id} className="flex justify-between gap-4 border-b border-rule py-3">
            <span>{o.name}</span>
            <span className={o.start === null ? "text-ink-soft" : "font-semibold"}>{o.window}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto">
        <Button small to="/best-times">
          See all hours
        </Button>
      </div>
    </div>
  )
}
