import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import App from "./App"
import { ForecastProvider } from "@/components/forecast-provider"
import { startRouter } from "@/lib/router"
import { startSmoothScroll } from "@/lib/scroll"
import type { Place } from "@/types"

const root = document.getElementById("root")!

const render = (start?: Place) =>
  createRoot(root).render(
    <StrictMode>
      <ForecastProvider start={start}>
        <App />
      </ForecastProvider>
    </StrictMode>
  )

startSmoothScroll()
const first = startRouter()

// City pages arrive already written out. They stay on screen until the same
// page is ready to take over.
if (location.pathname.startsWith("/weather")) void first.then(render)
else render()
