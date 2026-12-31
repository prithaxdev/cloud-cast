import type { Forecast, Hour } from "@/types"
import type { Unit } from "./settings"
import type { Tone } from "./sky"
import { hourLabel, hourOf, minutesBetween, clock, span } from "./time"
import { speed, speedUnit, temp } from "./units"

export const HOURS_AHEAD = 18

type Activity = {
  id: string
  name: string
  tone: Tone
  icon: string
  /** The most `score` can return, so every activity fills the same 0–100 */
  best: number
  /** Below this a window isn't worth recommending */
  floor: number
  score: (h: Hour) => number
}

const within = (v: number, lo: number, hi: number) => v >= lo && v <= hi
/** Points for the first [limit, points] step the value is under */
const step = (v: number, steps: [number, number][]) => steps.find(([limit]) => v < limit)?.[1] ?? 0

const ACTIVITIES: Activity[] = [
  {
    id: "running",
    name: "Running",
    tone: "lime",
    icon: "M50 22A35 35 0 1 1 49.9 22ZM50 58V38M38 4H62M50 4V22",
    best: 110,
    floor: 50,
    score(h) {
      const at = hourOf(h.time)
      const comfort = within(h.feels, 10, 18) ? 40 : within(h.feels, 5, 22) ? 25 : 0
      const time = within(at, 6, 10) ? 10 : within(at, 17, 20) ? 5 : 0
      return (
        comfort +
        step(h.wind, [
          [20, 30],
          [35, 18],
        ]) +
        step(h.rain, [
          [20, 30],
          [40, 15],
        ]) +
        time -
        (h.isDay ? 0 : 30)
      )
    },
  },
  {
    id: "cycling",
    name: "Cycling",
    tone: "sky",
    icon: "M22 44a21 21 0 1 1 -.1 0ZM78 44a21 21 0 1 1 -.1 0ZM22 65L38 32H66L78 65M38 32L52 65L66 32M30 24H46M66 32L62 16H76",
    best: 110,
    floor: 50,
    score(h) {
      const at = hourOf(h.time)
      const comfort = within(h.feels, 15, 25) ? 40 : within(h.feels, 10, 28) ? 25 : 0
      const time = within(at, 7, 11) ? 10 : within(at, 14, 18) ? 5 : 0
      return (
        comfort +
        step(h.wind, [
          [25, 30],
          [45, 15],
        ]) +
        step(h.rain, [
          [15, 30],
          [35, 12],
        ]) +
        time -
        (h.isDay ? 0 : 30)
      )
    },
  },
  {
    id: "dining",
    name: "Outdoor dining",
    tone: "coral",
    icon: "M18 4V30A14 14 0 0 0 46 30V4M32 4V98M74 98V4C58 16 58 50 62 58H74",
    best: 115,
    floor: 55,
    score(h) {
      const at = hourOf(h.time)
      const comfort = within(h.feels, 18, 28) ? 40 : within(h.feels, 15, 32) ? 25 : 0
      const time = within(at, 11, 14) || within(at, 18, 21) ? 15 : 0
      return (
        comfort +
        step(h.wind, [
          [15, 30],
          [25, 15],
        ]) +
        step(h.rain, [
          [10, 30],
          [25, 12],
        ]) +
        time -
        (h.isDay ? 0 : 20)
      )
    },
  },
  {
    id: "photography",
    name: "Photography",
    tone: "apricot",
    icon: "M4 28H28L37 12H63L72 28H96V88H4ZM50 40a17 17 0 1 1 -.1 0Z",
    best: 115,
    floor: 45,
    score(h) {
      if (!h.isDay) return 0
      const sky = h.cloud < 20 ? 35 : h.cloud <= 60 ? 40 : h.cloud <= 80 ? 25 : 10
      const dry = h.code < 51 ? 35 : h.code <= 60 ? 10 : 0
      const lowSun = h.uv <= 1 ? 15 : 0
      return (
        sky +
        dry +
        step(h.rain, [
          [20, 25],
          [40, 12],
        ]) +
        lowSun
      )
    },
  },
]

export type Outing = Pick<Activity, "id" | "name" | "tone" | "icon"> & {
  hours: Hour[]
  /** How good each hour is, 0–100 */
  scores: number[]
  /** Where the best two hours start, or null when none are good enough */
  start: number | null
  /** "6–8 PM", or "No good window" */
  window: string
}

export function outings({ hours, nowIndex }: Forecast): Outing[] {
  const ahead = hours.slice(nowIndex, nowIndex + HOURS_AHEAD)
  return ACTIVITIES.map(({ id, name, tone, icon, best, floor, score }) => {
    const raw = ahead.map((h) => Math.max(0, score(h)))
    const pairs = raw.slice(0, -1).map((v, i) => (v + raw[i + 1]) / 2)
    const top = Math.max(...pairs)
    const start = top >= floor ? pairs.indexOf(top) : null
    return {
      id,
      name,
      tone,
      icon,
      hours: ahead,
      scores: raw.map((v) => Math.round((v / best) * 100)),
      start,
      window: start === null ? "No good window" : span(ahead[start].time),
    }
  })
}

/** What there is to plan for, before any forecast has loaded */
export const ACTIVITY_NAMES = ACTIVITIES.map((a) => a.name)

const feelsWord = (c: number) =>
  c < 0 ? "Freezing" : c < 8 ? "Cold" : c < 15 ? "Cool" : c < 22 ? "Mild" : c < 29 ? "Warm" : "Hot"
const rainWord = (p: number) => (p < 15 ? "dry" : p < 40 ? "mostly dry" : "likely wet")
const windWord = (w: number) => (w < 10 ? "hardly any wind" : w < 25 ? "a light breeze" : "a strong wind")
const cloudWord = (c: number) =>
  c < 20 ? "Clear skies" : c < 60 ? "A few clouds" : c < 85 ? "Heavy cloud" : "Full cloud"

/** Everything Best times says about one outing, from its own two hours */
export function explain(outing: Outing, forecast: Forecast, unit: Unit) {
  if (outing.start === null) {
    return {
      note: "maybe tomorrow",
      why: `Nothing in the next ${HOURS_AHEAD} hours is good enough to recommend.`,
      list: ["Taller columns are still the better hours", "Check again later today"],
      average: null,
    }
  }
  const [a, b] = outing.hours.slice(outing.start, outing.start + 2)
  const mean = (k: "feels" | "temp" | "wind" | "uv") => (a[k] + b[k]) / 2
  const average = {
    temp: mean("temp"),
    wind: mean("wind"),
    rain: Math.max(a.rain, b.rain),
    uv: mean("uv"),
  }

  const today = forecast.days.find((d) => d.date === a.time.slice(0, 10))
  const toSunset = today ? minutesBetween(a.time, today.sunset) : -1
  const fromSunrise = today ? minutesBetween(today.sunrise, a.time) : -1
  const nearSunset = toSunset > 0 && toSunset <= 150
  const nearSunrise = fromSunrise > -60 && fromSunrise <= 60

  const words = `${feelsWord(mean("feels"))} and ${rainWord(average.rain)}, with ${windWord(average.wind)}.`
  const why =
    outing.id === "photography"
      ? `${cloudWord((a.cloud + b.cloud) / 2)}${nearSunset || nearSunrise ? " and low sun" : ""}, with ${windWord(average.wind)}.`
      : words

  const list = [
    `Feels like ${temp(a.feels, unit)} at ${hourLabel(a.time)}`,
    average.rain < 15 ? "No rain expected" : `${average.rain}% chance of rain`,
    today && nearSunset
      ? `Sunset at ${clock(today.sunset)}`
      : average.uv >= 6
        ? "The UV is high, so wear sunscreen"
        : `Gusts up to ${speed(Math.max(a.gust, b.gust), unit)} ${speedUnit(unit)}`,
  ]

  const note =
    outing.start === 0
      ? "go now"
      : nearSunset && outing.id === "photography"
        ? "golden hour"
        : outing.start === 1
          ? "in an hour"
          : `in ${outing.start} hours`

  return { note, why, list, average }
}

/** The whole day as one number out of 100 */
export function dayScore({ now, days }: Forecast) {
  const f = now.feels
  const comfort = within(f, 18, 24) ? 30 : within(f, 10, 30) ? 18 : within(f, 2, 35) ? 8 : 0
  const rain = step(days[0].rain, [
    [10.1, 25],
    [25.1, 20],
    [50.1, 12],
    [70.1, 5],
  ])
  const dry = now.code >= 51 ? Math.max(0, rain - 10) : rain
  const wind = step(now.wind, [
    [15.1, 20],
    [30.1, 15],
    [50.1, 8],
    [70.1, 3],
  ])
  const uv = now.isDay
    ? step(now.uv, [
        [3.1, 15],
        [6.1, 12],
        [9.1, 6],
        [11.1, 2],
      ])
    : 15
  const sky = now.code <= 1 ? 10 : now.code === 2 ? 8 : now.code === 3 ? 5 : now.code <= 48 ? 2 : 0
  // Clear and still doesn't make dangerous heat or cold a good day.
  const most = f > 38 || f < -15 ? 25 : 100
  const score = Math.min(most, comfort + dry + wind + uv + sky)
  const label =
    score >= 85
      ? "excellent"
      : score >= 70
        ? "great"
        : score >= 55
          ? "good"
          : score >= 40
            ? "fair"
            : score >= 20
              ? "poor"
              : "rough"
  return { score, label }
}
