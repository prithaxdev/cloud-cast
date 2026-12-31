import type { Day, Hour } from "@/types"
import type { Shape } from "./shapes"

export type Tone = "lilac" | "steel" | "sky" | "sage" | "lime-light" | "lime" | "apricot" | "coral"

export const fill = (tone: Tone) => `var(--${tone})`

/** The heat scale. Each step holds up to and including its own top, in °C. */
export const HEAT: { tone: Tone; top: number }[] = [
  { tone: "lilac", top: 0 },
  { tone: "steel", top: 10 },
  { tone: "sky", top: 12 },
  { tone: "sage", top: 15 },
  { tone: "lime-light", top: 18 },
  { tone: "lime", top: 21 },
  { tone: "apricot", top: 24 },
  { tone: "coral", top: Infinity },
]

export const heat = (celsius: number): Tone => HEAT.find((s) => Math.round(celsius) <= s.top)!.tone

export type Sky = "sun" | "suncloud" | "cloud" | "rain" | "snow" | "storm" | "wind" | "fog" | "moon" | "mooncloud"

export const SKIES: Record<Sky, { shape: Shape; name: string }> = {
  sun: { shape: "sun", name: "Sunny" },
  suncloud: { shape: "suncloud", name: "Sun and cloud" },
  cloud: { shape: "cloud", name: "Cloudy" },
  wind: { shape: "wind", name: "Windy" },
  rain: { shape: "rain", name: "Rain" },
  storm: { shape: "storm", name: "Storm" },
  snow: { shape: "snow", name: "Snow" },
  fog: { shape: "fog", name: "Fog" },
  moon: { shape: "moon", name: "Clear night" },
  mooncloud: { shape: "mooncloud", name: "Cloudy night" },
}

const WINDY = 30 // km/h

/** WMO weather code → the picture that stands for it */
export function skyOf({ code, isDay, wind = 0 }: Pick<Hour, "code"> & { isDay: boolean; wind?: number }): Sky {
  if (code >= 95) return "storm"
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow"
  if (code >= 51) return "rain"
  if (code === 45 || code === 48) return "fog"
  if (wind >= WINDY) return "wind"
  if (code === 3) return "cloud"
  if (code === 2) return isDay ? "suncloud" : "mooncloud"
  return isDay ? "sun" : "moon"
}

/** What a chance of "rain" would really bring down */
export const falls = ({ code, temp }: Pick<Hour, "code" | "temp">) =>
  skyOf({ code, isDay: true }) === "snow" || (code < 51 && temp <= 0) ? "snow" : "rain"

/**
 * The picture for a whole day: what its daylight hours mostly look like. The
 * service's own daily code is the worst hour, so a dry day with one grey hour
 * would read as grey. Wet weather still wins when it's likely.
 */
export function skyOfDay(day: Day, hours: Hour[]): Sky {
  if (day.code >= 51 && day.rain >= 40) return skyOf({ ...day, isDay: true })
  const count = new Map<Sky, number>()
  for (const h of hours)
    if (h.time > day.sunrise && h.time < day.sunset) {
      const sky = skyOf({ ...h, isDay: true })
      count.set(sky, (count.get(sky) ?? 0) + 1)
    }
  const [most] = [...count].sort((a, b) => b[1] - a[1])
  return most ? most[0] : skyOf({ ...day, isDay: true })
}

export function uvLevel(uv: number) {
  const n = Math.round(uv)
  if (n <= 2) return "Low"
  if (n <= 5) return "Moderate"
  if (n <= 7) return "High"
  if (n <= 10) return "Very high"
  return "Extreme"
}

const FROM = ["North", "Northeast", "East", "Southeast", "South", "Southwest", "West", "Northwest"]
export const windFrom = (deg: number) => FROM[Math.round(deg / 45) % 8]
