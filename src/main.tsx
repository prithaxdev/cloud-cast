import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import App from "./App"
import { ForecastProvider } from "@/components/forecast-provider"
import { startRouter } from "@/lib/router"
import { startSmoothScroll } from "@/lib/scroll"

startSmoothScroll()
startRouter()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ForecastProvider>
      <App />
    </ForecastProvider>
  </StrictMode>
)
