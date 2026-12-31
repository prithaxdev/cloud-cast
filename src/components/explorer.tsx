import { useState, type CSSProperties, type PointerEvent } from "react"
import type { Forecast, Hour } from "@/types"
import { useUnit, type Unit } from "@/lib/settings"
import { falls, fill, uvLevel, type Tone } from "@/lib/sky"
import { hourLabel, hourOf, weekday } from "@/lib/time"
import { distance, distanceUnit, speed, speedUnit } from "@/lib/units"
import { Segmented } from "./ui"

const SPAN = 48

type Measure = {
  value: string
  label: string
  tone: Tone
  of: (h: Hour) => number
  /** The number at the top of the chart */
  max: (values: number[]) => number
  /** The number at the bottom. Set when the scale doesn't start at zero, and
   *  drawn as a level instead of an amount, so its height isn't misread. */
  min?: (values: number[]) => number
  /** Points at the hour worth seeing first */
  peak: "high" | "low"
  read: (h: Hour, unit: Unit) => string
  more: (h: Hour, unit: Unit) => string
}

const percent = () => 100

const MEASURES: Measure[] = [
  {
    value: "rain",
    label: "Rain",
    tone: "sky",
    of: (h) => h.rain,
    max: percent,
    peak: "high",
    read: (h) => `${h.rain}%`,
    more: (h) => `chance of ${falls(h)}`,
  },
  {
    value: "wind",
    label: "Wind",
    tone: "steel",
    of: (h) => h.wind,
    max: (v) => Math.max(40, ...v),
    peak: "high",
    read: (h, u) => `${speed(h.wind, u)} ${speedUnit(u)}`,
    more: (h, u) => `gusts of ${speed(h.gust, u)}`,
  },
  {
    value: "humidity",
    label: "Humidity",
    tone: "sage",
    of: (h) => h.humidity,
    max: percent,
    peak: "high",
    read: (h) => `${h.humidity}%`,
    more: (h) => (h.humidity < 40 ? "dry air" : h.humidity < 70 ? "comfortable" : "damp air"),
  },
  {
    value: "cloud",
    label: "Cloud",
    tone: "lilac",
    of: (h) => h.cloud,
    max: percent,
    peak: "high",
    read: (h) => `${h.cloud}%`,
    more: () => "of the sky covered",
  },
  {
    value: "uv",
    label: "UV",
    tone: "coral",
    of: (h) => h.uv,
    max: (v) => Math.max(8, ...v),
    peak: "high",
    read: (h) => `UV ${Math.round(h.uv)}`,
    more: (h) => uvLevel(h.uv).toLowerCase(),
  },
  {
    value: "visibility",
    label: "Visibility",
    tone: "apricot",
    of: (h) => h.visibility,
    max: (v) => Math.max(10, ...v),
    peak: "low",
    read: (h, u) => `${distance(h.visibility, u)} ${distanceUnit(u)}`,
    more: (h) => (h.visibility < 1 ? "very hard to see" : h.visibility < 10 ? "a little hazy" : "clear to see"),
  },
  {
    value: "pressure",
    label: "Pressure",
    tone: "lime",
    of: (h) => h.pressure,
    max: (v) => Math.max(...v) + 2,
    min: (v) => Math.min(...v) - 4,
    peak: "low",
    read: (h) => `${Math.round(h.pressure).toLocaleString("en-US")} hPa`,
    more: (h) =>
      h.pressure < 1009 ? "low, often unsettled" : h.pressure > 1020 ? "high, often settled" : "about average",
  },
]

/** Two days of any one measure. Point, drag or use the arrow keys to read an hour. */
export function Explorer({ forecast }: { forecast: Forecast }) {
  const unit = useUnit()
  // Open on rain when some is coming, and on wind when that chart would be empty.
  const [name, setName] = useState(() =>
    forecast.hours.slice(forecast.nowIndex, forecast.nowIndex + SPAN).some((h) => h.rain >= 20) ? "rain" : "wind"
  )
  const [at, setAt] = useState<number | null>(null)

  const m = MEASURES.find((x) => x.value === name)!
  const hours = forecast.hours.slice(forecast.nowIndex, forecast.nowIndex + SPAN)
  const values = hours.map(m.of)
  const max = m.max(values)
  const min = m.min?.(values) ?? 0
  const peak = values.indexOf(m.peak === "high" ? Math.max(...values) : Math.min(...values))
  const index = Math.min(at ?? peak, hours.length - 1)
  const hour = hours[index]

  const day = (h: Hour) => (h.time.slice(0, 10) === forecast.days[0].date ? "Today" : weekday(h.time, "long"))
  const when = index === 0 ? "Now" : `${day(hour)}, ${hourLabel(hour.time)}`
  const reading = `${m.read(hour, unit)}, ${m.more(hour, unit)}`

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const i = Math.floor(((e.clientX - box.left) / box.width) * hours.length)
    setAt(Math.min(hours.length - 1, Math.max(0, i)))
  }

  return (
    <section id="two-days" className="wrap pb-20">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <h2 className="type-title">Next 48 hours</h2>
        <Segmented label="Measure" options={MEASURES} value={name} onChange={setName} />
      </div>
      <div className="rounded-md bg-paper p-6">
        <p className="mb-6 flex min-h-9 flex-wrap items-baseline gap-x-5 gap-y-1" aria-hidden>
          <span className="min-w-[3.6em] type-subhead">{m.read(hour, unit)}</span>
          <span className="font-medium">{m.more(hour, unit)}</span>
          <span className="type-hand">{when}</span>
        </p>
        <div
          className="relative touch-pan-y has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-6 has-[input:focus-visible]:outline-ink"
          onPointerMove={point}
          onPointerDown={point}
          onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}
        >
          <div
            className="in-view grid h-[240px] border-b border-ink"
            style={{ gridTemplateColumns: `repeat(${hours.length}, minmax(0, 1fr))` }}
          >
            {values.map((v, i) => (
              <div
                key={hours[i].time}
                className="column grow"
                data-mark={m.min ? "" : undefined}
                style={{ "--step": i * 0.4, "--v": Math.max(0.012, (v - min) / (max - min)) } as CSSProperties}
              >
                <div style={{ background: i === index ? "var(--ink)" : fill(m.tone) }} />
              </div>
            ))}
          </div>
          {/* Each midnight, named for the day it starts */}
          {hours.map(
            (h, i) =>
              i > 0 &&
              hourOf(h.time) === 0 && (
                <span
                  key={h.time}
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 border-l border-rule"
                  style={{ left: `${(i / hours.length) * 100}%` }}
                />
              )
          )}
          <input
            type="range"
            min={0}
            max={hours.length - 1}
            value={index}
            onChange={(e) => setAt(Number(e.target.value))}
            aria-label={`${m.label}, hour by hour`}
            aria-valuetext={`${when}: ${reading}`}
            className="pointer-events-none absolute inset-0 opacity-0"
          />
        </div>
        <div className="relative mt-3 h-5 text-[0.8125rem] leading-5" aria-hidden>
          {hours.map((h, i) => {
            const at = hourOf(h.time)
            if (i !== 0 && at % 12 !== 0) return null
            if (i !== 0 && (i < 5 || i > hours.length - 4)) return null
            return (
              <span
                key={h.time}
                className="absolute whitespace-nowrap"
                style={{ left: `${(i / hours.length) * 100}%` }}
              >
                {i === 0 ? "Now" : at === 0 ? <b className="font-semibold">{weekday(h.time)}</b> : "12 PM"}
              </span>
            )
          })}
        </div>
      </div>
    </section>
  )
}
