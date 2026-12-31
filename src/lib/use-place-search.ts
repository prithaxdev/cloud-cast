import { useEffect, useState } from "react"
import { searchPlaces } from "./api"
import { useAsync } from "./use-async"

const PAUSE = 250

/** Places matching what's typed, asked for once the typing pauses */
export function usePlaceSearch(text: string) {
  const query = text.trim()
  const [settled, setSettled] = useState("")
  useEffect(() => {
    const id = setTimeout(() => setSettled(query), PAUSE)
    return () => clearTimeout(id)
  }, [query])

  const { data, pending, failed } = useAsync(settled || null, (signal) => searchPlaces(settled, signal))
  const waiting = query !== settled || pending
  return {
    query,
    waiting: query !== "" && waiting,
    failed: query !== "" && !waiting && failed,
    results: query !== "" && !waiting && !failed ? (data ?? []) : [],
  }
}
