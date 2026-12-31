import { useEffect, type CSSProperties } from "react"
import { clsx } from "clsx"
import { Explorer } from "@/components/explorer"
import { Notes } from "@/components/notes"
import { Num } from "@/components/num"
import { Search } from "@/components/search"
import { Settings } from "@/components/shell"
import { Tile } from "@/components/tile"
import { Button, Guide, Stat, Words } from "@/components/ui"
import type { Forecast } from "@/types"
import { dayScore, outings } from "@/lib/activities"
import { useForecast } from "@/lib/forecast"
import { feelsBecause, insights, outlook } from "@/lib/outlook"
import { glideTo } from "@/lib/scroll"
import { useUnit } from "@/lib/settings"
import { SHAPES } from "@/lib/shapes"
import { falls, fill, heat, SKIES, skyOf, skyOfDay, uvLevel, windFrom } from "@/lib/sky"
import { clock, duration, hourLabel, localIso, minutesBetween, useMinute, weekday } from "@/lib/time"
import { degrees, speed, speedUnit, temp } from "@/lib/units"

export default function ForecastPage() {
  const { forecast } = useForecast()
  const ready = Boolean(forecast)

  // A link to a section can arrive before the section exists.
  useEffect(() => {
    if (!ready || !location.hash) return
    const target = document.getElementById(location.hash.slice(1))
    if (target) glideTo(target)
  }, [ready])

  return (
    <>
      <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-6">
        <div className="w-full max-w-[420px] min-w-0">
          <Search small />
        </div>
        <Settings />
      </div>
      {forecast ? <Loaded forecast={forecast} /> : <Waiting />}
      <Notes
        title="How to read it"
        notes={[
          [
            "Feels like",
            "The temperature you notice on your skin. Wind and dry air make it cooler. Humid air and strong sun make it warmer.",
          ],
          [
            "Day score",
            "Being outside today as one number out of 100, from how warm it feels, the chance of rain, the wind, the UV and the sky.",
          ],
          [
            "Chance of rain",
            "How likely rain is, not how heavy it will be. A day with less than a 10% chance is shown as dry.",
          ],
          [
            "UV index",
            "Up to 2 is low, 3 to 5 is moderate, 6 to 7 is high, 8 to 10 is very high and 11 or more is extreme. Wear sunscreen from 3.",
          ],
        ]}
      />
    </>
  )
}

const TOP =
  "wrap grid grid-cols-1 gap-9 pt-4 pb-20 lg:gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:grid-cols-[minmax(0,460px)_minmax(0,1fr)_minmax(0,400px)]"

function Waiting() {
  const { place, failed } = useForecast()
  return (
    <section className={clsx(TOP, "content-start", !failed && "min-h-[1200px]")} role="status">
      <Tile shape="leaf" tone="lime-light" className="cell-plain w-full" style={{ "--n": 0 } as CSSProperties} />
      <div className="flex flex-col gap-4 py-4">
        <span className="type-hand">{failed ? "No word from the sky yet" : "Looking at the sky"}</span>
        <h1 className="type-display">
          <span className="sr-only">Weather in </span>
          <Words>{place.name}</Words>
        </h1>
      </div>
    </section>
  )
}

function Loaded({ forecast }: { forecast: Forecast }) {
  const unit = useUnit()
  const minute = useMinute()
  const notes = insights(forecast, unit, minute)

  return (
    <div key={forecast.place.latitude + forecast.place.name}>
      <Top forecast={forecast} at={localIso(minute, forecast.timezone)} />

      {notes.length > 0 && (
        <section className="wrap pb-20">
          <h2 className="sr-only">Worth knowing</h2>
          <ul className="grid gap-4 lg:auto-cols-fr lg:grid-flow-col">
            {notes.map((n, i) => (
              <li
                key={n.id}
                className={clsx("rounded-md px-8 py-6 max-md:px-6", i === 0 ? "text-on-color" : "bg-paper")}
                style={i === 0 ? { background: fill(n.priority < 4 ? "coral" : "apricot") } : undefined}
              >
                <h3 className="type-subhead">{n.title}</h3>
                <p className="mt-1.5 type-body font-medium">{n.text}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Hours forecast={forecast} />
      <Explorer forecast={forecast} />

      <section className="wrap grid grid-cols-1 gap-9 pb-20 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-16">
        <Days forecast={forecast} />
        <div className="flex flex-col gap-4">
          <Daylight forecast={forecast} at={localIso(minute, forecast.timezone)} />
          <Best forecast={forecast} />
        </div>
      </section>
    </div>
  )
}

// ── Now ─────────────────────────────────────────────────────────────────────

function Top({ forecast, at }: { forecast: Forecast; at: string }) {
  const unit = useUnit()
  const { now, place } = forecast
  const sky = SKIES[skyOf(now)]
  const { label, inset } = SHAPES[sky.shape]
  const [x, y] = inset ? label.map((v) => 7 + v * 0.86) : label
  const { score, label: verdict } = dayScore(forecast)

  return (
    <section className={TOP}>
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

      <div className="flex min-w-0 flex-col gap-4 py-4">
        <span className="type-hand">
          {weekday(at)}, {clock(at)}
        </span>
        <h1 className="type-display">
          <span className="sr-only">Weather in </span>
          <Words>{place.name}</Words>
        </h1>
        <p className="follow max-w-[13em] type-heading">{outlook(forecast)}</p>
        <div className="follow mt-auto pt-8" style={{ "--f": 1 } as CSSProperties}>
          <div className="mb-2.5 flex items-baseline justify-between">
            <span className="type-strong">Day score</span>
            <span className="type-subhead">
              {score}, {verdict}
            </span>
          </div>
          <div className="h-6 bg-paper">
            <div
              className="h-full origin-left bg-lime transition-[scale] duration-800 ease-[cubic-bezier(0.84,0,0.16,1)] starting:scale-x-0"
              style={{ width: `${score}%` }}
            />
          </div>
        </div>
      </div>

      <Guide className="max-xl:lg:col-span-2">
        <dl className="grid h-full grid-cols-2 lg:max-xl:grid-cols-4 [&>div]:border-rule [&>div]:p-6 max-md:[&>div]:p-4 [&>div:nth-child(-n+2)]:border-b lg:max-xl:[&>div:nth-child(-n+2)]:border-b-0 lg:max-xl:[&>div:nth-child(2)]:border-r [&>div:nth-child(odd)]:border-r">
          <Stat label="Feels like" value={temp(now.feels, unit)} note={feelsBecause(now)} />
          <Stat
            label="Humidity"
            value={String(Math.round(now.humidity))}
            unit="%"
            note={`Dew point ${temp(now.dewPoint, unit)}`}
          />
          <Stat
            label="Wind"
            value={String(speed(now.wind, unit))}
            unit={speedUnit(unit)}
            note={`${windFrom(now.windFrom)}, gusts ${speed(now.gust, unit)}`}
          />
          <Stat label="UV index" value={String(Math.round(now.uv))} note={uvLevel(now.uv)} />
        </dl>
      </Guide>
    </section>
  )
}

// ── Next 24 hours ───────────────────────────────────────────────────────────

const RISE = 198 // how far the warmest tile sits above the coolest, in px

function Hours({ forecast }: { forecast: Forecast }) {
  const unit = useUnit()
  const hours = forecast.hours.slice(forecast.nowIndex, forecast.nowIndex + 24)
  const temps = hours.map((h) => h.temp)
  const top = Math.max(...temps)
  // A flat day should look flat, so small ranges don't fill the height.
  const spread = top - Math.min(...temps)
  const range = Math.max(9, spread)
  const inset = ((range - spread) / 2 / range) * RISE + 24

  // Whichever sunrise and sunset fall inside these 24 hours
  const suns = forecast.days
    .slice(0, 2)
    .flatMap((d) => [
      { name: "Sunrise", time: d.sunrise },
      { name: "Sunset", time: d.sunset },
    ])
    .map((s) => ({ ...s, x: (minutesBetween(hours[0].time, s.time) / 60 + 0.5) / 24 }))
    .filter((s) => s.x > 0.02 && s.x < 0.98)

  return (
    <section id="hours" className="wrap pb-20">
      <h2 className="mb-8 type-title">Next 24 hours</h2>
      <div
        className="relative overflow-x-auto rounded-md bg-paper px-6 pt-8 pb-6"
        tabIndex={0}
        role="region"
        aria-label="Hourly forecast"
      >
        <div className="relative h-[350px] min-w-[1180px]">
          {suns.map((s) => (
            <div key={s.time} className="absolute top-0 bottom-[60px] w-px bg-ink" style={{ left: `${s.x * 100}%` }}>
              <span className="absolute top-0 -left-[3px] size-[7px] bg-ink" />
              <span
                className={clsx("absolute -top-[7px] type-small whitespace-nowrap", s.x > 0.86 ? "right-3" : "left-3")}
              >
                {s.name} {clock(s.time)}
              </span>
            </div>
          ))}
          <ol className="grid h-full grid-cols-24">
            {hours.map((h, i) => {
              const sky = SKIES[skyOf(h)]
              const [x, y] = SHAPES[sky.shape].label.map((v) => 7 + v * 0.86)
              return (
                <li key={h.time} className="relative flex flex-col">
                  <span className="sr-only">
                    {hourLabel(h.time)}: {temp(h.temp, unit)}, {sky.name}, feels like {temp(h.feels, unit)}, {h.rain}%
                    chance of {falls(h)}
                  </span>
                  <div
                    aria-hidden
                    className="mosaic"
                    style={
                      {
                        "--cols": 1,
                        "--step": i * 0.6,
                        marginTop: ((top - h.temp) / range) * RISE + inset,
                      } as CSSProperties
                    }
                  >
                    <div className="cell">
                      <Tile shape={sky.shape} tone={heat(h.temp)} className="cell-art" />
                      <span className="cell-label" style={{ left: `${x}%`, top: `${y}%` }}>
                        <Num>{temp(h.temp, unit)}</Num>
                      </span>
                    </div>
                  </div>
                  <div aria-hidden className="mt-auto text-center text-[0.8125rem] leading-5 whitespace-nowrap">
                    <b className="font-semibold">{i ? hourLabel(h.time) : "Now"}</b>
                    <br />
                    <span className="text-ink-soft">{temp(h.feels, unit)}</span>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
      <p className="mt-3 type-small text-ink-soft">
        Tiles rise with the temperature. The grey figure is what it feels like.
      </p>
    </section>
  )
}

// ── Seven days ──────────────────────────────────────────────────────────────

function Days({ forecast: { days, hours } }: { forecast: Forecast }) {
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

// ── Daylight ────────────────────────────────────────────────────────────────

function Daylight({ forecast, at }: { forecast: Forecast; at: string }) {
  const [today, tomorrow] = forecast.days
  const length = minutesBetween(today.sunrise, today.sunset)
  const along = minutesBetween(today.sunrise, at) / length
  const up = along >= 0 && along <= 1
  const status =
    along < 0
      ? `Sunrise in ${duration(minutesBetween(at, today.sunrise))}`
      : up
        ? `Sunset in ${duration(minutesBetween(at, today.sunset))}`
        : `Sunrise in ${duration(minutesBetween(at, tomorrow.sunrise))}`

  return (
    <div id="daylight" className="rounded-md bg-apricot p-6 text-on-color">
      <h2 className="type-subhead">{duration(length)} of daylight</h2>
      <svg viewBox="0 -56 400 214" className="mt-2 block w-full" aria-hidden>
        <clipPath id="horizon">
          <path d="M0 -56H400V150H0Z" />
        </clipPath>
        <path d="M20 150A180 180 0 0 1 380 150" fill="none" stroke="#000" strokeWidth="1.5" strokeDasharray="2 7" />
        <path d="M0 150H400" stroke="#000" />
        <g clipPath="url(#horizon)">
          {/* Night leaves the sun half set at the end it's nearest to */}
          <circle
            cx="20"
            cy="150"
            r="22"
            className="sun"
            style={{ rotate: `${Math.min(1, Math.max(0, along)) * 180}deg` }}
          />
        </g>
        <path d="M16.5 146.5h7v7h-7zM376.5 146.5h7v7h-7z" />
      </svg>
      <div className="mt-2 flex justify-between gap-4 type-strong">
        <span>
          <span className="sr-only">Sunrise </span>
          {clock(today.sunrise)}
        </span>
        <span className="text-center font-medium text-balance">{status}</span>
        <span>
          <span className="sr-only">Sunset </span>
          {clock(today.sunset)}
        </span>
      </div>
    </div>
  )
}

function Best({ forecast }: { forecast: Forecast }) {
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
