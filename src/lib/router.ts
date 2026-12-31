import { useSyncExternalStore, type ComponentType } from "react"
import { flushSync } from "react-dom"
import { META, SITE } from "./pages"
import { glideTo, jumpTo } from "./scroll"

// Four fixed pages don't need a routing library. A page's code loads before
// the address changes, so a navigation never shows an empty frame.

type Page = () => Promise<{ default: ComponentType }>

export const PAGES: Record<keyof typeof META, Page> = {
  "/": () => import("@/pages/home"),
  "/forecast": () => import("@/pages/forecast"),
  "/best-times": () => import("@/pages/best-times"),
  "/map": () => import("@/pages/map"),
}

export type Path = keyof typeof PAGES

type Route = {
  path: Path
  View: ComponentType | null
  failed: boolean
}

const pathNow = (): Path => {
  const path = location.pathname.replace(/(.)\/$/, "$1")
  return path in PAGES ? (path as Path) : "/"
}

let route: Route = { path: pathNow(), View: null, failed: false }
const listeners = new Set<() => void>()

export const useRoute = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
    () => route
  )

function show(next: Route) {
  route = next
  document.title = META[next.path].title
  const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (link) link.href = SITE + next.path
  listeners.forEach((l) => l())
}

/** Fetch a page's code early, when a link is pointed at or focused */
export const preload = (path: Path) => void PAGES[path]().catch(() => {})

let latest = 0
const places = new Map<string, number>() // history entry → scroll position
let entry = "first"

async function open(path: Path, arrive: () => void) {
  const mine = ++latest
  let next: Route
  try {
    next = { path, View: (await PAGES[path]()).default, failed: false }
  } catch {
    next = { path, View: null, failed: true }
  }
  if (mine !== latest) return
  const swap = () => {
    flushSync(() => show(next))
    arrive()
  }
  if (!document.startViewTransition) return swap()
  document.documentElement.dataset.transition = "page"
  document.startViewTransition(swap)
}

const settle = () => document.querySelector<HTMLElement>("main")?.focus({ preventScroll: true })

export function navigate(to: string) {
  const url = new URL(to, location.href)
  const path = url.pathname as Path
  const land = () => {
    const target = url.hash && document.querySelector(url.hash)
    if (target) glideTo(target)
  }

  if (path === route.path && !route.failed) {
    if (url.hash) {
      history.replaceState(history.state, "", url)
      land()
    } else jumpTo(0)
    return
  }
  places.set(entry, scrollY)
  void open(path, () => {
    entry = crypto.randomUUID()
    history.pushState({ entry }, "", url)
    jumpTo(0)
    settle()
    land()
  })
}

export function startRouter() {
  history.scrollRestoration = "manual"
  history.replaceState({ entry }, "")
  addEventListener("popstate", (e) => {
    places.set(entry, scrollY)
    entry = (e.state as { entry?: string } | null)?.entry ?? "first"
    const path = pathNow()
    if (path === route.path) return
    void open(path, () => {
      jumpTo(places.get(entry) ?? 0)
      settle()
    })
  })
  // The first page is shown as it is, with no transition to sit through.
  const path = route.path
  const mine = ++latest
  PAGES[path]().then(
    (m) => mine === latest && show({ path, View: m.default, failed: false }),
    () => mine === latest && show({ path, View: null, failed: true })
  )
}
