import { useEffect, type CSSProperties } from "react"
import { BestTimes, Days, NowTile } from "@/components/forecast-parts"
import { Tile } from "@/components/tile"
import { Button, Guide, Link, Words } from "@/components/ui"
import { cityAt, closest, describe, DRY, MONTHS, skyOfMonth, WET, type City } from "@/lib/climate"
import { useForecast } from "@/lib/forecast"
import { outlook } from "@/lib/outlook"
import { useRoute } from "@/lib/router"
import { useUnit } from "@/lib/settings"
import { fill, heat, SKIES } from "@/lib/sky"
import { distance, distanceUnit, rainfall, temp } from "@/lib/units"

export default function CityPage() {
  const { path } = useRoute()
  const city = cityAt(path)
  if (city) return <Found key={city.slug} city={city} />
  return (
    <section className="wrap flex flex-col items-start gap-8 py-20">
      <h1 className="type-display">We don’t have a page for that city.</h1>
      <p className="max-w-[26em] type-lead">You can still search for it on the home page and get its forecast.</p>
      <Button to="/">Search a city</Button>
    </section>
  )
}

function Found({ city }: { city: City }) {
  const { place, visit } = useForecast()

  // The page is about its own city, whatever was open before it.
  useEffect(() => {
    if (place !== city.place) visit(city.place)
  }, [place, city, visit])

  return (
    <>
      <Now city={city} />
      <Year city={city} />
      <Nearby city={city} />
    </>
  )
}

// ── Now and this week ───────────────────────────────────────────────────────

function Now({ city }: { city: City }) {
  const { forecast: loaded, place, failed } = useForecast()
  const { heat: summary } = describe(city, useUnit())
  const forecast = loaded?.place === city.place ? loaded : undefined
  const lost = failed && place === city.place && !forecast

  return (
    <>
      <section className="wrap grid grid-cols-1 gap-9 pt-12 pb-20 max-md:pt-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <div className="flex min-w-0 flex-col items-start gap-6">
          <p className="type-strong">
            <Link to="/weather" className="inline-flex min-h-11 items-center underline underline-offset-4">
              Weather by city
            </Link>
          </p>
          <h1 className="type-display">
            <Words>{`Weather in ${city.place.name}`}</Words>
          </h1>
          <div role="status" className="min-h-[2.2em] max-w-[15em] type-heading">
            {forecast && outlook(forecast)}
          </div>
          <p className="max-w-[30em] type-lead">{summary}</p>
          <div className="mt-auto pt-2">
            <Button to="/forecast">See every hour</Button>
          </div>
        </div>
        <div className="aspect-square w-full max-w-[520px] lg:justify-self-end">
          {forecast ? (
            <NowTile now={forecast.now} />
          ) : (
            <Tile
              shape="leaf"
              tone="lime-light"
              className={lost ? "w-full" : "cell-plain w-full"}
              style={{ "--n": 0 } as CSSProperties}
            />
          )}
        </div>
      </section>

      {!lost && (
        <section
          aria-busy={!forecast}
          className="wrap grid min-h-[640px] grid-cols-1 content-start gap-9 pb-20 max-lg:min-h-[1010px] lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-16"
        >
          {forecast ? (
            <>
              <Days forecast={forecast} />
              <BestTimes forecast={forecast} />
            </>
          ) : (
            <h2 className="type-title">Seven days</h2>
          )}
        </section>
      )}
    </>
  )
}

// ── The year ────────────────────────────────────────────────────────────────

function Year({ city }: { city: City }) {
  const unit = useUnit()
  const { rain, visit } = describe(city, unit)
  const { months } = city
  const low = Math.min(...months.map((m) => m.low))
  const range = Math.max(1, Math.max(...months.map((m) => m.high)) - low)
  const number = "py-1 text-right"

  return (
    <section className="border-y border-rule graph-paper">
      <div className="wrap grid grid-cols-1 gap-12 py-20 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <div className="flex flex-col gap-10">
          <h2 className="type-title">A year in {city.place.name}</h2>
          <div className="flex max-w-[30em] flex-col gap-2">
            <h3 className="type-subhead">Best time to go</h3>
            <p className="type-lead">{visit}</p>
          </div>
          <div className="flex max-w-[30em] flex-col gap-2">
            <h3 className="type-subhead">Rain</h3>
            <p className="type-lead">{rain}</p>
          </div>
          <p className="max-w-[34em] type-small text-ink-soft lg:mt-auto">
            {city.years ? `Averages for ${city.years}` : "Long-term averages"} from the{" "}
            <a href="https://worldweather.wmo.int" className="underline underline-offset-4">
              World Weather Information Service
            </a>{" "}
            of the World Meteorological Organization. Rain includes melted snow. A sun means less than{" "}
            {rainfall(DRY, unit)} in the month, and falling rain means {rainfall(WET, unit)} or more.
          </p>
        </div>

        <Guide>
          <table className="w-full border-collapse">
            <caption className="sr-only">Average weather in {city.place.name} by month</caption>
            <thead>
              <tr className="type-small text-ink-soft [&>th]:px-1.5 [&>th]:py-3 [&>th]:font-medium md:[&>th]:px-3">
                <th scope="col" className="text-left">
                  Month
                </th>
                <td />
                <th scope="col" className="text-right">
                  Low
                </th>
                <td className="w-1/3 max-md:hidden" />
                <th scope="col" className="text-right md:text-left">
                  High
                </th>
                <th scope="col" className="text-right">
                  Rain
                </th>
              </tr>
            </thead>
            <tbody>
              {months.map((m, i) => (
                <tr key={MONTHS[i]} className="border-t border-rule bg-ground [&>*]:px-1.5 md:[&>*]:px-3">
                  <th scope="row" className="text-left type-strong">
                    <span className="max-md:hidden">{MONTHS[i]}</span>
                    <span className="md:hidden" aria-label={MONTHS[i]}>
                      {MONTHS[i].slice(0, 3)}
                    </span>
                  </th>
                  <td className="py-1">
                    <Tile shape={SKIES[skyOfMonth(m)].shape} tone={heat(m.high)} className="w-9 md:w-10" />
                  </td>
                  <td className={`${number} text-ink-soft`}>{temp(m.low, unit)}</td>
                  <td className="max-md:hidden" aria-hidden>
                    <div className="h-5 bg-paper">
                      <div
                        className="wipe h-full"
                        style={{
                          marginLeft: `${((m.low - low) / range) * 100}%`,
                          width: `${Math.max(3, ((m.high - m.low) / range) * 100)}%`,
                          background: fill(heat(m.high)),
                        }}
                      />
                    </div>
                  </td>
                  <td className="py-1 text-right type-strong md:text-left">{temp(m.high, unit)}</td>
                  <td className={`${number} whitespace-nowrap`}>{rainfall(m.mm, unit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Guide>
      </div>
    </section>
  )
}

// ── Other cities ────────────────────────────────────────────────────────────

function Nearby({ city }: { city: City }) {
  const unit = useUnit()
  return (
    <section className="wrap flex flex-col items-start gap-8 py-20">
      <h2 className="type-title">Closest cities</h2>
      <ul className="grid w-full grid-cols-1 gap-x-9 md:grid-cols-2 lg:grid-cols-3">
        {closest(city).map(({ city: c, km }) => (
          <li key={c.slug} className="border-t border-rule">
            <Link
              to={`/weather/${c.slug}`}
              className="flex min-h-16 items-center justify-between gap-4 hover:underline"
            >
              <span className="type-subhead">{c.place.name}</span>
              <span className="text-ink-soft">
                {distance(km, unit).toLocaleString("en")} {distanceUnit(unit)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Button line to="/weather">
        See all cities
      </Button>
    </section>
  )
}
