import { useSyncExternalStore } from "react"

// Unit and theme are small, global and outlive a reload, so they live in
// localStorage behind a store and need no provider.

function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Private windows can refuse storage; the setting then lasts the visit.
  }
}

export function load<T>(key: string, isValid: (v: unknown) => v is T) {
  try {
    const value: unknown = JSON.parse(read(key) ?? "null")
    return isValid(value) ? value : null
  } catch {
    return null
  }
}

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}

// ── Unit ────────────────────────────────────────────────────────────────────

export type Unit = "celsius" | "fahrenheit"
const UNIT_KEY = "sunspell-unit"
let unit: Unit = read(UNIT_KEY) === "fahrenheit" ? "fahrenheit" : "celsius"

export const useUnit = () =>
  useSyncExternalStore(
    subscribe,
    () => unit,
    () => unit
  )

export function setUnit(next: Unit) {
  unit = next
  save(UNIT_KEY, next)
  emit()
}

// ── Theme ───────────────────────────────────────────────────────────────────
// index.html sets the class before first paint, by the same rule.

const THEME_KEY = "theme"
const system = matchMedia("(prefers-color-scheme: dark)")
let theme = read(THEME_KEY)

const isDark = () => theme === "dark" || (theme !== "light" && system.matches)

export const useDark = () => useSyncExternalStore(subscribe, isDark, isDark)

function paint() {
  const apply = () => {
    document.documentElement.classList.toggle("dark", isDark())
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", isDark() ? "#1c1c1a" : "#f0f0f0")
    emit()
  }
  if (!document.startViewTransition) return apply()
  // One cross-fade of the whole page, not every element fading by itself
  document.documentElement.dataset.transition = "theme"
  document.startViewTransition(apply)
}

export function setDark(dark: boolean) {
  // Matching the device again means following it again.
  theme = dark === system.matches ? "system" : dark ? "dark" : "light"
  save(THEME_KEY, theme)
  paint()
}

system.addEventListener("change", paint)
addEventListener("storage", (e) => {
  if (e.key === THEME_KEY) {
    theme = e.newValue
    paint()
  } else if (e.key === UNIT_KEY) {
    unit = e.newValue === "fahrenheit" ? "fahrenheit" : "celsius"
    emit()
  }
})
addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() !== "d" || e.repeat) return
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if ((e.target as HTMLElement).closest("input, textarea, select")) return
  setDark(!isDark())
})
