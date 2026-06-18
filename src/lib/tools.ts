import { tool } from "ai";
import { z } from "zod";

/**
 * Tool definitions for the agent. Every tool calls a *real*, free, keyless
 * public API (or runs locally), so the demo genuinely works at $0 cost.
 */

// --- Safe arithmetic evaluator (no eval of arbitrary JS) ---
function safeCalculate(expression: string): number {
  const cleaned = expression.replace(/\s+/g, "");
  // Only digits, decimal points, parentheses and + - * / % ** are allowed.
  if (!/^[0-9+\-*/%.()]+$/.test(cleaned)) {
    throw new Error("Expression contains unsupported characters.");
  }
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  const result = Function(`"use strict"; return (${cleaned});`)();
  if (typeof result !== "number" || !Number.isFinite(result)) {
    throw new Error("Expression did not evaluate to a finite number.");
  }
  return result;
}

const WEATHER_CODES: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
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
  96: "Thunderstorm with hail",
  99: "Thunderstorm with heavy hail",
};

export const tools = {
  calculate: tool({
    description:
      "Evaluate a mathematical expression. Supports + - * / % ** and parentheses. Use this for any arithmetic.",
    inputSchema: z.object({
      expression: z
        .string()
        .describe("The math expression, e.g. '(1234 * 9) / 3 + 7'"),
    }),
    async execute({ expression }) {
      const result = safeCalculate(expression);
      return { expression, result };
    },
  }),

  searchWikipedia: tool({
    description:
      "Search Wikipedia for a topic and return a concise summary. Use this to look up facts, people, places, events, or definitions.",
    inputSchema: z.object({
      query: z.string().describe("What to look up on Wikipedia"),
    }),
    async execute({ query }) {
      // 1) Find the best matching article title.
      const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        query,
      )}&format=json&origin=*&srlimit=1`;
      const searchRes = await fetch(searchUrl);
      if (!searchRes.ok) throw new Error("Wikipedia search failed.");
      const searchData = await searchRes.json();
      const top = searchData?.query?.search?.[0];
      if (!top) return { query, found: false as const };

      // 2) Fetch the article summary.
      const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        top.title,
      )}`;
      const sumRes = await fetch(summaryUrl);
      const sum = sumRes.ok ? await sumRes.json() : null;

      return {
        query,
        found: true as const,
        title: top.title as string,
        summary:
          (sum?.extract as string) ??
          (top.snippet as string).replace(/<[^>]+>/g, ""),
        url:
          sum?.content_urls?.desktop?.page ??
          `https://en.wikipedia.org/wiki/${encodeURIComponent(top.title)}`,
      };
    },
  }),

  getWeather: tool({
    description:
      "Get the current weather for a place by name (city, town). Returns temperature, conditions and wind.",
    inputSchema: z.object({
      location: z.string().describe("City or place name, e.g. 'Chennai'"),
    }),
    async execute({ location }) {
      // 1) Geocode the place name.
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        location,
      )}&count=1&language=en&format=json`;
      const geoRes = await fetch(geoUrl);
      const geo = await geoRes.json();
      const place = geo?.results?.[0];
      if (!place) return { location, found: false as const };

      // 2) Fetch current weather.
      const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`;
      const wxRes = await fetch(wxUrl);
      const wx = await wxRes.json();
      const c = wx?.current;
      if (!c) throw new Error("Weather lookup failed.");

      return {
        location: `${place.name}, ${place.country ?? ""}`.trim(),
        found: true as const,
        temperatureC: c.temperature_2m as number,
        humidityPercent: c.relative_humidity_2m as number,
        windKph: c.wind_speed_10m as number,
        condition: WEATHER_CODES[c.weather_code as number] ?? "Unknown",
      };
    },
  }),

  getCurrentTime: tool({
    description:
      "Get the current date and time, optionally for a specific IANA timezone (e.g. 'Asia/Kolkata', 'America/New_York').",
    inputSchema: z.object({
      timezone: z
        .string()
        .optional()
        .describe("IANA timezone name; omit for UTC"),
    }),
    async execute({ timezone }) {
      const now = new Date();
      try {
        const formatted = new Intl.DateTimeFormat("en-US", {
          dateStyle: "full",
          timeStyle: "long",
          timeZone: timezone || "UTC",
        }).format(now);
        return { timezone: timezone || "UTC", datetime: formatted };
      } catch {
        throw new Error(`Invalid timezone: ${timezone}`);
      }
    },
  }),
};

/** Friendly labels + emoji for rendering tool steps in the UI. */
export const TOOL_META: Record<string, { label: string; emoji: string }> = {
  calculate: { label: "Calculator", emoji: "🧮" },
  searchWikipedia: { label: "Wikipedia search", emoji: "📚" },
  getWeather: { label: "Live weather", emoji: "🌤️" },
  getCurrentTime: { label: "Current time", emoji: "🕐" },
};
