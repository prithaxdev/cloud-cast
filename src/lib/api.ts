import type { Day, Forecast, Hour, Place, Spot } from "@/types"

const FORECAST = "https://api.open-meteo.com/v1/forecast"
const GEOCODE = "https://geocoding-api.open-meteo.com/v1/search"
const REVERSE = "https://nominatim.openstreetmap.org/reverse"

const HOURLY = [
  "temperature_2m",
  "apparent_temperature",
  "precipitation_probability",
  "weather_code",
  "wind_speed_10m",
  "wind_gusts_10m",
  "relative_humidity_2m",
  "cloud_cover",
  "pressure_msl",
  "uv_index",
  "visibility",
  "is_day",
] as const

const CURRENT = [
  ...HOURLY.filter((k) => k !== "precipitation_probability"),
  "dew_point_2m",
  "wind_direction_10m",
] as const
type Current = (typeof CURRENT)[number]

const DAILY = [
  "weather_code",
  "temperature_2m_max",
  "temperature_2m_min",
  "precipitation_probability_max",
  "wind_speed_10m_max",
  "uv_index_max",
  "sunrise",
  "sunset",
]

type Num = number | null
type Raw = {
  timezone: string
  current: { time: string } & { [K in Current]?: Num }
  hourly: Record<(typeof HOURLY)[number], Num[]> & { time: string[] }
  daily: Record<string, Num[]> & {
    time: string[]
    sunrise: string[]
    sunset: string[]
  }
}

async function get<T>(url: string, params: Record<string, string | number>, signal?: AbortSignal): Promise<T> {
  const query = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]))
  const res = await fetch(`${url}?${query}`, { signal })
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`)
  return res.json() as Promise<T>
}

let loads = 0

export async function fetchForecast(place: Place, signal?: AbortSignal): Promise<Forecast> {
  const raw = await get<Raw>(
    FORECAST,
    {
      latitude: place.latitude,
      longitude: place.longitude,
      timezone: "auto",
      wind_speed_unit: "kmh",
      // The eighth day only supplies the midnight that ends the seventh.
      forecast_days: 8,
      current: CURRENT.join(","),
      hourly: HOURLY.join(","),
      daily: DAILY.join(","),
    },
    signal
  )

  const h = raw.hourly
  const hours = h.time.map<Hour>((time, i) => ({
    time,
    temp: h.temperature_2m[i] ?? 0,
    feels: h.apparent_temperature[i] ?? h.temperature_2m[i] ?? 0,
    rain: h.precipitation_probability[i] ?? 0,
    code: h.weather_code[i] ?? 3,
    wind: h.wind_speed_10m[i] ?? 0,
    gust: h.wind_gusts_10m[i] ?? 0,
    humidity: h.relative_humidity_2m[i] ?? 0,
    cloud: h.cloud_cover[i] ?? 0,
    pressure: h.pressure_msl[i] ?? 0,
    uv: h.uv_index[i] ?? 0,
    visibility: (h.visibility[i] ?? 0) / 1000,
    isDay: h.is_day[i] === 1,
  }))

  const d = raw.daily
  const days = d.time.slice(0, 7).map<Day>((date, i) => ({
    date,
    code: d.weather_code[i] ?? 3,
    high: d.temperature_2m_max[i] ?? 0,
    low: d.temperature_2m_min[i] ?? 0,
    rain: d.precipitation_probability_max[i] ?? 0,
    wind: d.wind_speed_10m_max[i] ?? 0,
    uv: d.uv_index_max[i] ?? 0,
    sunrise: d.sunrise[i],
    sunset: d.sunset[i],
  }))

  const c = raw.current
  const { time } = c
  const nowIndex = Math.max(
    0,
    hours.findIndex((x) => x.time.startsWith(time.slice(0, 13)))
  )
  const hour = hours[nowIndex]

  return {
    id: ++loads,
    place,
    timezone: raw.timezone,
    hours,
    nowIndex,
    days,
    now: {
      time,
      temp: c.temperature_2m ?? hour.temp,
      feels: c.apparent_temperature ?? hour.feels,
      rain: hour.rain,
      code: c.weather_code ?? hour.code,
      wind: c.wind_speed_10m ?? hour.wind,
      gust: c.wind_gusts_10m ?? hour.gust,
      humidity: c.relative_humidity_2m ?? hour.humidity,
      cloud: c.cloud_cover ?? hour.cloud,
      pressure: c.pressure_msl ?? hour.pressure,
      uv: c.uv_index ?? hour.uv,
      visibility: c.visibility == null ? hour.visibility : c.visibility / 1000,
      isDay: c.is_day === 1,
      dewPoint: c.dew_point_2m ?? 0,
      windFrom: c.wind_direction_10m ?? 0,
    },
  }
}

const AROUND = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"]
const AROUND_KM = 28

/** What it's doing in eight directions around the place, in one request. */
export async function fetchAround(place: Place, signal?: AbortSignal): Promise<Spot[]> {
  const points = AROUND.map((direction, i) => {
    const angle = (i * Math.PI) / 4
    const lat = place.latitude + (AROUND_KM * Math.cos(angle)) / 111.32
    const shrink = Math.max(0.05, Math.cos((place.latitude * Math.PI) / 180))
    const lon = place.longitude + (AROUND_KM * Math.sin(angle)) / (111.32 * shrink)
    return {
      label: `${AROUND_KM} km ${direction}`,
      latitude: Math.min(89.9, Math.max(-89.9, lat)),
      longitude: ((lon + 540) % 360) - 180,
    }
  })
  const raw = await get<Pick<Raw, "current">[]>(
    FORECAST,
    {
      latitude: points.map((p) => p.latitude.toFixed(4)).join(","),
      longitude: points.map((p) => p.longitude.toFixed(4)).join(","),
      wind_speed_unit: "kmh",
      current: "temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m,is_day",
    },
    signal
  )
  return raw.map(({ current: c }, i) => ({
    ...points[i],
    temp: c.temperature_2m ?? 0,
    code: c.weather_code ?? 3,
    wind: c.wind_speed_10m ?? 0,
    humidity: c.relative_humidity_2m ?? 0,
    isDay: c.is_day === 1,
  }))
}

export async function searchPlaces(name: string, signal?: AbortSignal): Promise<Place[]> {
  const raw = await get<{ results?: Place[] }>(GEOCODE, { name, count: 6, language: "en" }, signal)
  return (raw.results ?? []).map(({ name, admin1, country, latitude, longitude }) => ({
    name,
    admin1,
    country,
    latitude,
    longitude,
  }))
}

/** Names a pair of coordinates; the coordinates still work without a name. */
export async function namePlace(latitude: number, longitude: number, fallback = "Your location"): Promise<Place> {
  try {
    const { address = {} } = await get<{ address?: Record<string, string> }>(REVERSE, {
      lat: latitude,
      lon: longitude,
      format: "json",
      "accept-language": "en",
    })
    const name = address.city ?? address.town ?? address.village ?? address.municipality ?? address.county ?? fallback
    return {
      name,
      admin1: address.state,
      country: address.country,
      latitude,
      longitude,
    }
  } catch {
    return { name: fallback, latitude, longitude }
  }
}
