import { Tile } from "@/components/tile"
import { Button, Link, Words } from "@/components/ui"
import { CITIES, MONTHS, skyOfMonth } from "@/lib/climate"
import { useUnit } from "@/lib/settings"
import { heat, SKIES } from "@/lib/sky"
import { temp } from "@/lib/units"

const REGIONS = [...new Set(CITIES.map((c) => c.region))].map((name) => ({
  name,
  cities: CITIES.filter((c) => c.region === name).sort((a, b) => a.place.name.localeCompare(b.place.name)),
}))

export default function CitiesPage() {
  const unit = useUnit()
  const month = new Date().getMonth()

  return (
    <div className="wrap pt-12 pb-20 max-md:pt-6">
      <h1 className="type-display">
        <Words>Weather by city</Words>
      </h1>
      <div className="mt-6 mb-16 flex flex-wrap items-end justify-between gap-8">
        <p className="max-w-[32em] type-lead">
          Pick a city for its weather now, the week ahead and what each month is like. The tiles show a usual{" "}
          {MONTHS[month]}, with the average high.
        </p>
        <Button line to="/">
          Search anywhere else
        </Button>
      </div>
      {REGIONS.map((r) => (
        <section key={r.name} className="mb-16 last:mb-0">
          <h2 className="mb-6 type-heading">{r.name}</h2>
          <ul className="grid grid-cols-1 gap-x-9 border-b border-rule md:grid-cols-2 lg:grid-cols-3">
            {r.cities.map((c) => {
              const m = c.months[month]
              return (
                <li key={c.slug} className="border-t border-rule">
                  <Link
                    to={`/weather/${c.slug}`}
                    className="group grid min-h-[71px] grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-4"
                  >
                    <Tile shape={SKIES[skyOfMonth(m)].shape} tone={heat(m.high)} className="w-full" />
                    <span>
                      <span className="block type-strong group-hover:underline">{c.place.name}</span>
                      {c.place.country !== c.place.name && (
                        <span className="block type-small text-ink-soft">{c.place.country}</span>
                      )}
                    </span>
                    <span className="type-strong">{temp(m.high, unit)}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
