"use strict";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const CITY_COUNTRY_CODE = "ET";
const HOURLY_ITEMS_TO_SHOW = 5;
const GEOCODING_ALIASES = new Map([
  ["gondar", "Gonder"],
  ["mekelle", "Mek'ele"]
]);
const WEATHER_DESCRIPTIONS = new Map([
  [0, "Clear sky"],
  [1, "Mainly clear"],
  [2, "Partly cloudy"],
  [3, "Overcast"],
  [45, "Fog"],
  [48, "Rime fog"],
  [51, "Light drizzle"],
  [53, "Drizzle"],
  [55, "Dense drizzle"],
  [56, "Freezing drizzle"],
  [57, "Dense freezing drizzle"],
  [61, "Light rain"],
  [63, "Rain"],
  [65, "Heavy rain"],
  [66, "Freezing rain"],
  [67, "Heavy freezing rain"],
  [71, "Light snow"],
  [73, "Snow"],
  [75, "Heavy snow"],
  [77, "Snow grains"],
  [80, "Rain showers"],
  [81, "Rain showers"],
  [82, "Heavy rain showers"],
  [85, "Snow showers"],
  [86, "Heavy snow showers"],
  [95, "Thunderstorm"],
  [96, "Thunderstorm with hail"],
  [99, "Thunderstorm with heavy hail"]
]);
const WEATHER_ICON_MARKUP = {
  sun: '<circle class="sun-disc" cx="12" cy="12" r="4.25"/><path class="sun-rays" d="M12 2.5v2.2m0 14.6v2.2M2.5 12h2.2m14.6 0h2.2M5.28 5.28l1.56 1.56m10.32 10.32 1.56 1.56m0-13.44-1.56 1.56M6.84 17.16l-1.56 1.56"/>',
  partly: '<circle class="sun-disc" cx="9" cy="8" r="3.5"/><path class="sun-rays" d="M9 2v1.5m-6 4.5h1.5m8.8-4.2-1.1 1.1m-6.4 6.4-1.1 1.1"/><path class="cloud-shape" d="M7.2 19h9.2a4.1 4.1 0 0 0 .1-8.2 5.7 5.7 0 0 0-10.9 1.5A3.4 3.4 0 0 0 7.2 19Z"/>',
  cloud: '<path class="cloud-shape" d="M6.3 18.5h11.1a4.3 4.3 0 0 0 .1-8.6 5.8 5.8 0 0 0-11.2 1.7 3.5 3.5 0 0 0 0 6.9Z"/>',
  fog: '<path class="cloud-shape" d="M7 15.5h10a3.7 3.7 0 0 0 .1-7.4 5.1 5.1 0 0 0-9.8 1.5A3 3 0 0 0 7 15.5Z"/><path class="weather-lines" d="M4 18h16M7 21h10"/>',
  rain: '<path class="cloud-shape" d="M6.8 14.8h10.5a3.9 3.9 0 0 0 .1-7.8 5.4 5.4 0 0 0-10.3 1.6 3.1 3.1 0 0 0-.3 6.2Z"/><path class="rain-drops" d="m8 17-1 2.3m6-2.3-1 2.3m6-2.3-1 2.3"/>',
  snow: '<path class="cloud-shape" d="M6.8 14.5h10.5a3.9 3.9 0 0 0 .1-7.8 5.4 5.4 0 0 0-10.3 1.6 3.1 3.1 0 0 0-.3 6.2Z"/><path class="snow-dots" d="M8 18h.01M12 20h.01M16 18h.01"/>',
  storm: '<path class="cloud-shape" d="M6.8 14.3h10.5a3.9 3.9 0 0 0 .1-7.8A5.4 5.4 0 0 0 7.1 8a3.1 3.1 0 0 0-.3 6.3Z"/><path class="lightning" d="m13 14-3 5h3l-1 3 4-5h-3l1-3Z"/>',
  moon: '<path class="moon-shape" d="M18.5 15.8A8 8 0 0 1 8.2 5.5a8.1 8.1 0 1 0 10.3 10.3Z"/>'
};

const searchArea = document.querySelector("#search-area");
const searchForm = document.querySelector("#search-form");
const cityInput = document.querySelector("#city-search");
const searchMessage = document.querySelector("#search-message");
const searchResults = document.querySelector("#search-results");
const weatherGrid = document.querySelector("#weather-grid");

let activeController = null;
let activeRequestKey = "";
let requestVersion = 0;

function handleLoadingState(isLoading, message) {
  searchArea.setAttribute("aria-busy", String(isLoading));
  weatherGrid.setAttribute("aria-busy", String(isLoading));
  searchMessage.classList.toggle("is-loading", isLoading);

  if (message) {
    searchMessage.textContent = message;
  }
}

function handleError(error) {
  if (error && error.name === "AbortError") {
    return;
  }

  if (error instanceof Error) {
    console.error(error);
  }

  const message = typeof error === "string"
    ? error
    : error instanceof TypeError
      ? "Could not connect to Open-Meteo. Check your connection and try again."
      : error && error.message
        ? error.message
        : "Something went wrong while loading the weather. Please try again.";

  searchMessage.textContent = message;
  searchMessage.classList.remove("is-loading");
}

function beginRequest(key) {
  if (activeRequestKey === key) {
    return null;
  }

  activeController?.abort();
  activeController = new AbortController();
  activeRequestKey = key;
  requestVersion += 1;

  return {
    controller: activeController,
    version: requestVersion
  };
}

function cancelActiveRequest() {
  if (activeController) {
    activeController.abort();
    activeController = null;
    activeRequestKey = "";
    requestVersion += 1;
  }

  handleLoadingState(false);
}

function finishRequest(request) {
  if (request.version !== requestVersion) {
    return;
  }

  activeController = null;
  activeRequestKey = "";
  handleLoadingState(false);
}

function isCurrentRequest(request) {
  return request.version === requestVersion && !request.controller.signal.aborted;
}

async function fetchJson(url, signal) {
  const response = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal
  });

  if (!response.ok) {
    throw new Error(`Open-Meteo could not complete the request (HTTP ${response.status}). Please try again.`);
  }

  let data;
  try {
    data = await response.json();
  } catch (error) {
    if (error && error.name === "AbortError") {
      throw error;
    }
    throw new Error("Open-Meteo returned an unreadable response. Please try again.");
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Open-Meteo returned an invalid response. Please try again.");
  }

  return data;
}

function validLocation(location) {
  return location
    && location.country_code === CITY_COUNTRY_CODE
    && isFiniteNumber(location.latitude)
    && isFiniteNumber(location.longitude)
    && typeof location.name === "string";
}

async function searchCity(city, { autoSelectExact = false } = {}) {
  const query = String(city || "").trim();
  if (!query) {
    cancelActiveRequest();
    searchResults.replaceChildren();
    searchResults.hidden = true;
    handleError("Please enter an Ethiopian city or location.");
    cityInput.focus();
    return;
  }

  const request = beginRequest(`city:${query.toLocaleLowerCase()}`);
  if (!request) {
    return;
  }

  searchResults.replaceChildren();
  searchResults.hidden = true;
  handleLoadingState(true, `Searching Ethiopia for “${query}”…`);

  try {
    const data = await fetchJson(createGeocodingUrl(query), request.controller.signal);
    if (!isCurrentRequest(request)) {
      return;
    }

    if (data.results != null && !Array.isArray(data.results)) {
      throw new Error("The city search returned incomplete data. Please try again.");
    }

    let results = (data.results || []).filter(validLocation);
    const alias = GEOCODING_ALIASES.get(query.toLocaleLowerCase());
    if (alias) {
      results = results.map((location) => location.name.toLocaleLowerCase() === alias.toLocaleLowerCase()
        ? { ...location, displayName: query }
        : location);
    }

    if (results.length === 0 && alias) {
      const aliasData = await fetchJson(createGeocodingUrl(alias), request.controller.signal);
      if (!isCurrentRequest(request)) {
        return;
      }
      if (aliasData.results != null && !Array.isArray(aliasData.results)) {
        throw new Error("The city search returned incomplete data. Please try again.");
      }
      results = (aliasData.results || [])
        .filter(validLocation)
        .map((location) => ({ ...location, displayName: query }));
    }

    results.sort((first, second) => {
      const firstExact = first.name.toLocaleLowerCase() === query.toLocaleLowerCase();
      const secondExact = second.name.toLocaleLowerCase() === query.toLocaleLowerCase();
      return Number(secondExact) - Number(firstExact)
        || (Number(second.population) || 0) - (Number(first.population) || 0);
    });

    if (results.length === 0) {
      handleError(`No Ethiopian locations matched “${query}”. Try a nearby city or a different spelling.`);
      return;
    }

    const exactMatches = results.filter(
      (location) => location.name.toLocaleLowerCase() === query.toLocaleLowerCase()
    );
    if (autoSelectExact && exactMatches.length === 1) {
      await getWeather(exactMatches[0]);
      return;
    }

    if (results.length === 1) {
      await getWeather(results[0]);
      return;
    }

    displaySearchResults(results);
    handleLoadingState(false, `Found ${results.length} places in Ethiopia. Select the location you want.`);
  } catch (error) {
    if (isCurrentRequest(request)) {
      handleError(error);
    }
  } finally {
    finishRequest(request);
  }
}

function createGeocodingUrl(city) {
  const url = new URL(GEOCODING_URL);
  url.search = new URLSearchParams({
    name: city,
    count: "10",
    language: "en",
    countryCode: CITY_COUNTRY_CODE,
    format: "json"
  });
  return url;
}

function displaySearchResults(locations) {
  searchResults.replaceChildren();

  locations.forEach((location) => {
    const button = document.createElement("button");
    button.className = "search-result";
    button.type = "button";

    const name = document.createElement("span");
    name.className = "search-result-name";
    name.textContent = location.displayName || location.name;

    const region = document.createElement("span");
    region.className = "search-result-region";
    region.textContent = [location.admin1, location.admin2, location.country]
      .filter(Boolean)
      .filter((value, index, values) => values.indexOf(value) === index)
      .join(", ") || "Ethiopia";

    button.append(name, region);
    button.addEventListener("click", () => getWeather(location));
    searchResults.append(button);
  });

  searchResults.hidden = false;
}

function validForecast(data) {
  const currentFields = [
    "temperature_2m",
    "relative_humidity_2m",
    "apparent_temperature",
    "is_day",
    "precipitation",
    "weather_code",
    "wind_speed_10m"
  ];
  const hourlyFields = ["time", "temperature_2m", "precipitation_probability", "weather_code", "is_day"];
  const dailyFields = ["time", "weather_code", "temperature_2m_max", "temperature_2m_min", "sunrise", "sunset"];

  const hourlyHasTime = data.hourly && Array.isArray(data.hourly.time);
  const hourlyIsAligned = hourlyHasTime
    && hourlyFields.every((field) => Array.isArray(data.hourly[field])
      && data.hourly[field].length >= data.hourly.time.length);
  const dailyIsComplete = data.daily
    && dailyFields.every((field) => Array.isArray(data.daily[field]) && data.daily[field].length >= 5);

  return data.current
    && currentFields.every((field) => isFiniteNumber(data.current[field]))
    && typeof data.current.time === "string"
    && hourlyIsAligned
    && data.hourly.time.every((time) => typeof time === "string")
    && data.hourly.time.length >= HOURLY_ITEMS_TO_SHOW
    && data.hourly.temperature_2m.every(isFiniteNumber)
    && data.hourly.weather_code.every(isFiniteNumber)
    && dailyIsComplete
    && data.daily.time.slice(0, 5).every((date) => typeof date === "string")
    && ["weather_code", "temperature_2m_max", "temperature_2m_min"].every(
      (field) => data.daily[field].slice(0, 5).every(isFiniteNumber)
    )
    && data.daily.sunrise.slice(0, 5).every((time) => typeof time === "string")
    && data.daily.sunset.slice(0, 5).every((time) => typeof time === "string");
}

async function getWeather(location) {
  if (!validLocation(location)) {
    handleError("The selected location is missing valid coordinates. Search again and choose another result.");
    return;
  }

  const latitude = Number(location.latitude);
  const longitude = Number(location.longitude);
  const request = beginRequest(`weather:${latitude},${longitude}`);
  if (!request) {
    return;
  }

  searchResults.hidden = true;
  const cityName = location.displayName || location.name;
  handleLoadingState(true, `Loading live weather for ${cityName}…`);

  const url = new URL(FORECAST_URL);
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",
    hourly: "temperature_2m,precipitation_probability,weather_code,is_day",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset",
    forecast_days: "5",
    timezone: "auto",
    temperature_unit: "celsius",
    wind_speed_unit: "kmh"
  });

  try {
    const data = await fetchJson(url, request.controller.signal);
    if (!isCurrentRequest(request)) {
      return;
    }
    if (!validForecast(data)) {
      throw new Error("The weather service returned incomplete forecast data. Please try again.");
    }

    displayCurrentWeather({ ...location, name: cityName }, data);
    displayHourlyForecast(data);
    displayFiveDayForecast(data);
    searchMessage.textContent = `Live weather for ${cityName}, ${location.country || "Ethiopia"}.`;
  } catch (error) {
    if (isCurrentRequest(request)) {
      handleError(error);
    }
  } finally {
    finishRequest(request);
  }
}

function displayCurrentWeather(location, data) {
  const current = data.current;
  const code = Number(current.weather_code);
  const isDay = Number(current.is_day) === 1;
  const description = getWeatherDescription(code);
  const icon = getWeatherIcon(code, isDay);

  document.querySelector("#city-name").textContent = location.name;
  document.querySelector("#country-name").textContent = location.country || "Ethiopia";
  document.querySelector("#location-region").textContent = location.admin1 || location.admin2 || "";
  document.querySelector("#today-date").textContent = formatApiDate(current.time);
  document.querySelector("#current-temperature").textContent = Math.round(current.temperature_2m);
  document.querySelector("#current-condition").textContent = description;
  document.querySelector("#day-status").textContent = isDay ? "Daytime" : "Nighttime";
  document.querySelector("#feels-like").textContent = `${Math.round(current.apparent_temperature)}°C`;
  document.querySelector("#humidity").textContent = `${Math.round(current.relative_humidity_2m)}%`;
  document.querySelector("#wind-speed").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  document.querySelector("#precipitation").textContent = `${formatNumber(current.precipitation, 1)} mm`;
  const currentIcon = document.querySelector("#current-weather-icon");
  currentIcon.replaceChildren(createWeatherIcon(code, isDay));
  currentIcon.setAttribute("aria-label", description);
  document.querySelector("#local-time").textContent = `${formatApiTime(current.time)} · LOCAL TIME`;
  document.querySelector("#timezone-label").textContent = String(data.timezone || "Local time").replace(/_/g, " ");
  document.querySelector("#sunrise").textContent = formatApiTime(data.daily.sunrise[0]);
  document.querySelector("#sunset").textContent = formatApiTime(data.daily.sunset[0]);
  document.querySelector("#weather-tip").textContent =
    `${description} in ${location.name}, with ${Math.round(current.wind_speed_10m)} km/h winds and ${formatNumber(current.precipitation, 1)} mm precipitation.`;
}

function displayHourlyForecast(data) {
  const hourly = data.hourly;
  const currentHour = data.current.time.slice(0, 13);
  let startIndex = hourly.time.findIndex((time) => time.slice(0, 13) >= currentHour);
  if (startIndex < 0) {
    startIndex = Math.max(0, hourly.time.length - HOURLY_ITEMS_TO_SHOW);
  }

  const fragment = document.createDocumentFragment();
  const endIndex = Math.min(startIndex + HOURLY_ITEMS_TO_SHOW, hourly.time.length);

  for (let index = startIndex; index < endIndex; index += 1) {
    const code = Number(hourly.weather_code[index]);
    const condition = getWeatherDescription(code);
    const hour = document.createElement("div");
    hour.className = "hour";

    const time = document.createElement("span");
    time.className = "hour-time";
    time.textContent = index === startIndex ? "Now" : formatApiTime(hourly.time[index]);

    const icon = document.createElement("span");
    icon.className = "hour-icon";
    icon.setAttribute("role", "img");
    icon.setAttribute("aria-label", condition);
    icon.append(createWeatherIcon(code, hourly.is_day[index]));

    const temperature = document.createElement("strong");
    temperature.textContent = `${Math.round(hourly.temperature_2m[index])}°C`;

    const rain = document.createElement("span");
    rain.className = "hour-rain";
    rain.textContent = `${formatNumber(hourly.precipitation_probability[index], 0)}% rain`;

    hour.append(time, icon, temperature, rain);
    fragment.append(hour);
  }

  document.querySelector("#hourly-list").replaceChildren(fragment);
}

function displayFiveDayForecast(data) {
  const daily = data.daily;
  const fragment = document.createDocumentFragment();

  for (let index = 0; index < 5; index += 1) {
    const date = daily.time[index];
    const code = Number(daily.weather_code[index]);
    const condition = getWeatherDescription(code);
    const row = document.createElement("div");
    row.className = "forecast-row";

    const day = document.createElement("span");
    day.className = "forecast-day";
    day.textContent = formatDayAndDate(date);

    const icon = document.createElement("span");
    icon.className = "forecast-icon";
    icon.setAttribute("role", "img");
    icon.setAttribute("aria-label", condition);
    icon.append(createWeatherIcon(code, 1));

    const forecastCondition = document.createElement("span");
    forecastCondition.className = "forecast-condition";
    forecastCondition.textContent = condition;

    const range = document.createElement("span");
    range.className = "forecast-range";
    const high = document.createElement("strong");
    high.textContent = `${Math.round(daily.temperature_2m_max[index])}°C`;
    const low = document.createElement("span");
    low.textContent = `${Math.round(daily.temperature_2m_min[index])}°C`;
    range.append(high, low);

    row.append(day, icon, forecastCondition, range);
    fragment.append(row);
  }

  document.querySelector("#forecast-list").replaceChildren(fragment);
}

function getWeatherDescription(code) {
  return WEATHER_DESCRIPTIONS.get(Number(code)) || "Conditions unavailable";
}

function getWeatherIcon(code, isDay = 1) {
  const numericCode = Number(code);
  if (Number(isDay) === 0) {
    if (numericCode === 0 || numericCode === 1) {
      return "moon";
    }
    if (numericCode === 2) {
      return "cloud";
    }
  }

  if (numericCode === 0) {
    return "sun";
  }
  if (numericCode === 1 || numericCode === 2) {
    return "partly";
  }
  if (numericCode === 3) {
    return "cloud";
  }
  if (numericCode === 45 || numericCode === 48) {
    return "fog";
  }
  if (numericCode >= 71 && numericCode <= 77 || numericCode === 85 || numericCode === 86) {
    return "snow";
  }
  if (numericCode >= 95) {
    return "storm";
  }
  if (numericCode >= 51 && numericCode <= 67 || numericCode >= 80 && numericCode <= 82) {
    return "rain";
  }
  return "cloud";
}

function createWeatherIcon(code, isDay) {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  icon.setAttribute("focusable", "false");
  icon.innerHTML = WEATHER_ICON_MARKUP[getWeatherIcon(code, isDay)];
  return icon;
}

function formatNumber(value, decimals = 0) {
  if (value == null || value === "") {
    return "—";
  }

  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(decimals) : "—";
}

function isFiniteNumber(value) {
  return value != null && value !== "" && Number.isFinite(Number(value));
}

function formatApiTime(dateTime) {
  if (typeof dateTime !== "string") {
    return "--:--";
  }

  const match = dateTime.match(/T(\d{2}):(\d{2})/);
  if (!match) {
    return "--:--";
  }

  const hour = Number(match[1]);
  const minute = match[2];
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minute} ${period}`;
}

function formatApiDate(dateTime) {
  const date = typeof dateTime === "string" ? dateTime.slice(0, 10) : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return "Local forecast";
  }

  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${date}T12:00:00Z`));
}

function formatDayAndDate(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return "Forecast";
  }

  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${date}T12:00:00Z`));
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  searchCity(cityInput.value);
});

cityInput.addEventListener("input", () => {
  if (activeRequestKey.startsWith("city:")) {
    cancelActiveRequest();
  }
  searchResults.hidden = true;

  if (!activeController) {
    searchMessage.textContent = "";
    searchMessage.classList.remove("is-loading");
  }
});

searchCity("Addis Ababa", { autoSelectExact: true });
