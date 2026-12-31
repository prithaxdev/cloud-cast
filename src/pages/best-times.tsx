import { useState, type CSSProperties } from "react"
import { Notes } from "@/components/notes"
import { Search } from "@/components/search"
import { List, Stat, Words } from "@/components/ui"
import type { Forecast } from "@/types"
import { explain, HOURS_AHEAD, outings } from "@/lib/activities"
import { useForecast } from "@/lib/forecast"
import { useUnit } from "@/lib/settings"
import { fill } from "@/lib/sky"
import { hourLabel } from "@/lib/time"
import { speed, speedUnit, temp } from "@/lib/units"

export default function BestTimes() {
  const { forecast, place, failed } = useForecast()
  const unit = useUnit()
  const wind = (kmh: number) => `${speed(kmh, unit)} ${speedUnit(unit)}`
  const range = (from: number, to: number) => `${temp(from, unit)} to ${temp(to, unit)}`
  return (
    <>
      <section className="wrap flex flex-wrap items-end justify-between gap-x-16 gap-y-6 pt-16 pb-12 max-md:pt-8">
        <h1 className="max-w-[6.5em] type-display">
          <Words>Go when it’s good out.</Words>
        </h1>
        <div className="follow flex w-full max-w-[460px] flex-col gap-6">
          <p className="type-lead">
            What are you doing today? Here are the best two hours of the next {HOURS_AHEAD} in{" "}
            {forecast?.place.name ?? place.name}.
          </p>
          <Search small />
        </div>
      </section>
      {forecast ? (
        <Outings forecast={forecast} />
      ) : (
        !failed && <div className="min-h-[900px]" role="status" aria-label="Loading" />
      )}
      <Notes
        title="What makes an hour good"
        notes={[
          [
            "Running",
            `Best when it feels like ${range(10, 18)}, with wind under ${wind(20)} and little chance of rain. Daylight counts for a lot.`,
          ],
          [
            "Cycling",
            `Best when it feels like ${range(15, 25)}. It can be a little windier than for a run, up to ${wind(25)}, but it should be drier.`,
          ],
          [
            "Outdoor dining",
            `Best around lunch or dinner when it feels like ${range(18, 28)}, with wind under ${wind(15)} and almost no chance of rain.`,
          ],
          ["Photography", "Daylight only. A few clouds beat a clear sky, and a low sun beats midday."],
        ]}
      />
    </>
  )
}

function Outings({ forecast }: { forecast: Forecast }) {
  const unit = useUnit()
  const all = outings(forecast)
  // Open on the best answer there is, not simply the first activity.
  const [picked, setPicked] = useState<string | null>(null)
  const current = all.find((o) => o.id === picked) ?? all.find((o) => o.start !== null) ?? all[0]
  const { note, why, list, average } = explain(current, forecast, unit)
  const isBest = (i: number) => current.start !== null && (i === current.start || i === current.start + 1)

  return (
    <>
      <div className="wrap grid grid-cols-2 gap-4 lg:grid-cols-4" role="group" aria-label="Activity">
        {all.map((o) => {
          const on = o === current
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => setPicked(o.id)}
              className="outing max-md:flex-col max-md:items-start"
              style={{ "--tone": fill(o.tone) } as CSSProperties}
            >
              <span
                className="grid size-[52px] shrink-0 place-items-center"
                style={{ background: on ? "transparent" : fill(o.tone) }}
              >
                <svg viewBox="-6 -6 112 112" width="34" fill="none" stroke="#000" strokeWidth="9" aria-hidden>
                  <path d={o.icon} />
                </svg>
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="type-strong">{o.name}</span>
                <span className="type-small">{o.window}</span>
              </span>
            </button>
          )
        })}
      </div>

      <section className="mt-12 border-y border-rule graph-paper">
        <div className="wrap py-16">
          <div aria-live="polite" className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <h2 className="type-title">{current.window}</h2>
            <span className="type-hand">{note}</span>
          </div>
          <div className="relative overflow-x-auto pt-1" tabIndex={0} role="region" aria-label="How good each hour is">
            <ol className="grid h-[360px] min-w-[840px] grid-cols-18">
              {current.hours.map((h, i) => (
                <li key={h.time} className="flex flex-col">
                  <div
                    className="column min-h-0 flex-1"
                    style={{ "--v": Math.max(0.03, current.scores[i] / 100) } as CSSProperties}
                  >
                    <div style={{ background: isBest(i) ? fill(current.tone) : "var(--rule)" }} />
                  </div>
                  <span
                    className="h-10 border-t border-ink pt-3 text-[0.8125rem] leading-4 whitespace-nowrap"
                    style={{ fontWeight: isBest(i) ? 700 : 400 }}
                  >
                    {i ? hourLabel(h.time) : "Now"}
                    <span className="sr-only">, {current.scores[i]} out of 100</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <p className="mt-2.5 type-small text-ink-soft">Taller is better. The coloured columns are your window.</p>
        </div>
      </section>

      <section className="wrap grid grid-cols-1 gap-9 py-20 md:gap-16 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <h2 className="mb-8 type-heading">{why}</h2>
          <List items={list} />
        </div>
        {average && (
          <dl className="grid grid-cols-2 content-start gap-y-8 md:grid-cols-4 [&>div]:border-l [&>div]:border-rule [&>div]:pl-6">
            <Stat label="Temperature" value={temp(average.temp, unit)} />
            <Stat label="Wind" value={String(speed(average.wind, unit))} unit={speedUnit(unit)} />
            <Stat label="Rain" value={String(average.rain)} unit="%" />
            <Stat label="UV index" value={String(Math.round(average.uv))} />
          </dl>
        )}
      </section>
    </>
  )
}
