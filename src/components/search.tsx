import { useEffect, useRef, useState } from "react"
import { Combobox } from "@base-ui/react/combobox"
import { clsx } from "clsx"
import type { Place } from "@/types"
import { searchPlaces } from "@/lib/api"
import { regionOf, useForecast } from "@/lib/forecast"
import { navigate } from "@/lib/router"
import { usePlaceSearch } from "@/lib/use-place-search"
import { Button } from "./ui"

type Option = { kind: "here" } | { kind: "place"; place: Place }
const HERE: Option = { kind: "here" }
const SHORTCUT = /Mac|iP(hone|ad)/.test(navigator.userAgent) ? "⌘K" : "Ctrl K"

type Props = {
  small?: boolean
  /** Adds the Go button, which opens the forecast */
  go?: boolean
}

/** Finds a place by name, or uses the one the visitor is in. */
export function Search({ small, go }: Props) {
  const { choose, locate } = useForecast()
  const [text, setText] = useState("")
  const [open, setOpen] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const { query, results, waiting, failed } = usePlaceSearch(text)

  const options: Option[] = query ? results.map((place) => ({ kind: "place", place })) : [HERE]

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey)) return
      e.preventDefault()
      input.current?.focus()
      input.current?.select()
      setOpen(true)
    }
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  }, [])

  const pick = (option: Option) => {
    if (option.kind === "here") locate()
    else choose(option.place)
    setText("")
    setOpen(false)
  }

  // Enter and Go take the best match, even when they beat the list to it.
  // Enter stays to watch the tiles change; Go moves on to the forecast.
  const submit = async (leave: boolean) => {
    const found = results[0] ?? (query && (await searchPlaces(query).catch(() => []))[0])
    if (found) pick({ kind: "place", place: found })
    if (leave && (found || !query)) navigate("/forecast")
    if (query && !found) input.current?.focus()
  }

  const message = waiting
    ? "Looking…"
    : failed
      ? "Search isn’t answering. Check your connection and try again."
      : query && !results.length
        ? `No place called “${query}”. Check the spelling, or try a bigger town nearby.`
        : null

  return (
    <Combobox.Root<Option>
      items={options}
      filter={null}
      value={null}
      onValueChange={(option) => option && pick(option)}
      inputValue={text}
      onInputValueChange={(value, { reason }) => {
        // The list also reports closing and picking; only typing should count.
        if (reason === "input-change") setText(value)
      }}
      open={open}
      onOpenChange={setOpen}
      autoHighlight
      itemToStringLabel={(o) => (o.kind === "place" ? o.place.name : "")}
    >
      <Combobox.InputGroup className={clsx("search", small && "search-sm")}>
        <svg
          viewBox="0 0 18 18"
          width="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden
          className="shrink-0"
        >
          <path d="M12.5 12.5L17 17M14 7.5A6.5 6.5 0 1 1 1 7.5A6.5 6.5 0 0 1 14 7.5Z" />
        </svg>
        <Combobox.Input
          ref={input}
          onKeyDown={(e) => {
            const highlighted = e.currentTarget.hasAttribute("aria-activedescendant")
            if (e.key !== "Enter" || highlighted || e.nativeEvent.isComposing) return
            e.preventDefault()
            void submit(false)
          }}
          placeholder="Search a city"
          aria-label="Search a city"
          autoComplete="off"
          spellCheck={false}
        />
        {!text && <kbd aria-hidden>{SHORTCUT}</kbd>}
        {go && (
          <Button small onClick={() => void submit(true)}>
            Go
          </Button>
        )}
      </Combobox.InputGroup>
      <Combobox.Portal>
        <Combobox.Positioner sideOffset={8} align="start" className="z-50">
          <Combobox.Popup className="search-popup">
            <Combobox.Status className={message ? "px-[14px] py-3 type-small text-ink-soft" : "sr-only"}>
              {message}
            </Combobox.Status>
            <Combobox.List>
              {(option: Option) =>
                option.kind === "here" ? (
                  <Combobox.Item key="here" value={option} className="search-option">
                    <svg viewBox="0 0 18 18" width="18" fill="currentColor" aria-hidden className="shrink-0">
                      <path d="M17 1L11 17L8 10L1 7Z" />
                    </svg>
                    <span className="font-semibold">Use my location</span>
                  </Combobox.Item>
                ) : (
                  <Combobox.Item
                    key={`${option.place.latitude},${option.place.longitude}`}
                    value={option}
                    className="search-option"
                  >
                    <span className="min-w-0">
                      <span className="block truncate leading-tight font-semibold">{option.place.name}</span>
                      <span className="soft block truncate type-small text-ink-soft">{regionOf(option.place)}</span>
                    </span>
                  </Combobox.Item>
                )
              }
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  )
}
