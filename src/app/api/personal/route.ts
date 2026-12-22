import { NextResponse } from "next/server";
import { getHomeData } from "@/lib/home-assistant";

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
      // No media player or notes source is wired to this
      // deployment, so these fields report null and the Notes &
      // Music widget rests on its degraded placards rather than
      // presenting invented content as live. The weather below is
      // the route's real payload, from Home Assistant.
      nowPlaying: null,
      weather,
      reminders: null,
      anniversary: null,
    },
  });
}
