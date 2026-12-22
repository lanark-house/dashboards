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
      nowPlaying: {
        title: "La Vie En Rose",
        artist: "Louis Armstrong",
        album: "Caresse d'Amour",
        isPlaying: true,
      },
      weather,
      reminders: [
        { id: "1", text: "Sunset walk at Botanical Garden", time: "6:30 PM", completed: false },
        { id: "2", text: "Pick up fresh dinner ingredients", time: "7:45 PM", completed: true },
        { id: "3", text: "Anniversary weekend booking", time: "Tomorrow", completed: false },
      ],
      anniversary: {
        title: "Anniversary Countdown",
        daysLeft: 42,
        targetDate: "October 14, 2025",
        subtitle: "Years of shared laughter & love",
      },
    },
  });
}
