import { useEffect, useRef, useState } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet"
import { Notes } from "@/components/notes"
import { Num } from "@/components/num"
import { Search } from "@/components/search"
import { Button, List, Segmented, Words } from "@/components/ui"
import type { Place, Spot } from "@/types"
import { fetchAround, namePlace } from "@/lib/api"
import { useForecast } from "@/lib/forecast"
import { useDark, useUnit, type Unit } from "@/lib/settings"
import { fill, heat, SKIES, skyOf } from "@/lib/sky"
import { degrees, distance, distanceUnit, speed, speedUnit, temp } from "@/lib/units"
import { useAsync } from "@/lib/use-async"

// Esri's own tiles: free, and no key to run out
const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services"
const tiles = (name: string) => `${ESRI}/${name}/MapServer/tile/{z}/{y}/{x}`

type Layer = "map" | "satellite" | "terrain"
const LAYERS = [
  { value: "map", label: "Map" },
  { value: "satellite", label: "Satellite" },
  { value: "terrain", label: "Terrain" },
] as const

function layerTiles(layer: Layer, dark: boolean) {
  if (layer === "satellite") return { urls: [tiles("World_Imagery")], credit: "Esri, Maxar, Earthstar Geographics" }
  if (layer === "terrain") return { urls: [tiles("World_Topo_Map")], credit: "Esri, HERE, Garmin, USGS, OSM" }
  const shade = dark ? "Dark" : "Light"
  return {
    urls: [tiles(`Canvas/World_${shade}_Gray_Base`), tiles(`Canvas/World_${shade}_Gray_Reference`)],
    credit: "Esri, HERE, Garmin, OSM",
  }
}

export default function MapPage() {
  const { place, forecast, choose, failed: lost } = useForecast()
  const unit = useUnit()
  const dark = useDark()
  const [layer, setLayer] = useState<Layer>("map")
  const [picked, setPicked] = useState({ place, spot: 0 })
  const [naming, setNaming] = useState(false)

  const { data, failed } = useAsync(`${place.latitude},${place.longitude}`, async (signal) => ({
    place,
    spots: await fetchAround(place, signal),
  }))

  const here: Spot | undefined =
    forecast?.place === place
      ? { ...forecast.now, label: place.name, latitude: place.latitude, longitude: place.longitude }
      : undefined
  const around = data?.place === place ? data.spots : []
  const spots = here ? [here, ...around] : around

  // A choice belongs to the place it was made around.
  const index = picked.place === place && picked.spot < spots.length ? picked.spot : 0
  const spot = here ? spots[index] : undefined
  const nearby = index > 0

  const goThere = async () => {
    if (!spot) return
    setNaming(true)
    choose(await namePlace(spot.latitude, spot.longitude, spotName(spot, unit)))
    setNaming(false)
  }

  const { urls, credit } = layerTiles(layer, dark)
  const tone = spot && fill(heat(spot.temp))

  return (
    <>
      <section className="wrap grid grid-cols-1 items-start gap-8 pt-8 pb-16 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <div className="flex flex-col gap-8 max-lg:gap-5">
          <h1 className="type-title">
            <Words>Weather nearby</Words>
          </h1>
          <Search small />
        </div>

        {/* On phones the map comes before the reading it controls */}
        <div className="flex flex-col gap-8 max-lg:order-last">
          <div
            aria-live="polite"
            aria-busy={!spot && !lost}
            className="flex min-h-[270px] flex-col rounded-md p-6 text-on-color transition-[background-color] duration-400 ease-out"
            style={{ background: tone ?? "var(--rule)" }}
          >
            <h2 className="type-subhead">{spot ? spotName(spot, unit) : place.name}</h2>
            <p className="font-medium">{spot ? SKIES[skyOf(spot)].name : lost ? "No reading yet" : "Loading"}</p>
            {spot && (
              <span className="mt-auto -ml-1.5 type-numeral">
                <Num>{temp(spot.temp, unit)}</Num>
              </span>
            )}
          </div>
          {spot && (
            <List
              items={[
                `Wind ${speed(spot.wind, unit)} ${speedUnit(unit)}`,
                `Humidity ${Math.round(spot.humidity)}%`,
                nearby
                  ? compare(spot, spots[0], unit)
                  : failed
                    ? "Nearby readings didn’t load"
                    : "Pick a circle to compare",
              ]}
            />
          )}
          {nearby && (
            <Button small onClick={goThere} disabled={naming}>
              {naming ? "Finding its name…" : "Get this forecast"}
            </Button>
          )}
        </div>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div
            data-on-dark={layer === "satellite" || (layer === "map" && dark) ? "" : undefined}
            className="map relative isolate aspect-[4/5] overflow-hidden rounded-md md:aspect-[14/9.6]"
          >
            <MapContainer
              center={[place.latitude, place.longitude]}
              zoom={10}
              zoomControl={false}
              scrollWheelZoom={false}
              className="h-full w-full"
            >
              {urls.map((url, i) => (
                <TileLayer key={url} url={url} attribution={i ? undefined : `&copy; ${credit}`} />
              ))}
              {spots.map((s, i) => (
                <Pin
                  key={s.label}
                  spot={s}
                  unit={unit}
                  on={i === index}
                  tag={i === 0 && !!here}
                  onPick={() => setPicked({ place, spot: i })}
                />
              ))}
              <Follow place={place} />
              <Zoom />
            </MapContainer>
            <div className="absolute top-4 left-4 z-[1000] max-w-[calc(100%-98px)]">
              <Segmented label="Map style" options={LAYERS} value={layer} onChange={setLayer} />
            </div>
          </div>
          <p className="flex flex-wrap justify-between gap-x-6 gap-y-1 pt-3 type-small">
            <span>{coordinates(spot ?? place)}</span>
            <span className="text-ink-soft">
              Circles are about {distance(28, unit)} {distanceUnit(unit)} away
            </span>
          </p>
        </div>
      </section>
      <Notes
        title="How to read the map"
        notes={[
          [
            "The circles",
            `The one in the middle is the place you picked. The other eight are about ${distance(28, unit)} ${distanceUnit(unit)} away, one in each direction.`,
          ],
          [
            "The colours",
            `Colour is the temperature, from lilac at ${temp(0, unit)} and below to coral at ${temp(25, unit)} and above.`,
          ],
          [
            "Comparing",
            "Pick a circle to see its wind, humidity and how much warmer or cooler it is. Height and the sea make the biggest differences.",
          ],
        ]}
      />
    </>
  )
}

/** The API labels spots in km; miles need their own */
const spotName = (spot: Spot, unit: Unit) =>
  spot.label.replace(/^(\d+) km/, (_, km) => `${distance(Number(km), unit)} ${distanceUnit(unit)}`)

const coordinates = ({ latitude: lat, longitude: lon }: { latitude: number; longitude: number }) =>
  `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? "N" : "S"}, ${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? "E" : "W"}`

function compare(spot: Spot, here: Spot, unit: Unit) {
  const gap = degrees(spot.temp, unit) - degrees(here.temp, unit)
  if (gap === 0) return `As warm as ${here.label}`
  return `${Math.abs(gap)}° ${gap > 0 ? "warmer" : "cooler"} than ${here.label}`
}

type PinProps = { spot: Spot; unit: Unit; on: boolean; tag: boolean; onPick: () => void }

const SIZE = 52

function Pin({ spot, unit, on, tag, onPick }: PinProps) {
  const node = document.createElement("div")
  node.className = "pin"
  node.style.setProperty("--tone", fill(heat(spot.temp)))
  node.textContent = temp(spot.temp, unit)
  // Names come from a search service, so they go in as text, never markup.
  if (tag) node.append(Object.assign(document.createElement("span"), { className: "pin-tag", textContent: spot.label }))
  if (on) node.append(Object.assign(document.createElement("span"), { className: "pin-box handles" }))

  return (
    <Marker
      position={[spot.latitude, spot.longitude]}
      icon={L.divIcon({ className: "", html: node, iconSize: [SIZE, SIZE] })}
      title={`${spotName(spot, unit)}, ${temp(spot.temp, unit)}, ${SKIES[skyOf(spot)].name.toLowerCase()}`}
      zIndexOffset={on ? 1000 : 0}
      eventHandlers={{ click: onPick }}
    />
  )
}

/** Keeps the ring of readings in frame when the place or the size changes */
function Follow({ place }: { place: Place }) {
  const map = useMap()
  const first = useRef(true)
  useEffect(() => {
    const { latitude: lat, longitude: lon } = place
    const y = 0.3
    const x = y / Math.max(0.05, Math.cos((lat * Math.PI) / 180))
    const ring = L.latLngBounds([lat - y, lon - x], [lat + y, lon + x])
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    // Room for the controls along the top, and for whole circles at the edges
    const fit: L.FitBoundsOptions = { paddingTopLeft: [8, 60], paddingBottomRight: [8, 24] }
    if (first.current || calm) map.fitBounds(ring, { ...fit, animate: false })
    else map.flyToBounds(ring, { ...fit, duration: 1.4 })
    first.current = false
    map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>')
    const resize = new ResizeObserver(() => map.invalidateSize())
    resize.observe(map.getContainer())
    return () => resize.disconnect()
  }, [map, place])
  return null
}

function Zoom() {
  const map = useMap()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (box.current) L.DomEvent.disableClickPropagation(box.current)
  }, [])
  const button =
    "grid size-12 place-items-center bg-white text-2xl font-medium text-black transition-[background-color] duration-400 ease-out hover:bg-lime focus-visible:outline-black focus-visible:-outline-offset-4"
  return (
    <div ref={box} className="absolute top-4 right-4 z-[1000] flex flex-col gap-px border border-black bg-black">
      <button type="button" aria-label="Zoom in" className={button} onClick={() => map.zoomIn()}>
        +
      </button>
      <button type="button" aria-label="Zoom out" className={button} onClick={() => map.zoomOut()}>
        −
      </button>
    </div>
  )
}
