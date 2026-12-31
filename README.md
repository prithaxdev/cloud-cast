# Sunspell

Read the week’s weather at a glance. Sunspell turns the forecast into tiles: the picture shows the sky, the colour shows
how warm it will be. Free, with no sign-up and no API keys.

## Pages

| Page | What it shows |
| --- | --- |
| `/` | The week as a mosaic, four times a day, and how to read it |
| `/forecast` | Now, the next 24 hours, a 48-hour chart of seven measures, seven days, and daylight |
| `/best-times` | The best two hours of the next 18 for running, cycling, outdoor dining and photography |
| `/weather` | Every city with its own page, by region |
| `/weather/oslo` | One city: now, seven days, the best months to go, and usual temperatures and rain by month |
| `/map` | Temperatures in eight directions around you, on a map, by satellite or by terrain |

`⌘K` or `Ctrl K` opens the search. `D` switches between the light and dark themes.

## Run it

```bash
pnpm install
pnpm dev         # http://localhost:5173
pnpm typecheck
pnpm lint
pnpm build
```

## How it’s built

React 19, TypeScript, Vite and Tailwind CSS 4, with Base UI for the search, Leaflet for the map and Lenis for the smooth
scroll. Everything else is in `src/`:

```
src/
├── pages/        # One file per page, each loaded when it's needed
├── components/   # Tiles, mosaic, chart, search, and the shell around every page
├── lib/
│   ├── api.ts          # Open-Meteo and Nominatim requests
│   ├── sky.ts          # Weather code → picture, temperature → colour
│   ├── shapes.ts       # The tile drawings
│   ├── activities.ts   # Scores for the best times and the day
│   ├── outlook.ts      # The one-line summary and the warnings
│   ├── climate.ts      # The cities, their usual months, and the sentences about them
│   ├── pages.ts        # Title and description of each page
│   ├── router.ts       # Pages, back and forward, page transitions
│   ├── scroll.ts       # Smooth scroll
│   └── settings.ts     # Unit and theme, kept between visits
├── data/         # cities.json, written by scripts/cities.mjs
├── prerender.ts  # Writes out the city pages during the build
└── index.css     # Colours, type, components and motion
```

- **Units:** data is fetched and kept in °C and km/h, and converted only when shown. Switching never needs a new request.
- **Times:** Open-Meteo sends times local to the place. `time.ts` reads them as text, so the visitor’s own timezone never
  gets in the way.
- **Motion:** the mosaic is the loader. Its tiles turn until the forecast lands, then flip to the pictures. Below the fold,
  CSS scroll timelines play each reveal, and browsers without them show everything in place. All of it stops when the
  visitor asks for less motion.

The logo and its rules are in [`design/logo`](design/logo/README.md).

## Data

Weather and place search come from [Open-Meteo](https://open-meteo.com/), place names from
[Nominatim](https://nominatim.org/), and map tiles from Esri.

The monthly averages on the city pages are official ones from the World Meteorological Organization’s
[World Weather Information Service](https://worldweather.wmo.int), which asks to be named as the source. To add a city,
put its name, country and WMO number in `scripts/cities.mjs`, then run `node scripts/cities.mjs`.

## Deploying

The build writes an HTML file for each page, with its own title, description and canonical link from `src/lib/pages.ts`.
City pages are written out in full, so search engines can read them without the forecast. The sitemap is made then too.
`vercel.json` drops the `.html` from their addresses, and sets the cache and security headers.
