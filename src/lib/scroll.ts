import Lenis from "lenis"
import "lenis/dist/lenis.css"

// Wheel scrolling glides; touch, keyboard and scrollbar stay native. Off
// entirely when the visitor asks for less motion.

const calm = matchMedia("(prefers-reduced-motion: reduce)")
let lenis: Lenis | null = null

function sync() {
  if (calm.matches) {
    lenis?.destroy()
    lenis = null
  } else {
    lenis ??= new Lenis({ autoRaf: true, lerp: 0.11, allowNestedScroll: true })
  }
}

export function startSmoothScroll() {
  sync()
  calm.addEventListener("change", sync)
}

/** Lands at once: for page changes and the back button */
export function jumpTo(y: number) {
  if (lenis) {
    lenis.resize()
    lenis.scrollTo(y, { immediate: true, force: true })
  } else window.scrollTo(0, y)
}

/** Travels there, clear of the floating nav */
export function glideTo(el: Element) {
  const gap = 110
  if (lenis) {
    lenis.resize()
    lenis.scrollTo(el as HTMLElement, {
      offset: -gap,
      duration: 1.2,
      // The design system's own curve: slow at both ends
      easing: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2),
    })
  } else {
    window.scrollTo(0, el.getBoundingClientRect().top + scrollY - gap)
  }
}
