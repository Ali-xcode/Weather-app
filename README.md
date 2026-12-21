# Weatherly

Weatherly is a responsive, Ethiopia-focused weather dashboard. Search for a location, select the matching Ethiopian city or region, and view its current weather and forecast. All location and weather data are retrieved live from Open-Meteo.

## Features

- Loads a live Addis Ababa forecast when the page opens.
- Searches Ethiopian locations and displays matching place, administrative region, and country.
- Lets you choose the correct place when a search has multiple matches.
- Shows current temperature, feels-like temperature, humidity, wind, precipitation, and day/night conditions.
- Displays five upcoming hourly entries and a five-day daily forecast.
- Shows sunrise, sunset, local forecast time, and the location's timezone.
- Uses Celsius for temperature and km/h for wind speed.
- Provides loading, no-results, and request-error feedback.
- Adapts to desktop, tablet, and mobile screen sizes.
- Follows the device's light or dark appearance and uses custom vector weather icons.

## Requirements

- A modern browser with JavaScript, Fetch, `AbortController`, and `Intl.DateTimeFormat` support.
- An internet connection to reach Open-Meteo.

Weatherly has no package dependencies, build step, API key, or backend.

## Run locally

From the project directory, start Python's built-in static server:

```powershell
py -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000). If `py` is unavailable, use `python -m http.server 8000`. Stop the server with `Ctrl+C`.

You can also open `index.html` directly, but a local server is recommended if the browser blocks cross-origin requests from `file://` pages.

## Using the dashboard

1. Wait for the Addis Ababa forecast to load.
2. Enter an Ethiopian city or location in the search field.
3. If multiple matches are returned, choose the intended place from the results.
4. Read the updated conditions, hourly forecast, daily forecast, sunrise, and sunset.

An empty search is rejected. If no Ethiopian match is found, try a nearby city or another spelling. Search results are limited to Ethiopia; the app handles the common Gondar/Gonder and Mekelle/Mek'ele name variants.

## Open-Meteo APIs

Weatherly uses the official Open-Meteo public APIs over HTTPS:

| Purpose | Endpoint | Request details |
| --- | --- | --- |
| City search | `https://geocoding-api.open-meteo.com/v1/search` | GET; English results, up to 10 matches, restricted with `countryCode=ET` |
| Forecast | `https://api.open-meteo.com/v1/forecast` | GET; selected latitude/longitude, current/hourly/daily data, `forecast_days=5`, `timezone=auto`, Celsius, and km/h |

Neither endpoint requires an API key. The browser sends the search term to the geocoding service, then requests forecast data for the selected coordinates. Weather values are not hardcoded. Open-Meteo availability and coverage determine whether a location can be searched and displayed.

## Example locations

The Ethiopia-restricted search includes locations such as:

- Addis Ababa
- Adama
- Bishoftu
- Hawassa
- Bahir Dar
- Gondar
- Mekelle
- Dire Dawa
- Jimma
- Dessie
- Harar
- Shashamane
- Nekemte
- Wolaita Sodo

The API may return a canonical spelling or nearby named result. Review the administrative region and country in the result list before selecting a place.

## Project structure

```text
Weather App/
├── index.html   # Page structure and dashboard regions
├── style.css    # Visual design and responsive layout
├── script.js    # Search, API requests, validation, and rendering
└── README.md    # Project documentation
```

## Development and verification

Edit the three application files directly; no compilation or dependency installation is needed. A manual browser check should confirm that:

- Addis Ababa loads on startup.
- A city search returns Ethiopian matches and selection updates the dashboard.
- Current, hourly, daily, and sun-time values are present.
- Empty searches, unknown locations, and unavailable API requests show a useful message.
- The layout remains usable at desktop, tablet, and mobile widths.

There is no automated test runner configured in this project.

## Privacy and limitations

Search terms and selected coordinates are sent directly to Open-Meteo to provide location and weather data. Weatherly does not include an application backend, API credentials, analytics, or local weather-data storage. Live conditions are unavailable when the device is offline or Open-Meteo cannot be reached.
