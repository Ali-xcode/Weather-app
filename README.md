# Weatherly

Weatherly is a responsive, Ethiopia-focused weather dashboard built with plain HTML, CSS, and JavaScript. It loads current conditions and forecasts for Ethiopian cities from Open-Meteo.

## Features

- Search Ethiopian cities and choose between matching locations.
- Show current conditions, feels-like temperature, humidity, wind, precipitation, and day/night status.
- Show upcoming hourly conditions and a five-day forecast.
- Display local sunrise, sunset, time, and timezone for the selected location.
- Start with a live forecast for Addis Ababa.

## Technology

- HTML5, CSS3, and vanilla JavaScript
- Fetch API with async/await
- [Open-Meteo Geocoding API](https://geocoding-api.open-meteo.com/v1/search)
- [Open-Meteo Forecast API](https://api.open-meteo.com/v1/forecast)

Open-Meteo provides all weather and location data. These endpoints do not require an API key. An internet connection is required.

## Project structure

```text
Weather App/
├── index.html
├── style.css
├── script.js
└── README.md
```

## Run locally

Open `index.html` in a modern browser. If the browser restricts API requests from local files, serve this folder with a static development server such as the VS Code Live Server extension. No build step or package installation is required.

The browser must support Fetch, async/await, `AbortController`, and `Intl.DateTimeFormat`.

## Ethiopian locations

Search supports locations including Addis Ababa, Adama, Bishoftu, Hawassa, Bahir Dar, Gondar, Mekelle, Dire Dawa, Jimma, Dessie, Harar, Shashamane, Nekemte, and Wolaita Sodo. Open-Meteo may return an alternate spelling or nearby matching result; select the intended result when multiple locations are shown.

Weather values use Celsius, wind speed uses km/h, and local times use the timezone returned for each location.
