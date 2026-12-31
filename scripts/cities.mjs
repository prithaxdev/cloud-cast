// Writes src/data/cities.json: where each city is, and what its weather is
// usually like in each month. Run `node scripts/cities.mjs` after changing the
// list. The averages are the official ones each country's weather service gives
// the World Meteorological Organization, which asks to be named as the source.
// Weather models are no substitute: they put twice the real rain on Kathmandu.

import { readFile, writeFile } from "node:fs/promises"

const FILE = new URL("../src/data/cities.json", import.meta.url)

// Name, country and the city's number in
// https://worldweather.wmo.int/en/json/full_city_list.txt
const CITIES = {
  Europe:
    "London GB 32, Paris FR 194, Madrid ES 195, Barcelona ES 1232, Lisbon PT 2, Porto PT 3, Rome IT 201, Milan IT 603, Berlin DE 59, Munich DE 58, Amsterdam NL 143, Brussels BE 191, Vienna AT 17, Prague CZ 197, Athens GR 177, Istanbul TR 47, Copenhagen DK 190, Stockholm SE 187, Oslo NO 21, Dublin IE 188, Edinburgh GB 33, Zurich CH 312, Warsaw PL 24, Budapest HU 60",
  Asia: "Kathmandu NP 114, Pokhara NP 2104, Delhi IN 224, Mumbai IN 226, Bengaluru IN 523, Kolkata IN 225, Dubai AE 1190, Singapore SG 234, Bangkok TH 233, Kuala Lumpur MY 82, Jakarta ID 310, Hong Kong HK 1, Tokyo JP 183, Osaka JP 184, Seoul KR 231, Hanoi VN 308",
  "North America":
    "New York US 278, Los Angeles US 269, Chicago US 274, San Francisco US 272, Miami US 267, Seattle US 277, Boston US 273, Las Vegas US 781, Toronto CA 264, Vancouver CA 266, Mexico City MX 279",
  "South America": "Buenos Aires AR 294, Rio de Janeiro BR 1080, Lima PE 108",
  Africa: "Cairo EG 248, Cape Town ZA 138, Nairobi KE 251, Marrakesh MA 180",
  Oceania: "Sydney AU 300, Melbourne AU 301, Auckland NZ 538",
}

// What people call the country, where the service is more formal
const SHORT = { "Republic of Türkiye": "Türkiye", "The Netherlands": "Netherlands" }

async function get(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} for ${url}`)
  return res.json()
}

async function find(name, countryCode) {
  const query = new URLSearchParams({ name, countryCode, count: 10, language: "en" })
  const { results = [] } = await get(`https://geocoding-api.open-meteo.com/v1/search?${query}`)
  // Towns only: Vancouver is also an island with more people
  const [best] = results
    .filter((r) => r.feature_code.startsWith("PPL"))
    .sort((a, b) => (b.population ?? 0) - (a.population ?? 0))
  if (!best) throw new Error(`No place called ${name}, ${countryCode}`)
  const { country = name, latitude, longitude } = best
  return { country: SHORT[country] ?? country, latitude, longitude }
}

/** Per month: average high and low in °C, and mm of rain and melted snow */
async function climate(id) {
  const { city } = await get(`https://worldweather.wmo.int/en/json/${id}_en.json`)
  const { climateMonth, datab, datae } = city.climate
  const months = climateMonth.map((m) => [m.maxTemp, m.minTemp, m.rainfall].map((v) => parseFloat(v)))
  if (months.length !== 12 || months.flat().some(Number.isNaN)) throw new Error(`${city.cityName} has gaps`)
  const station = { latitude: Number(city.cityLatitude), longitude: Number(city.cityLongitude) }
  return { station, years: datab && datae ? `${datab}–${datae}` : null, months }
}

const known = JSON.parse(await readFile(FILE, "utf8").catch(() => "[]"))
const cities = []
for (const [region, list] of Object.entries(CITIES))
  for (const entry of list.split(", ")) {
    const [, name, countryCode, id] = entry.match(/^(.+) ([A-Z]{2}) (\d+)$/)
    const slug = name.toLowerCase().replaceAll(" ", "-")
    const { country, latitude, longitude } = known.find((c) => c.slug === slug) ?? (await find(name, countryCode))
    const { station, years, months } = await climate(id)
    if (Math.hypot(station.latitude - latitude, station.longitude - longitude) > 0.6)
      throw new Error(`${name} is far from its weather station: is ${id} the right number?`)
    cities.push({ slug, name, country, region, latitude, longitude, years, months })
  }
await writeFile(FILE, `[\n${cities.map((c) => `  ${JSON.stringify(c)}`).join(",\n")}\n]\n`)
console.log(`${cities.length} cities`)
