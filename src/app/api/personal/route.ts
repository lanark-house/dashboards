import { NextResponse } from "next/server";
import { getHomeData } from "@/lib/home-assistant";

/**
 * Serves the personal data that has a real source: the weather,
 * derived live from Home Assistant. Shared notes and now-playing
 * have no source wired — no notes store and no media-player feed
 * exist — so they are not served here; the notes-music widget
 * rests on its degraded placeholder until a source exists.
 */
export async function GET() {
  const home = await getHomeData();
  const weather = home
    ? {
        temp: home.weather.temperature,
        condition: home.weather.conditionLabel,
        summary: [
          home.weather.windSpeed !== null &&
            `Wind ${home.weather.windSpeed} km/h`,
          home.weather.humidity !== null &&
            `Humidity ${home.weather.humidity}%`,
          home.weather.visibility !== null &&
            `Visibility ${home.weather.visibility} km`,
        ]
          .filter(Boolean)
          .join(" · "),
        location: "Airdrie",
        sensorEntity: "weather.airdrie_forecast",
        presence: home.presence,
      }
    : {
        temp: null,
        condition: "Unavailable",
        summary: "",
        location: "Airdrie",
        sensorEntity: "weather.airdrie_forecast",
        presence: "unknown",
      };

  return NextResponse.json({
    status: "success",
    timestamp: new Date().toISOString(),
    data: {
      weather,
    },
  });
}
