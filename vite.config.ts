import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { createServer, defineConfig, type Plugin } from "vite"
import { META, SITE } from "./src/lib/pages.ts"

type Page = { path: string; title: string; description: string; crumbs?: string[]; html?: string }

const alias = { "@": path.resolve(__dirname, "./src") }

const FIXED: Page[] = Object.entries(META).map(([path, meta]) => ({ path, ...meta }))

/** Where a city page sits in the site, for the line above a search result */
const trail = (page: Page) =>
  JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: page.crumbs!.map((name, i, { length }) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: SITE + (i === length - 1 ? page.path : "/weather"),
    })),
  })

/** index.html with one page's own title, description, address and content */
function fill(template: string, page: Page) {
  const html = template
    .replaceAll("%TITLE%", page.title)
    .replaceAll("%DESCRIPTION%", page.description)
    .replaceAll("%URL%", SITE + page.path)
    .replaceAll("%SITE%", SITE)
  if (!page.html) return html
  return (
    html
      // The words are already there to read, so they don't make an entrance.
      .replace(" data-intro", "")
      .replace("</head>", () => `  <script type="application/ld+json">${trail(page)}</script>\n  </head>`)
      .replace('<div id="root"></div>', () => `<div id="root">${page.html}</div>`)
      .replace(
        /<noscript>[^]*?<\/noscript>/,
        '<noscript><p class="wrap pb-8">Turn on JavaScript to see today’s forecast.</p></noscript>'
      )
  )
}

/** Runs src/prerender.ts, which writes the city pages out as HTML */
async function cityPages(): Promise<Page[]> {
  const server = await createServer({
    configFile: false,
    appType: "custom",
    logLevel: "error",
    server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true },
    plugins: [react()],
    resolve: { alias },
  })
  try {
    const { prerender } = await server.ssrLoadModule("/src/prerender.ts")
    return await prerender()
  } finally {
    await server.close()
  }
}

/**
 * Writes an HTML file for every page, and the sitemap that lists them. Without
 * the files, every address would answer with the home page's title and
 * canonical link, and search engines would drop the rest as copies.
 */
function pagePerRoute(): Plugin {
  return {
    name: "page-per-route",
    transformIndexHtml(html, { server, originalUrl = "/" }) {
      if (!server) return
      const route = originalUrl.split("?")[0]
      return fill(html, FIXED.find((p) => p.path === route) ?? FIXED[0])
    },
    generateBundle: {
      order: "post",
      async handler(_, bundle) {
        const index = bundle["index.html"]
        if (index?.type !== "asset") return
        const template = String(index.source)
        const written = await cityPages()
        const pages = [...FIXED.filter((p) => !written.some((w) => w.path === p.path)), ...written]
        for (const page of pages) {
          const source = fill(template, page)
          if (page.path === "/") index.source = source
          else this.emitFile({ type: "asset", fileName: `${page.path.slice(1)}.html`, source })
        }
        const urls = pages.map((p) => `  <url><loc>${SITE}${p.path}</loc></url>`).join("\n")
        this.emitFile({
          type: "asset",
          fileName: "sitemap.xml",
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
        })
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), pagePerRoute()],
  resolve: { alias },
})
