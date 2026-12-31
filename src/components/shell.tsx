import { useEffect, useState, type ReactNode } from "react"
import { Logo } from "@/assets/Logo"
import { useForecast } from "@/lib/forecast"
import { isCityPath, useRoute, type Path } from "@/lib/router"
import { setDark, setUnit, useDark, useUnit } from "@/lib/settings"
import { Button, Link, Switch } from "./ui"

const LINKS: { to: Path; label: string }[] = [
  { to: "/forecast", label: "Forecast" },
  { to: "/best-times", label: "Best times" },
  { to: "/map", label: "Map" },
]

/** True while reading down the page; the nav returns on the way up */
function useReadingDown() {
  const [down, setDown] = useState(false)
  useEffect(() => {
    let last = scrollY
    const onScroll = () => {
      const y = scrollY
      if (Math.abs(y - last) < 6) return
      setDown(y > last && y > 160)
      last = y
    }
    addEventListener("scroll", onScroll, { passive: true })
    return () => removeEventListener("scroll", onScroll)
  }, [])
  return down
}

function Nav() {
  const { path } = useRoute()
  const away = useReadingDown()
  return (
    <div className="sticky top-3 z-40 wrap h-0">
      <nav aria-label="Main" className="nav" data-away={away}>
        <Link to="/" current={path === "/"} className="flex min-h-11 items-center">
          <Logo size={38} />
        </Link>
        <div className="nav-links">
          {LINKS.map((l) => (
            <Link key={l.to} to={l.to} current={path === l.to} className="nav-link">
              {l.label}
            </Link>
          ))}
        </div>
        <div className="flex min-h-11 items-center max-md:ms-auto">
          {path === "/forecast" ? (
            <Button small to="/map">
              See the map
            </Button>
          ) : (
            <Button small to="/forecast">
              Open forecast
            </Button>
          )}
        </div>
      </nav>
    </div>
  )
}

/** Unit and theme, as two physical switches */
export function Settings() {
  const unit = useUnit()
  const dark = useDark()
  return (
    <div className="flex flex-wrap gap-x-8 gap-y-3.5">
      <Switch
        off="°C"
        on="°F"
        label="Show Fahrenheit and miles"
        checked={unit === "fahrenheit"}
        onChange={(f) => setUnit(f ? "fahrenheit" : "celsius")}
      />
      <Switch off="Day" on="Night" label="Dark theme" checked={dark} onChange={setDark} />
    </div>
  )
}

/** Says what went wrong without taking away what still works */
function Notice() {
  const { path } = useRoute()
  const { forecast, place, failed, locateError, retry } = useForecast()
  // The city list needs no forecast, and a city page never shows another's.
  const lost = failed && path !== "/weather"
  const text = !lost
    ? locateError
    : !forecast || isCityPath(path)
      ? `Couldn’t load the weather for ${place.name}.`
      : forecast.place === place
        ? "Couldn’t refresh the forecast. You’re seeing the last one that loaded."
        : `Couldn’t load ${place.name}. Still showing ${forecast.place.name}.`
  return (
    <div role="status" className="wrap">
      {text && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 rounded-md bg-coral px-6 py-3 text-on-color">
          <p className="type-strong">{text}</p>
          {lost && (
            <button type="button" onClick={retry} className="min-h-11 type-strong underline underline-offset-4">
              Try again
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function Footer() {
  return (
    <footer className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-8">
      <Logo size={36} />
      <Settings />
      <p className="flex flex-wrap items-center gap-x-6 type-small text-ink-soft">
        <Link to="/weather" className="inline-flex min-h-11 items-center underline underline-offset-4">
          Weather by city
        </Link>
        <span>
          Weather by{" "}
          <a href="https://open-meteo.com/" className="underline underline-offset-4">
            Open-Meteo
          </a>
        </span>
      </p>
    </footer>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  const { forecast, failed } = useForecast()
  return (
    <>
      <Nav />
      <div className="h-[82px] max-md:h-[122px]" />
      <Notice />
      <main tabIndex={-1} className="min-h-[80svh]" data-lost={failed && !forecast ? "" : undefined}>
        {children}
      </main>
      <Footer />
    </>
  )
}
