import { useEffect } from "react"
import { Shell, Trouble } from "@/components/shell"
import { Button } from "@/components/ui"
import { useForecast } from "@/lib/forecast"
import { useRoute } from "@/lib/router"

// Long enough for the last tile of the first wave, even on a slow connection
const INTRO = 2_600

export default function App() {
  const { View, failed } = useRoute()
  const { forecast, failed: noForecast } = useForecast()

  useEffect(() => {
    if (!View) return
    const id = setTimeout(() => {
      delete document.documentElement.dataset.intro
    }, INTRO)
    return () => clearTimeout(id)
  }, [View])

  return (
    <Shell>
      {failed ? (
        <section role="alert" className="wrap flex flex-col items-start gap-8 py-20">
          <h1 className="type-display">This page didn’t load.</h1>
          <Button onClick={() => location.reload()}>Reload</Button>
        </section>
      ) : noForecast && !forecast ? (
        <Trouble />
      ) : (
        View && <View />
      )}
    </Shell>
  )
}
