import type { Forecast, Hour } from "@/types"
import type { Unit } from "./settings"
import { skyOf, type Sky } from "./sky"
import { hourLabel, localIso, minutesBetween, nextDate, weekday } from "./time"
import { speed, speedUnit, temp } from "./units"

// ── One sentence for what the sky does next ─────────────────────────────────

const NOW: Record<Sky, string> = {
  sun: "Sunny",
  suncloud: "Partly cloudy",
  cloud: "Cloudy",
  wind: "Windy",
  rain: "Rain",
  storm: "Storms",
  snow: "Snow",
  fog: "Fog",
  moon: "Clear",
  mooncloud: "Partly cloudy",
}
const NEXT: Record<Sky, string> = {
  sun: "sun",
  suncloud: "some sun",
  cloud: "cloud",
  wind: "wind",
  rain: "rain",
  storm: "storms",
  snow: "snow",
  fog: "fog",
  moon: "clear skies",
  mooncloud: "some cloud",
}
// Day turning to night isn't a change in the weather by itself.
const GROUP: Partial<Record<Sky, Sky>> = { moon: "sun", mooncloud: "suncloud" }
const group = (s: Sky) => GROUP[s] ?? s

/** "Cloudy until 6 PM, then clear skies." */
export function outlook({ now, hours, nowIndex }: Forecast) {
  const current = skyOf(now)
  const ahead = hours.slice(nowIndex + 1, nowIndex + 19)
  const change = ahead.findIndex((h, i) => {
    const sky = group(skyOf(h))
    const after = ahead[i + 1]
    // It has to last two hours to be worth saying.
    return sky !== group(current) && after && group(skyOf(after)) === sky
  })
  if (change === -1) return `${NOW[current]} for the next 18 hours.`
  const at = ahead[change]
  return `${NOW[current]} until ${hourLabel(at.time)}, then ${NEXT[skyOf(at)]}.`
}

// ── Things worth knowing ────────────────────────────────────────────────────

export type Insight = {
  id: string
  /** 1 danger · 2 plan around it · 3 good to know · 4 the time of day */
  priority: 1 | 2 | 3 | 4
  title: string
  text: string
}

export function insights(forecast: Forecast, unit: Unit, minute: number): Insight[] {
  const { now, days } = forecast
  const today = days[0]
  const { code, isDay, feels, gust } = now
  const found: Insight[] = []
  const add = (priority: Insight["priority"], id: string, title: string, text: string) =>
    found.push({ id, priority, title, text })
  const has = (...ids: string[]) => found.some((f) => ids.includes(f.id))
  const gusts = `${speed(gust, unit)} ${speedUnit(unit)}`

  // 1 · Danger
  if (code >= 96) add(1, "storm", "Thunderstorm with hail", "Stay indoors, and bring in anything left outside.")
  else if (code === 95)
    add(1, "storm", "Thunderstorm", "Lightning is close. Find shelter, away from open ground and tall trees.")
  if (code === 65 || code === 82)
    add(1, "downpour", "Heavy rain", "Roads may flood and it’s hard to see. Drive slowly.")
  if (code === 75 || code === 86) add(1, "blizzard", "Heavy snow", "Avoid travel if you can.")
  if (feels > 38) add(1, "heat", "Dangerous heat", "Stay indoors where you can, and drink water often.")
  if (feels < -15) add(1, "cold", "Dangerous cold", "Frostbite can set in within minutes. Cover any bare skin.")
  if (gust > 90) add(1, "gale", "Extreme gusts", `Gusts up to ${gusts} can damage buildings. Stay indoors.`)

  // 2 · Plan around it
  if (!has("storm", "downpour", "blizzard")) {
    if ((code >= 51 && code <= 67) || code === 80 || code === 81) {
      const icy = code === 56 || code === 57 || code === 66 || code === 67
      const light = [51, 53, 61, 80].includes(code)
      if (icy) add(2, "rain", "Freezing rain", "Paths and roads can ice over. Take care outside.")
      else if (light) add(2, "rain", "Light rain", "A small umbrella is enough.")
      else add(2, "rain", "Steady rain", "Take an umbrella and expect puddles.")
    }
    if ((code >= 71 && code <= 77) || code === 85) add(2, "snow", "Snow", "Surfaces will be slippery. Watch your step.")
    if (code === 45 || code === 48 || now.visibility < 1)
      add(2, "fog", "Hard to see far", "Use low beams and leave more room when you drive.")
    if (gust > 60 && gust <= 90) add(2, "wind", "Strong gusts", `Gusts of ${gusts}. Tie down anything loose outside.`)
    if (!has("heat") && feels > 27 && now.humidity > 78)
      add(
        2,
        "muggy",
        "Hot and humid",
        `${now.humidity}% humidity makes ${temp(feels, unit)} feel heavier. Keep to the shade.`
      )
    if (isDay && today.uv >= 8)
      add(
        2,
        "uv",
        today.uv >= 11 ? "Extreme UV" : "Very high UV",
        `The UV index peaks at ${Math.round(today.uv)} today. Wear sunscreen and a hat.`
      )
  }

  // 3 · Good to know
  if (code < 51 && !has("rain") && today.rain >= 70)
    add(3, "later", "Rain later today", `There’s a ${today.rain}% chance. It’s dry for now, so keep an umbrella close.`)
  if (!has("snow", "blizzard", "cold") && feels >= -2 && feels <= 4)
    add(3, "frost", "Close to freezing", "Look out for black ice on roads and paths.")
  if (!has("heat", "muggy") && feels > 32 && feels <= 38)
    add(3, "hot", "A very hot day", "Drink water and take breaks in the shade.")

  // The next wet day, when today is dry
  if (!has("rain", "later", "storm", "downpour", "snow", "blizzard")) {
    const wet = days.slice(1).find((d) => d.rain >= 60 && d.code >= 51)
    if (wet) {
      const kind = skyOf({ code: wet.code, isDay: true })
      const name = kind === "snow" ? "Snow" : kind === "storm" ? "Storms" : "Rain"
      const dry = days.slice(1).find((d) => d.date < wet.date && d.rain < 25)
      add(
        3,
        "ahead",
        `${name} on ${weekday(wet.date, "long")}`,
        `There’s a ${wet.rain}% chance.${dry ? ` Move outdoor plans to ${weekday(dry.date, "long")}.` : ""}`
      )
    }
  }
  const danger = found.some((f) => f.priority === 1)
  if (!danger && isDay && code <= 1 && today.rain < 20)
    add(
      3,
      "sunny",
      "Clear skies",
      now.uv >= 6 ? "A good day to be out. The UV is high, so wear sunscreen." : "A good day to be out."
    )
  if (!danger && !isDay && code <= 1) add(3, "stars", "A clear night", "Good for seeing the stars.")

  // 4 · The time of day, unless something above is serious
  if (!danger) {
    const at = localIso(minute, forecast.timezone)
    const sinceRise = minutesBetween(today.sunrise, at)
    const toSet = minutesBetween(at, today.sunset)
    if (sinceRise >= 0 && sinceRise <= 45) add(4, "gold", "Golden hour", "Soft, low light just after sunrise.")
    else if (toSet > 0 && toSet <= 45) add(4, "gold", "Golden hour", "Warm, low light until sunset.")
    else if ((sinceRise < 0 && sinceRise >= -30) || (toSet <= 0 && toSet >= -30))
      add(4, "blue", "Blue hour", "The sky is deep blue for about half an hour.")
  }

  return found.sort((a, b) => a.priority - b.priority).slice(0, 3)
}

// ── The week as a mosaic ────────────────────────────────────────────────────

export const TIMES = ["8 AM", "1 PM", "7 PM", "12 AM"]
const AT = ["T08:00", "T13:00", "T19:00"]

/** Seven days across, four times down. "12 AM" is the midnight that ends a day. */
export function week({ hours, days }: Forecast) {
  const byTime = new Map(hours.map((h) => [h.time, h]))
  return TIMES.flatMap((time, row) =>
    days.map(({ date }, i) => {
      const iso = row < 3 ? date + AT[row] : `${nextDate(date)}T00:00`
      const day = i === 0 ? "Today" : weekday(date, "long")
      // Where clocks change at midnight, that hour may not exist.
      const hour = byTime.get(iso) ?? hours.find((h) => h.time > iso) ?? hours.at(-1)!
      return { hour, when: `${day}, ${time}` }
    })
  )
}

/** Why the air feels different from the thermometer */
export function feelsBecause({ temp, feels, wind, humidity, uv, isDay }: Hour) {
  const delta = feels - temp
  if (Math.abs(delta) < 1.5) return "Close to actual"
  if (delta <= -3 && wind > 20) return "Wind chill"
  if (delta >= 3 && humidity > 70) return "Humid air"
  if (delta <= -3 && humidity < 35) return "Dry air"
  if (delta >= 3 && isDay && uv > 5) return "Strong sun"
  return delta < 0 ? "A little cooler" : "A little warmer"
}
