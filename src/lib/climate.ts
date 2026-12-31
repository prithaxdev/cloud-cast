import type { Place } from "@/types"
import data from "@/data/cities.json"
import type { Unit } from "./settings"
import type { Sky } from "./sky"
import { degrees, rainfall, temp } from "./units"

// What each city is usually like, month by month, and the sentences that say
// so. The numbers are official averages, written by scripts/cities.mjs.

type Month = { high: number; low: number; mm: number }

export type City = {
  slug: string
  region: string
  /** Always the same object for a city, so it can be compared */
  place: Place & { country: string }
  /** What the averages cover, where the source says */
  years: string | null
  /** January first */
  months: Month[]
}

export const CITIES: City[] = data.map(({ slug, region, name, country, latitude, longitude, years, months }) => ({
  slug,
  region,
  place: { name, country, latitude, longitude },
  years,
  months: months.map(([high, low, mm]) => ({ high, low, mm })),
}))

export const cityAt = (path: string) => CITIES.find((c) => `/weather/${c.slug}` === path)

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

/** mm in a month */
export const DRY = 30
export const WET = 80

/** A picture for a usual month. The page explains the same limits in words. */
export function skyOfMonth({ high, mm }: Month): Sky {
  if (mm < DRY) return "sun"
  if (high <= 2) return "snow"
  return mm >= WET ? "rain" : "suncloud"
}

// ── Best months ─────────────────────────────────────────────────────────────

/** Mild and dry scores highest; heat costs a little more than cool air */
const comfort = ({ high, mm }: Month) => -5 * Math.max(0, 19 - high) - 6 * Math.max(0, high - 28) - mm / 4

/** Months within reach of the best one, as runs that can cross the new year */
function bestRuns(months: Month[]) {
  const scores = months.map(comfort)
  const good = scores.map((s) => s >= Math.max(...scores) - 12)
  if (good.every(Boolean)) return []
  const runs: number[][] = []
  const start = good.findIndex((g, i) => g && !good[(i + 11) % 12])
  for (let k = 0; k < 12; k++) {
    const i = (start + k) % 12
    if (!good[i]) continue
    if (good[(i + 11) % 12] && runs.length) runs.at(-1)!.push(i)
    else runs.push([i])
  }
  return runs
}

const and = (list: string[]) =>
  list.length < 2 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`

const runName = (run: number[]) =>
  run.length < 3 ? and(run.map((i) => MONTHS[i])) : `${MONTHS[run[0]]} to ${MONTHS[run.at(-1)!]}`

const bestMonths = (city: City) => {
  const best = bestRuns(city.months)
  const runs = best.map(runName)
  if (best.every((run) => run.length === 1)) return and(runs)
  return runs.length < 2 ? runs.join("") : `${runs.slice(0, -1).join(", ")}, and ${runs.at(-1)}`
}

// ── Sentences ───────────────────────────────────────────────────────────────

const most = (months: Month[], of: (m: Month) => number) =>
  months.reduce((best, m, i) => (of(m) > of(months[best]) ? i : best), 0)

const between = (values: number[], show: (v: number) => string) => {
  const [low, high] = [show(Math.min(...values)), show(Math.max(...values))]
  return low === high ? low : `${low} to ${high}`
}

export function describe(city: City, unit: Unit) {
  const { months } = city
  const { name } = city.place
  const t = (c: number) => temp(c, unit).replace("-", "−")
  const hot = most(months, (m) => m.high)
  const cold = most(months, (m) => -m.high)
  const wet = most(months, (m) => m.mm)
  const dry = most(months, (m) => -m.mm)
  const highs = months.map((m) => m.high)

  const steady = Math.max(...highs) - Math.min(...highs) < 6
  const heat = steady
    ? `${name} stays warm in much the same way all year, with average highs of ${between(highs, t)}.`
    : `${MONTHS[hot]} is the warmest month in ${name}, with average highs of ${t(months[hot].high)} and lows of ${t(months[hot].low)}. ` +
      `${MONTHS[cold]} is the coldest, with highs of ${t(months[cold].high)} and lows of ${t(months[cold].low)}.`

  const snow = months.some((m) => (m.high + m.low) / 2 <= 1)
  const year = months.reduce((sum, m) => sum + m.mm, 0)
  const rain =
    year < 60
      ? `It hardly ever rains in ${name}. A whole year brings about ${rainfall(year, unit)}.`
      : `${MONTHS[wet]} is the wettest month, with an average of ${rainfall(months[wet].mm, unit)}. ` +
        (months[dry].mm < 3
          ? `${MONTHS[dry]} is almost completely dry.`
          : `${MONTHS[dry]} is the driest, with ${rainfall(months[dry].mm, unit)}.`) +
        (snow ? " In the coldest months some of that falls as snow." : "")

  const best = bestRuns(months)
  const chosen = best.flat().map((i) => months[i])
  const visit = best.length
    ? `The best months for being outside are ${bestMonths(city)}, with average highs of ${between(
        chosen.map((m) => m.high),
        t
      )} and ${between(
        chosen.map((m) => m.mm),
        (mm) => rainfall(mm, unit)
      )} of rain a month.`
    : `No month stands out in ${name}, so go when it suits you.`

  return { heat, rain, visit }
}

export function cityMeta(city: City) {
  const { name } = city.place
  const hot = most(city.months, (m) => m.high)
  const best = bestMonths(city)
  return {
    title: `${name} weather: forecast and best months | Sunspell`,
    description:
      `Weather in ${name} today, this week and by month. ` +
      `${MONTHS[hot]} is warmest, with highs of ${degrees(city.months[hot].high, "celsius")}°C.` +
      (best ? ` Best months: ${best}.` : ""),
  }
}

// ── Nearby ──────────────────────────────────────────────────────────────────

const RAD = Math.PI / 180

function kmBetween(a: Place, b: Place) {
  const h =
    Math.sin(((b.latitude - a.latitude) * RAD) / 2) ** 2 +
    Math.cos(a.latitude * RAD) * Math.cos(b.latitude * RAD) * Math.sin(((b.longitude - a.longitude) * RAD) / 2) ** 2
  return 12_742 * Math.asin(Math.sqrt(h))
}

export const closest = (city: City, count = 6) =>
  CITIES.filter((c) => c !== city)
    .map((c) => ({ city: c, km: kmBetween(city.place, c.place) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, count)
