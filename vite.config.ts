import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"
import { META, SITE } from "./src/lib/pages.ts"

type Route = keyof typeof META

/** index.html with one page's own title, description and address filled in */
const fill = (html: string, route: Route) =>
  html
    .replaceAll("%TITLE%", META[route].title)
    .replaceAll("%DESCRIPTION%", META[route].description)
    .replaceAll("%URL%", SITE + route)
    .replaceAll("%SITE%", SITE)

/**
 * Writes forecast.html, best-times.html and map.html beside index.html. Without
 * them every address would answer with the home page's title and canonical link,
 * and search engines would drop the other three as copies.
 */
function pagePerRoute(): Plugin {
  return {
    name: "page-per-route",
    transformIndexHtml(html, { server, originalUrl = "/" }) {
      if (!server) return
      const route = originalUrl.split("?")[0]
      return fill(html, route in META ? (route as Route) : "/")
    },
    generateBundle: {
      order: "post",
      handler(_, bundle) {
        const index = bundle["index.html"]
        if (index?.type !== "asset") return
        const html = String(index.source)
        for (const route of Object.keys(META) as Route[]) {
          if (route === "/") index.source = fill(html, route)
          else this.emitFile({ type: "asset", fileName: `${route.slice(1)}.html`, source: fill(html, route) })
        }
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), pagePerRoute()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
