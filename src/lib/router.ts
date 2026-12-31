import { useSyncExternalStore, type ComponentType } from "react"
import { flushSync } from "react-dom"
import { META, SITE } from "./pages"
import { glideTo, jumpTo } from "./scroll"

// Five fixed pages and one kind of city page don't need a routing library. A
// page's code loads before the address changes, so a navigation never shows an
// empty frame.

export type Path = keyof typeof META | `/weather/${string}`

const PAGES: Record<keyof typeof META, () => Promise<{ default: ComponentType }>> = {
  "/": () => import("@/pages/home"),
  "/forecast": () => import("@/pages/forecast"),
  "/best-times": () => import("@/pages/best-times"),
  "/map": () => import("@/pages/map"),
  "/weather": () => import("@/pages/cities"),
}

const isFixed = (path: string): path is keyof typeof META => path in PAGES

export const isCityPath = (path: string): path is `/weather/${string}` => /^\/weather\/[a-z-]+$/.test(path)

/** A page's code and title. City pages bring the place they are about. */
async function load(path: Path) {
  if (isFixed(path)) return { View: (await PAGES[path]()).default, title: META[path].title }
  const [page, { cityAt, cityMeta }] = await Promise.all([import("@/pages/city"), import("./climate")])
  const city = cityAt(path)
  return {
    View: page.default,
    title: city ? cityMeta(city).title : META["/weather"].title,
    place: city?.place,
  }
}

type Route = {
  path: Path
  View: ComponentType | null
  failed: boolean
}

const pathNow = (): Path => {
  const path = location.pathname.replace(/(.)\/$/, "$1")
  return isFixed(path) || isCityPath(path) ? path : "/"
}

let route: Route = { path: "/", View: null, failed: false }
const listeners = new Set<() => void>()

export const useRoute = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
    () => route,
    () => route
  )

function show(next: Route, title?: string) {
  route = next
  if (title) document.title = title
  const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (link) link.href = SITE + next.path
  listeners.forEach((l) => l())
}

/** Fetch a page's code early, when a link is pointed at or focused */
export const preload = (path: Path) => void load(path).catch(() => {})

let latest = 0
const places = new Map<string, number>() // history entry → scroll position
let entry = "first"

async function open(path: Path, arrive: () => void) {
  const mine = ++latest
  let next: Route
  let title: string | undefined
  try {
    const page = await load(path)
    next = { path, View: page.View, failed: false }
    title = page.title
  } catch {
    next = { path, View: null, failed: true }
  }
  if (mine !== latest) return
  const swap = () => {
    flushSync(() => show(next, title))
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
  route = { path: pathNow(), View: null, failed: false }
  return openFirst(route.path)
}

/**
 * Shows the first page as it is, with no transition to sit through. Resolves
 * with the place a city page is about.
 */
async function openFirst(path: Path) {
  const mine = ++latest
  try {
    const { View, title, place } = await load(path)
    if (mine === latest) show({ path, View, failed: false }, title)
    return place
  } catch {
    if (mine === latest) show({ path, View: null, failed: true })
  }
}

/** For the build, which writes pages out with no browser around */
export async function setRoute(path: Path) {
  const { View, place } = await load(path)
  route = { path, View, failed: false }
  return place
}
