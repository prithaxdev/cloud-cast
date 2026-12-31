import { useState, type CSSProperties } from "react"

/** A number whose changed digits cross-fade, rising or falling with it. */
export function Num({ children: text }: { children: string }) {
  const [shown, setShown] = useState({ text, old: text, run: 0 })
  if (shown.text !== text) setShown({ text, old: shown.text, run: shown.run + 1 })

  const { old, run } = shown
  const comparable = old.length === text.length
  if (run === 0) return <>{text}</>
  const dir = parseFloat(text) >= parseFloat(old) ? 1 : -1
  return (
    <span key={run} style={{ "--dir": dir } as CSSProperties}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {[...text].map((char, i) =>
          comparable && old[i] === char ? (
            char
          ) : (
            <span key={i} className="digit">
              {comparable && <span className="digit-old">{old[i]}</span>}
              <span className="digit digit-new">{char}</span>
            </span>
          )
        )}
      </span>
    </span>
  )
}
