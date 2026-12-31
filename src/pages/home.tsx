import { useState, type CSSProperties, type ReactNode } from "react"
import { Glyph, type GlyphName } from "@/components/glyph"
import { Mosaic } from "@/components/mosaic"
import { Search } from "@/components/search"
import { Tile } from "@/components/tile"
import { Button, Guide, Link, Words } from "@/components/ui"
import type { Forecast } from "@/types"
import { ACTIVITY_NAMES, dayScore, outings, HOURS_AHEAD } from "@/lib/activities"
import { regionOf, useForecast } from "@/lib/forecast"
import { insights, TIMES, week } from "@/lib/outlook"
import type { Shape } from "@/lib/shapes"
import { setDark, useDark, useUnit, type Unit } from "@/lib/settings"
import { falls, fill, heat, HEAT, SKIES, skyOf, type Tone } from "@/lib/sky"
import { clock, duration, hourLabel, localIso, minutesBetween, useMinute, weekday } from "@/lib/time"
import { degrees, speed, speedUnit, temp } from "@/lib/units"

const COLUMNS = 7
const DAY_NAMES = Array.from({ length: COLUMNS }, (_, i) => i)

export default function Home() {
  const { forecast } = useForecast()
  return (
    <>
      <Hero />
      <Key />
      <Lanes forecast={forecast} />
      <Details forecast={forecast} />
      <Closing />
    </>
  )
}

// ── The week as tiles ───────────────────────────────────────────────────────

function Hero() {
  const { forecast, place, pending, failed } = useForecast()
  const unit = useUnit()
  const moving = pending && forecast?.place !== place
  const slots = forecast && week(forecast)

  // Until something is picked, point at the next time of day still to come.
  const [picked, setPicked] = useState<number | null>(null)
  const next = slots ? [0, 7, 14, 21].find((i) => slots[i].hour.time >= forecast.now.time.slice(0, 13)) : 0
  const selected = picked ?? next ?? 0
  const slot = slots?.[selected]

  return (
    <section className="wrap grid grid-cols-1 gap-9 pt-16 pb-24 max-md:pt-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-16">
      <div className="flex flex-col gap-8">
        <h1 className="type-display">
          <Words>Read the week at a glance.</Words>
        </h1>
        <p className="follow max-w-[24em] type-lead">
          Sunspell turns the weather forecast into tiles. The picture shows the sky, the colour shows how warm it will
          be.
        </p>
        <div className="follow" style={{ "--f": 1 } as CSSProperties}>
          <Search go />
        </div>
        <p className="follow type-small text-ink-soft" style={{ "--f": 2 } as CSSProperties}>
          Free, with no sign-up.
        </p>
      </div>

      <div className="min-w-0">
        <div className="grid grid-cols-[52px_minmax(0,1fr)] gap-x-2.5 gap-y-3.5 max-md:grid-cols-[38px_minmax(0,1fr)] max-md:gap-x-1.5">
          <span />
          <div className="grid grid-cols-7 text-center type-strong whitespace-nowrap max-md:text-sm" aria-hidden>
            {DAY_NAMES.map((i) => (
              <span key={i}>{forecast ? (i ? weekday(forecast.days[i].date) : "Today") : "\u00a0"}</span>
            ))}
          </div>
          <div className="grid grid-rows-4 items-center text-xs whitespace-nowrap" aria-hidden>
            {TIMES.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
          <Guide
            left={(forecast?.place ?? place).name}
            right={regionOf(forecast?.place ?? place)
              .split(", ")
              .at(-1)}
          >
            <Mosaic
              label="The week, four times a day"
              columns={COLUMNS}
              busy={moving}
              count={COLUMNS * TIMES.length}
              wave={forecast?.id ?? 0}
              selected={selected}
              onPick={setPicked}
              cells={
                slots?.map(({ hour, when }) => {
                  const sky = SKIES[skyOf(hour)]
                  return {
                    shape: sky.shape,
                    tone: heat(hour.temp),
                    label: temp(hour.temp, unit),
                    name: `${when}, ${degrees(hour.temp, unit)} degrees, ${sky.name}`,
                  }
                }) ?? null
              }
            />
          </Guide>
          <span />
          <div
            aria-live="polite"
            className="mt-8 flex min-h-9 flex-wrap items-baseline gap-x-6 gap-y-1.5 max-md:min-h-24"
          >
            {slot && !moving ? (
              <>
                <span className="type-hand">{slot.when}</span>
                <span className="type-subhead">
                  {temp(slot.hour.temp, unit)}, {SKIES[skyOf(slot.hour)].name.toLowerCase()}
                </span>
                <span className="type-body text-ink-soft">
                  {slot.hour.rain}% chance of {falls(slot.hour)}, wind {speed(slot.hour.wind, unit)} {speedUnit(unit)}
                </span>
              </>
            ) : (
              <span className="type-hand">
                {failed ? `No word from the sky over ${place.name} yet` : `Looking at the sky over ${place.name}`}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

// ── How to read it ──────────────────────────────────────────────────────────

const KEY_TONES: Tone[] = ["coral", "apricot", "lime", "steel", "sky", "sage", "lilac", "lime-light", "steel", "sage"]

/** "to 0°", "1–10°" … "25° up". Phones have room for where each step starts. */
const heatRange = (i: number, unit: Unit) => {
  const from = i > 0 ? degrees(HEAT[i - 1].top + (unit === "celsius" ? 1 : 0.6), unit) : null
  const to = HEAT[i].top
  if (from === null) return `to ${degrees(to, unit)}°`
  if (to === Infinity) return `${from}° up`
  return (
    <>
      {from}
      <span className="max-md:hidden">–{degrees(to, unit)}</span>°
    </>
  )
}

function Key() {
  const unit = useUnit()
  return (
    <section className="in-view border-y border-rule graph-paper">
      <div className="wrap flex flex-col gap-12 py-20">
        <h2 className="type-title max-md:text-[1.95rem]">
          The picture is the sky.
          <br />
          The colour is the heat.
        </h2>
        <ul className="grid grid-cols-5 gap-x-3 gap-y-5 lg:grid-cols-10 lg:gap-x-5">
          {Object.values(SKIES).map(({ shape, name }, i) => (
            <li key={shape} className="flex flex-col gap-3">
              <Tile
                shape={shape}
                tone={KEY_TONES[i]}
                className="turn-in w-full"
                style={{ "--step": i * 0.7 } as CSSProperties}
              />
              <span className="type-strong leading-tight max-md:text-[0.8125rem]">{name}</span>
            </li>
          ))}
        </ul>
        <ul className="grid grid-cols-8">
          {HEAT.map(({ tone }, i) => (
            <li key={tone}>
              <div className="wipe h-12" style={{ background: fill(tone) }} />
              <span className="mt-2.5 block type-small max-md:text-[0.6875rem]">{heatRange(i, unit)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

// ── Best times ──────────────────────────────────────────────────────────────

function Lanes({ forecast }: { forecast?: Forecast }) {
  return (
    <section className="wrap py-24 max-md:py-16">
      <div className="mb-12 flex flex-wrap items-end justify-between gap-x-16 gap-y-6">
        <h2 className="max-w-[8em] type-title">Two good hours, found for you.</h2>
        <p className="max-w-[23em] type-lead">
          Pick what you’re doing. Sunspell checks the next {HOURS_AHEAD} hours and marks the best window.
        </p>
      </div>
      <ul className="min-h-[316px] border-b border-rule">
        {!forecast &&
          ACTIVITY_NAMES.map((name) => (
            <li key={name} className="flex min-h-[79px] items-center border-t border-rule type-subhead">
              {name}
            </li>
          ))}
        {forecast &&
          outings(forecast).map((o) => (
            <li
              key={o.id}
              className="in-view grid grid-cols-[1fr_auto] items-center gap-2.5 border-t border-rule py-4 md:grid-cols-[185px_minmax(0,1fr)_185px] md:gap-6"
            >
              <span className="type-subhead">{o.name}</span>
              <div
                className="col-span-full row-start-2 grid h-[46px] grid-cols-18 md:col-span-1 md:row-start-auto"
                aria-hidden
              >
                {o.scores.map((score, i) => {
                  const best = o.start !== null && (i === o.start || i === o.start + 1)
                  return (
                    <div
                      key={i}
                      className="column grow"
                      style={{ "--step": i, "--v": Math.max(0.08, score / 100) } as CSSProperties}
                    >
                      <div style={{ background: best ? fill(o.tone) : "var(--rule)" }} />
                    </div>
                  )
                })}
              </div>
              <span className={o.start === null ? "text-right type-strong text-ink-soft" : "text-right type-subhead"}>
                {o.window}
              </span>
            </li>
          ))}
      </ul>
      <div className="mt-8">
        <Button line to="/best-times">
          Plan around the weather
        </Button>
      </div>
    </section>
  )
}

// ── Today in six cards ──────────────────────────────────────────────────────

type CardProps = { title: string; text: string; tone: Tone; glyph: GlyphName }

const cardInside = ({ title, text, glyph }: CardProps): ReactNode => (
  <>
    <h3 className="type-subhead">{title}</h3>
    <p className="max-w-[30ch] leading-[1.4] font-medium">{text}</p>
    <div className="card-glyph">
      <Glyph name={glyph} />
    </div>
  </>
)

function Details({ forecast }: { forecast?: Forecast }) {
  const unit = useUnit()
  const dark = useDark()
  const minute = useMinute()

  const now = forecast && localIso(minute, forecast.timezone)
  const today = forecast?.days[0]
  const ahead = forecast?.hours.slice(forecast.nowIndex, forecast.nowIndex + 24)
  const warmest = ahead?.reduce((a, b) => (b.temp > a.temp ? b : a))
  const score = forecast && dayScore(forecast)
  const top = forecast && insights(forecast, unit, minute).find((i) => i.priority < 4)

  const daylight = () => {
    if (!today || !now) return "Sunrise, sunset and the hours between."
    if (now < today.sunrise) return `The sun is up at ${clock(today.sunrise)}.`
    if (now < today.sunset)
      return `Sunset at ${clock(today.sunset)}, in ${duration(minutesBetween(now, today.sunset))}.`
    return `The sun set at ${clock(today.sunset)}.`
  }

  const wide = "md:col-span-2"
  return (
    <section className="wrap pb-24 max-md:pb-16">
      <h2 className="mb-12 max-w-[9em] type-title">The details, when you want them.</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <LinkCard
          to="/forecast#hours"
          className={wide}
          title="Hour by hour"
          text={
            warmest
              ? `Warmest at ${hourLabel(warmest.time)}, when it reaches ${temp(warmest.temp, unit)}.`
              : "The next 24 hours, with what it feels like outside."
          }
          tone="lime"
          glyph="bars"
        />
        <LinkCard to="/forecast#daylight" title="Daylight" text={daylight()} tone="apricot" glyph="rays" />
        <LinkCard
          to="/forecast"
          title={top?.title ?? "Plain warnings"}
          text={
            forecast
              ? (top?.text ?? "Nothing to warn you about right now.")
              : "Heat, ice, storms and strong wind, in words you can act on."
          }
          tone="coral"
          glyph="halves"
        />
        <LinkCard
          to="/forecast"
          title="Day score"
          text={score ? `${score.score} out of 100, which is ${score.label}.` : "The whole day in one number."}
          tone="sky"
          glyph="petals"
        />
        <button type="button" onClick={() => setDark(!dark)} className="card rise" style={{ background: fill("sage") }}>
          {cardInside({
            title: "Day or night",
            text: dark ? "Switch to the light theme." : "Switch to the dark theme.",
            tone: "sage",
            glyph: "phases",
          })}
        </button>
        <LinkCard
          to="/map"
          className={wide}
          title="Three maps"
          text="See what it’s doing nearby, on a map, by satellite or by terrain."
          tone="steel"
          glyph="steps"
        />
      </div>
    </section>
  )
}

function LinkCard({
  to,
  className = "",
  ...card
}: CardProps & { to: "/forecast" | "/forecast#hours" | "/forecast#daylight" | "/map"; className?: string }) {
  return (
    <div className={`rise ${className}`}>
      <Link to={to} className="card" style={{ background: fill(card.tone) }}>
        {cardInside(card)}
      </Link>
    </div>
  )
}

// ── Night ───────────────────────────────────────────────────────────────────

const NIGHT: [Shape, Tone][] = [
  ["moon", "sky"],
  ["cloud", "steel"],
  ["moon", "sage"],
  ["rain", "sky"],
  ["moon", "steel"],
  ["wind", "sage"],
  ["cloud", "sage"],
  ["moon", "lime-light"],
  ["storm", "steel"],
  ["moon", "sky"],
  ["fog", "sage"],
  ["moon", "apricot"],
  ["moon", "steel"],
  ["rain", "sage"],
  ["moon", "lime"],
  ["cloud", "sky"],
  ["moon", "sage"],
  ["suncloud", "coral"],
]

function Closing() {
  const { locate, locating, locateError } = useForecast()
  return (
    <section data-theme="dark" className="in-view bg-ground text-ink">
      <div className="wrap grid grid-cols-1 items-center gap-9 py-24 max-md:py-16 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col items-start gap-8">
          <h2 className="max-w-[6.5em] type-display">What’s your sky doing?</h2>
          <p className="type-lead">Search any place, or use the one you’re in.</p>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <Button to="/forecast">Check the forecast</Button>
            <Button line onClick={locate} disabled={locating}>
              {locating ? "Finding you…" : "Use my location"}
            </Button>
          </div>
          {locateError && <p className="type-strong text-coral">{locateError}</p>}
        </div>
        <div className="grid grid-cols-6" aria-hidden>
          {NIGHT.map(([shape, tone], i) => (
            <Tile
              key={i}
              shape={shape}
              tone={tone}
              className="turn-in w-full"
              style={{ "--step": (i % 6) + Math.floor(i / 6) } as CSSProperties}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
