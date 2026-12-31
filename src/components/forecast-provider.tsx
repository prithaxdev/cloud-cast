import { useCallback, useEffect, useEffectEvent, useMemo, useState, type ReactNode } from "react"
import type { Place } from "@/types"
import { fetchForecast, namePlace } from "@/lib/api"
import { ForecastContext } from "@/lib/forecast"
import { load, save } from "@/lib/settings"
import { useAsync } from "@/lib/use-async"

const PLACE_KEY = "sunspell-location"
const STALE_AFTER = 15 * 60_000

// Shown until the visitor searches or shares where they are
const LISBON: Place = {
  name: "Lisbon",
  country: "Portugal",
  latitude: 38.7167,
  longitude: -9.1333,
}

const isPlace = (v: unknown): v is Place =>
  typeof v === "object" &&
  v !== null &&
  typeof (v as Place).name === "string" &&
  Number.isFinite((v as Place).latitude) &&
  Number.isFinite((v as Place).longitude)

type Props = {
  /** The place to open with, instead of the visitor’s own */
  start?: Place
  children: ReactNode
}

export function ForecastProvider({ start, children }: Props) {
  const [saved] = useState(() => load(PLACE_KEY, isPlace))
  const [place, setPlace] = useState<Place>(start ?? saved ?? LISBON)
  const [round, setRound] = useState(0)
  const [locating, setLocating] = useState(false)
  const [locateError, setLocateError] = useState<string | null>(null)

  const { data, pending, failed } = useAsync(`${place.latitude},${place.longitude},${place.name},${round}`, (signal) =>
    fetchForecast(place, signal)
  )

  const choose = useCallback((next: Place) => {
    save(PLACE_KEY, JSON.stringify(next))
    setLocateError(null)
    setPlace(next)
  }, [])

  const retry = useCallback(() => setRound((n) => n + 1), [])

  const ask = useCallback(
    (quiet: boolean) => {
      const fail = (message: string) => {
        setLocating(false)
        if (!quiet) setLocateError(message)
      }
      if (!navigator.geolocation) return fail("This browser can’t share your location. Search for a city instead.")
      setLocating(true)
      setLocateError(null)
      navigator.geolocation.getCurrentPosition(
        async ({ coords }) => {
          choose(await namePlace(coords.latitude, coords.longitude))
          setLocating(false)
        },
        (error) =>
          fail(
            error.code === error.PERMISSION_DENIED
              ? "Location is turned off for this site. Search for a city instead."
              : "We couldn’t find where you are. Search for a city instead."
          ),
        { timeout: 10_000 }
      )
    },
    [choose]
  )
  const locate = useCallback(() => ask(false), [ask])

  // First visit: ask once, and stay quiet if the answer is no. Someone who
  // came for one city hasn't asked about where they are.
  const onFirstVisit = useEffectEvent(() => {
    if (!saved && !start) ask(true)
  })
  useEffect(() => {
    const id = setTimeout(onFirstVisit) // once, even in StrictMode
    return () => clearTimeout(id)
  }, [])

  // A tab left open all morning catches up when it's looked at again.
  useEffect(() => {
    let loadedAt = Date.now()
    const onReturn = () => {
      if (document.hidden || Date.now() - loadedAt < STALE_AFTER) return
      loadedAt = Date.now()
      retry()
    }
    document.addEventListener("visibilitychange", onReturn)
    return () => document.removeEventListener("visibilitychange", onReturn)
  }, [retry])

  const value = useMemo(
    () => ({
      place,
      forecast: data,
      pending,
      failed,
      locating,
      locateError,
      choose,
      visit: setPlace,
      locate,
      retry,
    }),
    [place, data, pending, failed, locating, locateError, choose, locate, retry]
  )

  return <ForecastContext value={value}>{children}</ForecastContext>
}
