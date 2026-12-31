// What search engines and browser tabs say about each page. The router uses it
// as pages change; vite.config.ts uses it to write an HTML file for each one.

/** Also written out in public/robots.txt and vercel.json */
export const SITE = "https://sunspell-app.vercel.app"

export const META = {
  "/": {
    title: "7-day weather forecast at a glance | Sunspell",
    description:
      "See the week’s weather forecast as picture tiles: the picture shows the sky, the colour shows how warm it will be. Search any city. Free, with no sign-up.",
  },
  "/forecast": {
    title: "Hourly and 7-day weather forecast | Sunspell",
    description:
      "Check the weather now, hour by hour for the next two days, and for the week ahead. Rain, wind, humidity, UV and sunset times for any city, free of ads.",
  },
  "/best-times": {
    title: "Best time to run, cycle or eat outside today | Sunspell",
    description:
      "Find the best two hours of the day to go running, cycling, eat outdoors or take photos, scored from the hourly forecast for rain, wind, heat and UV.",
  },
  "/map": {
    title: "Weather map of temperatures near you | Sunspell",
    description:
      "Compare the temperature, wind and sky in eight directions around any city, on a street map, by satellite or by terrain. Pick a spot to get its forecast.",
  },
  "/weather": {
    title: "Weather by city: forecasts and best months | Sunspell",
    description:
      "Pick a city to see its weather now, the next seven days and what each month is usually like, from average highs and lows to rain and the best time to go.",
  },
} as const
