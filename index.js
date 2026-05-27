#!/usr/bin/env node

// A beginner-friendly CLI that fetches live weather for a city
// and a random quote. Both APIs are free and need no API key.
//
// Usage:
//   node index.js            -> weather for a default city + a quote
//   node index.js Tokyo      -> weather for Tokyo + a quote
//   node index.js "New York" -> city names with spaces go in quotes

// A small lookup so we can turn Open-Meteo's numeric weather code
// into something human-readable.
const WEATHER_CODES = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Foggy",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  71: "Slight snow",
  73: "Moderate snow",
  75: "Heavy snow",
  80: "Rain showers",
  81: "Moderate rain showers",
  82: "Violent rain showers",
  95: "Thunderstorm",
};

// Step 1: turn a city name into coordinates using Open-Meteo's geocoding API.
async function findCity(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Geocoding request failed (status ${response.status})`);
  }

  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    throw new Error(`Could not find a city named "${city}"`);
  }

  const place = data.results[0];
  return {
    name: place.name,
    country: place.country,
    latitude: place.latitude,
    longitude: place.longitude,
  };
}

// Step 2: fetch the current weather for those coordinates.
async function getWeather(city) {
  const place = await findCity(city);

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Weather request failed (status ${response.status})`);
  }

  const data = await response.json();
  const current = data.current;

  return {
    city: `${place.name}, ${place.country}`,
    description: WEATHER_CODES[current.weather_code] ?? "Unknown",
    tempC: current.temperature_2m,
    feelsLikeC: current.apparent_temperature,
    humidity: current.relative_humidity_2m,
  };
}

async function getQuote() {
  const response = await fetch("https://zenquotes.io/api/random");

  if (!response.ok) {
    throw new Error(`Quote request failed (status ${response.status})`);
  }

  const data = await response.json();
  return { text: data[0].q, author: data[0].a };
}

async function main() {
  // Everything after "node index.js" is treated as the city name.
  const city = process.argv.slice(2).join(" ") || "London";

  console.log(`\nFetching weather for "${city}"...\n`);

  try {
    const weather = await getWeather(city);
    console.log(`Weather in ${weather.city}`);
    console.log(`  Condition:  ${weather.description}`);
    console.log(`  Temp:       ${weather.tempC}°C (feels like ${weather.feelsLikeC}°C)`);
    console.log(`  Humidity:   ${weather.humidity}%`);
  } catch (error) {
    console.error(`Could not get weather: ${error.message}`);
  }

  try {
    const quote = await getQuote();
    console.log(`\nQuote of the moment:`);
    console.log(`  "${quote.text}"`);
    console.log(`  — ${quote.author}\n`);
  } catch (error) {
    console.error(`Could not get quote: ${error.message}\n`);
  }
}

main();
