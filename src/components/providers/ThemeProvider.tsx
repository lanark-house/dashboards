"use client";

import React, {
  Suspense,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import {
  isDarkForTheme,
  isSeason,
  isWeatherTheme,
  resolveTheme,
  type Season,
  type ThemeResolution,
  type WeatherTheme,
} from "../../lib/theme/resolver";

const ThemeContext = createContext<ThemeResolution | null>(null);

export function useTheme(): ThemeResolution {
  const theme = useContext(ThemeContext);
  if (!theme) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return theme;
}

interface ThemeProviderProps {
  children: React.ReactNode;
  weatherCondition?: string | null;
  isNight?: boolean;
  seasonOverride?: Season | null;
  weatherOverride?: WeatherTheme | null;
}

const THEME_REFRESH_MS = 30 * 60 * 1000;

function isNightForDate(date: Date): boolean {
  const hour = date.getHours();
  return hour >= 20 || hour < 6;
}

const ThemeProviderCore: React.FC<ThemeProviderProps> = ({
  children,
  weatherCondition,
  isNight,
  seasonOverride,
  weatherOverride,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), THEME_REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  const theme = useMemo<ThemeResolution>(() => {
    const night = isNight ?? isNightForDate(now);
    const resolved = resolveTheme({
      date: now,
      weatherCondition,
      isNight: night,
    });
    const weatherTheme = weatherOverride ?? resolved.weatherTheme;
    return {
      season: seasonOverride ?? resolved.season,
      weatherTheme,
      isDark: weatherOverride
        ? isDarkForTheme(weatherTheme, night)
        : resolved.isDark,
    };
  }, [now, weatherCondition, isNight, seasonOverride, weatherOverride]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.season = theme.season;
    root.dataset.weather = theme.weatherTheme;
    if (theme.isDark) {
      root.dataset.dark = "true";
    } else {
      delete root.dataset.dark;
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
  );
};

const ThemeProviderWithOverrides: React.FC<ThemeProviderProps> = (props) => {
  const searchParams = useSearchParams();
  // Outside a Next router context (Storybook, tests) the hook can
  // return null; the URL overrides are simply absent there.
  const seasonParam = searchParams?.get("season") ?? null;
  const weatherParam = searchParams?.get("weather") ?? null;
  return (
    <ThemeProviderCore
      {...props}
      seasonOverride={
        isSeason(seasonParam) ? seasonParam : (props.seasonOverride ?? null)
      }
      weatherOverride={
        isWeatherTheme(weatherParam)
          ? weatherParam
          : (props.weatherOverride ?? null)
      }
    />
  );
};

export const ThemeProvider: React.FC<ThemeProviderProps> = (props) => {
  return (
    <Suspense fallback={<ThemeProviderCore {...props} />}>
      <ThemeProviderWithOverrides {...props} />
    </Suspense>
  );
};
