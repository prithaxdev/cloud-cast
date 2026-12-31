import type { Unit } from "./settings"

/** Rounded degrees in the chosen unit, without the sign */
export const degrees = (celsius: number, unit: Unit) => {
  const value = Math.round(unit === "celsius" ? celsius : celsius * 1.8 + 32)
  return value === 0 ? 0 : value // never "-0"
}

export const temp = (celsius: number, unit: Unit) => `${degrees(celsius, unit)}°`

export const speed = (kmh: number, unit: Unit) => Math.round(unit === "celsius" ? kmh : kmh / 1.609)

export const speedUnit = (unit: Unit) => (unit === "celsius" ? "km/h" : "mph")

export const distance = (km: number, unit: Unit) => Math.round(unit === "celsius" ? km : km / 1.609)

export const distanceUnit = (unit: Unit) => (unit === "celsius" ? "km" : "mi")

export const rainfall = (mm: number, unit: Unit) =>
  unit === "celsius" ? `${Math.round(mm)}\u00a0mm` : `${(mm / 25.4).toFixed(1)}\u00a0in`
