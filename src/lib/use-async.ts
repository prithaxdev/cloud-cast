import { useEffect, useEffectEvent, useState } from "react"

type Settled<T> = { key: string; data?: T; failed?: boolean }

/**
 * Runs `load` whenever `key` changes and drops answers that arrive late.
 * `data` keeps the last good answer while the next one loads, so check
 * `pending` before treating it as the answer to the current key.
 */
export function useAsync<T>(key: string | null, load: (signal: AbortSignal) => Promise<T>) {
  const [settled, setSettled] = useState<Settled<T>>({ key: "" })
  const run = useEffectEvent(load)

  useEffect(() => {
    if (key === null) return
    const abort = new AbortController()
    run(abort.signal).then(
      (data) => {
        if (!abort.signal.aborted) setSettled({ key, data })
      },
      () => {
        if (!abort.signal.aborted) setSettled((last) => ({ key, data: last.data, failed: true }))
      }
    )
    return () => abort.abort()
  }, [key])

  const pending = key !== null && settled.key !== key
  return {
    data: settled.data,
    pending,
    failed: !pending && settled.failed === true,
  }
}
