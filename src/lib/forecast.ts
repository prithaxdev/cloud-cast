import { createContext, use } from "react"
import type { Forecast, Place } from "@/types"

export type ForecastState = {
  /** The place asked for. Its numbers may still be on the way. */
  place: Place
  /** The last forecast that loaded, with the place it is for */
  forecast: Forecast | undefined
  pending: boolean
  failed: boolean
  locating: boolean
  /** Why the visitor's location couldn't be used */
  locateError: string | null
  choose: (place: Place) => void
  /** Shows a place without remembering it as the visitor’s own */
  visit: (place: Place) => void
  locate: () => void
  retry: () => void
}

export const ForecastContext = createContext<ForecastState | null>(null)

export function useForecast() {
  const state = use(ForecastContext)
  if (!state) throw new Error("useForecast needs a ForecastProvider above it")
  return state
}

export const regionOf = (place: Place) => [place.admin1, place.country].filter((x) => x && x !== place.name).join(", ")
