import { createElement } from "react"
import { renderToString } from "react-dom/server"
import type { Path } from "./lib/router"

// Runs in Node during the build (see vite.config.ts), never in the browser. It
// writes the city pages out as HTML, for crawlers that don't run scripts and so
// that there's something to read before the app starts.

// The few browser things the app touches as it loads. It must see these first,
// so everything else is imported below.
Object.assign(globalThis, {
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  addEventListener() {},
})
Object.defineProperty(globalThis, "localStorage", { value: undefined })

export async function prerender() {
  const [{ default: App }, { ForecastProvider }, { setRoute }, { CITIES, cityMeta }, { META }] = await Promise.all([
    import("./App"),
    import("./components/forecast-provider"),
    import("./lib/router"),
    import("./lib/climate"),
    import("./lib/pages"),
  ])

  const write = async (path: Path, page: { title: string; description: string }, crumbs: string[]) => {
    const start = await setRoute(path)
    const html = renderToString(createElement(ForecastProvider, { start, children: createElement(App) }))
    return { path, ...page, crumbs, html }
  }

  const pages = [await write("/weather", META["/weather"], ["Weather by city"])]
  for (const city of CITIES)
    pages.push(await write(`/weather/${city.slug}`, cityMeta(city), ["Weather by city", city.place.name]))
  return pages
}
