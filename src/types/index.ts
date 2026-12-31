export type Place = {
  name: string
  admin1?: string
  country?: string
  latitude: number
  longitude: number
}

/** One hour at the place, in °C, km/h, hPa and km. Units convert at display. */
export type Hour = {
  /** "YYYY-MM-DDTHH:00", local to the place */
  time: string
  temp: number
  feels: number
  rain: number
  code: number
  wind: number
  gust: number
  humidity: number
  cloud: number
  pressure: number
  uv: number
  visibility: number
  isDay: boolean
}

export type Day = {
  date: string
  code: number
  high: number
  low: number
  rain: number
  wind: number
  uv: number
  sunrise: string
  sunset: string
}

type Now = Hour & { dewPoint: number; windFrom: number }

export type Forecast = {
  /** Changes with every load, so views can replay their entrance */
  id: number
  /** The place these numbers belong to, never the one still loading */
  place: Place
  timezone: string
  now: Now
  /** From midnight today, eight days long */
  hours: Hour[]
  /** Index in `hours` of the hour it is now */
  nowIndex: number
  days: Day[]
}

/** A reading at a point near the place, for the map */
export type Spot = {
  label: string
  latitude: number
  longitude: number
  temp: number
  code: number
  wind: number
  humidity: number
  isDay: boolean
}
