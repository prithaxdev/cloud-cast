import { useLayoutEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode } from "react"
import { clsx } from "clsx"
import { navigate, PAGES, preload, type Path } from "@/lib/router"
import { Num } from "./num"

// ── Links and buttons ───────────────────────────────────────────────────────

type LinkProps = {
  to: Path | `${Path}#${string}`
  className?: string
  style?: CSSProperties
  current?: boolean
  children: ReactNode
}

export function Link({ to, className, style, current, children }: LinkProps) {
  const warm = () => {
    const path = to.split("#")[0]
    if (path in PAGES) preload(path as Path)
  }
  const onClick = (e: MouseEvent) => {
    // Leave new tabs, windows and downloads to the browser.
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navigate(to)
  }
  return (
    <a
      href={to}
      className={className}
      style={style}
      aria-current={current ? "page" : undefined}
      onClick={onClick}
      onPointerEnter={warm}
      onFocus={warm}
    >
      {children}
    </a>
  )
}

type ButtonProps = {
  children: ReactNode
  small?: boolean
  line?: boolean
} & ({ to: LinkProps["to"] } | { onClick: () => void; disabled?: boolean })

export function Button({ children, small, line, ...rest }: ButtonProps) {
  const className = clsx("btn", small && "btn-sm", line && "btn-line")
  const inside = (
    <>
      <span className="btn-oval">
        <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M1 11L10.5 1.5M3 1.2H10.8V9" />
        </svg>
      </span>
      <span className="btn-pill">{children}</span>
    </>
  )
  return "to" in rest ? (
    <Link to={rest.to} className={className}>
      {inside}
    </Link>
  ) : (
    <button type="button" className={className} onClick={rest.onClick} disabled={rest.disabled}>
      {inside}
    </button>
  )
}

// ── Controls ────────────────────────────────────────────────────────────────

type SwitchProps = {
  off: string
  on: string
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export function Switch({ off, on, label, checked, onChange }: SwitchProps) {
  return (
    <span className="inline-flex items-center gap-[13px] font-semibold tracking-tight">
      <span aria-hidden>{off}</span>
      <button
        type="button"
        role="switch"
        className="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
      />
      <span aria-hidden>{on}</span>
    </span>
  )
}

type SegmentedProps<T extends string> = {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

export function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
  const bar = useRef<HTMLDivElement>(null)
  const pill = useRef<HTMLSpanElement>(null)
  const placed = useRef(false)

  // The pill travels to the chosen option. Its first position isn't a move,
  // and neither is the font or the window changing the option's width.
  useLayoutEffect(() => {
    const p = pill.current!
    const on = bar.current!.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!on) return
    const place = (still: boolean) => {
      if (still) p.style.transition = "none"
      p.style.translate = `${on.offsetLeft}px 0`
      p.style.width = `${on.offsetWidth}px`
      if (still) {
        void p.offsetWidth
        p.style.transition = ""
      }
    }
    place(!placed.current)
    placed.current = true
    const width = on.offsetWidth
    const watch = new ResizeObserver(() => {
      if (on.offsetWidth !== width) place(true)
    })
    watch.observe(on)
    return () => watch.disconnect()
  }, [value])

  return (
    <div ref={bar} role="group" aria-label={label} className="segmented scroll-smooth motion-reduce:scroll-auto">
      <span ref={pill} aria-hidden className="segmented-pill" />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={(e) => {
            onChange(o.value)
            const el = e.currentTarget
            const row = el.parentElement!
            row.scrollTo({ left: el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2 })
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// ── Text and frames ─────────────────────────────────────────────────────────

/** A headline whose words arrive one after another on the first load */
export function Words({ children }: { children: string }) {
  return children.split(" ").map((word, i) => (
    <span key={i}>
      {i > 0 && " "}
      <span className="word" style={{ "--w": i } as CSSProperties}>
        <span>{word}</span>
      </span>
    </span>
  ))
}

type GuideProps = { left?: string; right?: string; className?: string; children: ReactNode }

/** Hairlines past every edge, a square where they cross */
export function Guide({ left, right, className, children }: GuideProps) {
  return (
    <div className={clsx("guide", className)}>
      <i className="h top-0" />
      <i className="h bottom-0" />
      <i className="v left-0" />
      <i className="v right-0" />
      {children}
      <i className="dot top-0 left-0" />
      <i className="dot top-0 right-0" />
      <i className="dot bottom-0 left-0" />
      <i className="dot right-0 bottom-0" />
      {left && <span className="cap left-2">{left}</span>}
      {right && <span className="cap right-2">{right}</span>}
    </div>
  )
}

type StatProps = { label: string; value: string; unit?: string; note?: string }

export function Stat({ label, value, unit, note }: StatProps) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-[1.22rem] leading-tight font-semibold tracking-tight">{label}</dt>
      <dd className="text-5xl leading-none font-medium tracking-[-0.03em]">
        <Num>{value}</Num>
        {unit && <sup className="top-0 ms-1 align-[0.72em] text-[0.45em] leading-[0] font-semibold">{unit}</sup>}
      </dd>
      {note && <dd className="type-small text-ink-soft">{note}</dd>}
    </div>
  )
}

export function List({ items }: { items: string[] }) {
  return (
    <ul className="list type-body">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  )
}
