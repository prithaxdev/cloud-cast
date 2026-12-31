import { useSyncExternalStore } from "react"

// Open-Meteo gives every time as "YYYY-MM-DDTHH:MM", already local to the
// place. These helpers read that text directly and never pass it through the
// visitor's own timezone.

const parts = (iso: string) => ({
  h: Number(iso.slice(11, 13)),
  m: Number(iso.slice(14, 16)),
})
const half = (h: number) => (h % 24 < 12 ? "AM" : "PM")
const twelve = (h: number) => h % 12 || 12

export const hourOf = (iso: string) => parts(iso).h

/** "8 PM", with a space that never breaks across lines */
export const hourLabel = (iso: string) => {
  const { h } = parts(iso)
  return `${twelve(h)}\u00a0${half(h)}`
}

/** "8:12 PM" */
export const clock = (iso: string) => {
  const { h, m } = parts(iso)
  return `${twelve(h)}:${String(m).padStart(2, "0")}\u00a0${half(h)}`
}

/** "6–8 PM", or "11 AM–1 PM" across noon */
export const span = (iso: string, hours = 2) => {
  const start = parts(iso).h
  const end = (start + hours) % 24
  return half(start) === half(end)
    ? `${twelve(start)}–${twelve(end)}\u00a0${half(end)}`
    : `${twelve(start)}\u00a0${half(start)}–${twelve(end)}\u00a0${half(end)}`
}

export const minutesBetween = (from: string, to: string) => (Date.parse(`${to}Z`) - Date.parse(`${from}Z`)) / 60_000

/** "13 h 26 min" */
export const duration = (minutes: number) => {
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  return h > 0 ? `${h}\u00a0h ${m}\u00a0min` : `${m}\u00a0min`
}

export const weekday = (date: string, style: "short" | "long" = "short") =>
  new Date(`${date.slice(0, 10)}T12:00Z`).toLocaleDateString("en-US", {
    weekday: style,
    timeZone: "UTC",
  })

/** The day after "YYYY-MM-DD" */
export const nextDate = (date: string) => new Date(Date.parse(`${date}T12:00Z`) + 86_400_000).toISOString().slice(0, 10)

/** This moment at the place, in the same form as the forecast's times */
export const localIso = (minute: number, timeZone: string) =>
  new Date(minute * 60_000).toLocaleString("sv-SE", { timeZone }).slice(0, 16).replace(" ", "T")

const thisMinute = () => Math.floor(Date.now() / 60_000)
const everyFewSeconds = (tick: () => void) => {
  const id = setInterval(tick, 5_000)
  return () => clearInterval(id)
}

/** The current minute; re-renders only when it changes */
export const useMinute = () => useSyncExternalStore(everyFewSeconds, thisMinute, thisMinute)
