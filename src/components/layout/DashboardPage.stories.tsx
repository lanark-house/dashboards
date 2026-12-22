import React, { useEffect } from 'react';
import type { Decorator, Meta, StoryObj } from '@storybook/nextjs-vite';
import { DashboardPage } from './DashboardPage';
import { BUILTIN_PHOTOS } from '../../lib/photos/catalog';
import { DEFAULT_COMPOSITION } from '../../lib/widgets/config';
import type { CompositionItem } from '../../lib/masonry/types';
import type { Season, WeatherTheme } from '../../lib/theme/resolver';
import type { UrgentAlert } from '../../lib/alerts/store';

/**
 * Full-page scenes for the kiosk. Every story renders the real
 * DashboardPage; the network is stubbed per scene (the page and its
 * widgets poll /api/* endpoints) and the theme is pinned through the
 * DashboardPage theme-override props so a scene is deterministic.
 */

interface DashboardStub {
  /** Every /api/* request rejects, as if the house network is down. */
  offline?: boolean;
  /** Path → JSON body for /api/* GET requests. Unlisted paths reject. */
  responses?: Record<string, unknown>;
}

interface DashboardScene {
  season?: Season;
  weather?: WeatherTheme;
  isNight?: boolean;
  /** Drop the context and gallery widgets so the photo fill takes
   * their space. */
  sparse?: boolean;
}

function jsonResponse(body: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => body,
  } as Response;
}

function createStubFetch(
  stub: DashboardStub,
  original: typeof fetch,
): typeof fetch {
  return async (input: RequestInfo | URL) => {
    const raw =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
    let path = raw;
    try {
      path = new URL(raw, 'http://storybook.local').pathname;
    } catch {
      // Keep the raw value; it simply will not match a stubbed path.
    }
    if (!path.startsWith('/api/')) {
      return original(input as RequestInfo);
    }
    if (stub.offline) {
      throw new TypeError(`Network offline (story stub): ${path}`);
    }
    const body = stub.responses?.[path];
    if (body === undefined) {
      throw new TypeError(`No story stub for ${path}`);
    }
    return jsonResponse(body);
  };
}

const RestoreFetch: React.FC<{
  original: typeof fetch;
  children: React.ReactNode;
}> = ({ original, children }) => {
  useEffect(() => {
    return () => {
      globalThis.fetch = original;
    };
  }, [original]);
  return <>{children}</>;
};

const SPARSE_COMPOSITION: CompositionItem[] = DEFAULT_COMPOSITION.filter(
  (item) =>
    item.widgetId !== 'notes-music' &&
    item.widgetId !== 'art-carousel' &&
    item.widgetId !== 'comic-art',
);

/**
 * Renders the page directly (rather than the story) so the scene's
 * theme overrides and layout arrive as props, and installs the fetch
 * stub first so it is active before any widget effect polls.
 */
const withDashboardScene: Decorator = (_Story, context) => {
  const scene = (context.parameters.dashboardScene ??
    {}) as DashboardScene;
  const stub = context.parameters.dashboardStub as DashboardStub | undefined;
  const page = (
    <DashboardPage
      seasonOverride={scene.season ?? null}
      weatherOverride={scene.weather ?? null}
      isNight={scene.isNight}
      composition={scene.sparse ? SPARSE_COMPOSITION : undefined}
    />
  );
  if (!stub) return page;
  const original = globalThis.fetch;
  globalThis.fetch = createStubFetch(stub, original);
  return <RestoreFetch original={original}>{page}</RestoreFetch>;
};

const HEALTHY_RESPONSES: Record<string, unknown> = {
  '/api/personal': {
    status: 'success',
    data: {
      nowPlaying: {
        title: 'La Vie En Rose',
        artist: 'Louis Armstrong',
        album: "Caresse d'Amour",
        isPlaying: true,
      },
      weather: {
        temp: 21,
        condition: 'Sunny',
        summary: 'Wind 12 km/h · Humidity 40% · Visibility 24 km',
        location: 'Airdrie',
        sensorEntity: 'weather.airdrie_forecast',
        presence: 'home',
      },
      reminders: [
        { id: '1', text: 'Sunset walk at Botanical Garden', time: '6:30 PM', completed: false },
        { id: '2', text: 'Pick up fresh dinner ingredients', time: '7:45 PM', completed: true },
        { id: '3', text: 'Anniversary weekend booking', time: 'Tomorrow', completed: false },
      ],
      anniversary: {
        title: 'Anniversary Countdown',
        daysLeft: 42,
        targetDate: 'October 14, 2025',
        subtitle: 'Years of shared laughter & love',
      },
    },
  },
  '/api/home-assistant': {
    status: 'success',
    data: {
      weather: {
        condition: 'sunny',
        conditionLabel: 'Sunny',
        temperature: 21,
        humidity: 40,
        windSpeed: 12,
        visibility: 24,
      },
      climate: {
        name: 'Main Floor',
        current: 21.5,
        target: 22,
        mode: 'heat',
        action: 'heating',
      },
      homeTemperature: 21.5,
      lights: { on: 6, total: 16 },
      covers: { open: 8, total: 10 },
      presence: 'home',
      sunset: '16:35',
    },
  },
  '/api/finance': {
    status: 'success',
    data: {
      portfolioValue: 358650,
      dayChange: 412.55,
      dayChangePercent: 0.12,
      marketStatus: 'OPEN',
      sparkline: [22, 24, 23, 26, 28, 27, 30, 31, 30, 33, 34, 36],
    },
  },
  '/api/work-performance': {
    status: 'success',
    data: {
      openPRs: 2,
      ciSuccessRate: 99.4,
      buildStatus: 'PASSING',
      commitsToday: 14,
      serverHealth: { cpuUsage: 18, memoryUsage: 42 },
    },
  },
  '/api/alerts': { status: 'success', data: { alerts: [] } },
  '/api/widgets/ephemeral': { status: 'success', data: { widgets: [] } },
  '/api/widgets/composition': {
    status: 'success',
    data: { composition: null, source: 'default' },
  },
  '/api/photos': {
    status: 'success',
    data: { photos: BUILTIN_PHOTOS, source: 'builtin' },
  },
};

const WINTER_PERSONAL = {
  status: 'success',
  data: {
    nowPlaying: {
      title: 'La Vie En Rose',
      artist: 'Louis Armstrong',
      album: "Caresse d'Amour",
      isPlaying: true,
    },
    weather: {
      temp: -8,
      condition: 'Snow',
      summary: 'Wind 30 km/h · Humidity 81% · Visibility 4 km',
      location: 'Airdrie',
      sensorEntity: 'weather.airdrie_forecast',
      presence: 'home',
    },
    reminders: [
      { id: '1', text: 'Plug in the block heater', time: '9:00 PM', completed: false },
      { id: '2', text: 'Shovel the front walk', time: 'Tomorrow', completed: false },
    ],
    anniversary: {
      title: 'Anniversary Countdown',
      daysLeft: 42,
      targetDate: 'October 14, 2025',
      subtitle: 'Years of shared laughter & love',
    },
  },
};

const WINTER_HOME = {
  status: 'success',
  data: {
    weather: {
      condition: 'snowy',
      conditionLabel: 'Snow',
      temperature: -8,
      humidity: 81,
      windSpeed: 30,
      visibility: 4,
    },
    climate: {
      name: 'Main Floor',
      current: 20.5,
      target: 22,
      mode: 'heat',
      action: 'heating',
    },
    homeTemperature: 20.5,
    lights: { on: 9, total: 16 },
    covers: { open: 0, total: 10 },
    presence: 'home',
    sunset: '16:35',
  },
};

const MIXED_DEGRADED_RESPONSES: Record<string, unknown> = {
  ...HEALTHY_RESPONSES,
  '/api/personal': {
    status: 'success',
    data: {
      nowPlaying: {
        title: 'La Vie En Rose',
        artist: 'Louis Armstrong',
        album: "Caresse d'Amour",
        isPlaying: true,
      },
      weather: {
        temp: null,
        condition: 'Unavailable',
        summary: '',
        location: 'Airdrie',
        sensorEntity: 'weather.airdrie_forecast',
        presence: 'home',
      },
      reminders: [
        { id: '1', text: 'Sunset walk at Botanical Garden', time: '6:30 PM', completed: false },
      ],
      anniversary: {
        title: 'Anniversary Countdown',
        daysLeft: 42,
        targetDate: 'October 14, 2025',
        subtitle: 'Years of shared laughter & love',
      },
    },
  },
  '/api/home-assistant': { status: 'success', data: null },
  '/api/finance': { status: 'success', data: null },
  '/api/work-performance': { status: 'unavailable', data: null },
};

const now = Date.now();
const ACTIVE_ALERTS: UrgentAlert[] = [
  {
    id: 'qe2-ice',
    title: 'QEII is icy at Balzac',
    detail: 'Traffic cameras show snow-covered lanes in both directions.',
    severity: 'critical',
    source: 'Alberta 511',
    priority: 3,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 30 * 60_000).toISOString(),
  },
  {
    id: 'cold-warning',
    title: 'Extreme cold warning in effect',
    detail: 'Wind chill near -30 overnight.',
    severity: 'warning',
    source: 'Environment Canada',
    priority: 2,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 60 * 60_000).toISOString(),
  },
];

const meta: Meta<typeof DashboardPage> = {
  title: 'Layout/DashboardPage',
  component: DashboardPage,
  parameters: {
    layout: 'fullscreen',
  },
  globals: {
    viewport: { value: 'framePortrait' },
  },
  decorators: [withDashboardScene],
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof DashboardPage>;

export const NormalDay: Story = {
  parameters: {
    dashboardStub: { responses: HEALTHY_RESPONSES },
    dashboardScene: { season: 'summer', weather: 'clear', isNight: false },
  },
};

export const UrgentAlertActive: Story = {
  parameters: {
    dashboardStub: {
      responses: {
        ...HEALTHY_RESPONSES,
        '/api/personal': WINTER_PERSONAL,
        '/api/home-assistant': WINTER_HOME,
        '/api/alerts': { status: 'success', data: { alerts: ACTIVE_ALERTS } },
      },
    },
    dashboardScene: { season: 'winter', weather: 'overcast', isNight: false },
  },
};

export const WinterSnowNight: Story = {
  parameters: {
    dashboardStub: {
      responses: {
        ...HEALTHY_RESPONSES,
        '/api/personal': WINTER_PERSONAL,
        '/api/home-assistant': WINTER_HOME,
      },
    },
    dashboardScene: { season: 'winter', weather: 'snow', isNight: true },
  },
};

export const SparseWithPhotoBackfill: Story = {
  parameters: {
    dashboardStub: { responses: HEALTHY_RESPONSES },
    dashboardScene: {
      season: 'summer',
      weather: 'clear',
      isNight: false,
      sparse: true,
    },
  },
};

export const MixedDegraded: Story = {
  parameters: {
    dashboardStub: { responses: MIXED_DEGRADED_RESPONSES },
    dashboardScene: { season: 'autumn', weather: 'rain', isNight: false },
  },
};

export const WinterNightMixedDegraded: Story = {
  parameters: {
    dashboardStub: { responses: MIXED_DEGRADED_RESPONSES },
    dashboardScene: { season: 'winter', weather: 'night', isNight: true },
  },
};

export const DegradedOffline: Story = {
  parameters: {
    dashboardStub: { offline: true },
    dashboardScene: { season: 'winter', weather: 'night', isNight: true },
  },
};
