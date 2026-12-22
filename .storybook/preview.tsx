import type { Decorator, Preview } from '@storybook/nextjs-vite';
import { INITIAL_VIEWPORTS } from 'storybook/viewport';
import '../src/app/globals.css';
import { ThemeProvider } from '../src/components/providers/ThemeProvider';
import {
  isSeason,
  isWeatherTheme,
} from '../src/lib/theme/resolver';

/**
 * Toolbar theme controls: the chosen season and weather are handed to
 * the app's ThemeProvider as its override props, so stories render
 * with the same theme resolution as the live page. "Auto" leaves the
 * story unwrapped and the theme to the story itself.
 */
const withThemeControls: Decorator = (Story, context) => {
  const season = context.globals.season;
  const weather = context.globals.weather;
  const seasonOverride = isSeason(season) ? season : null;
  const weatherOverride = isWeatherTheme(weather) ? weather : null;
  if (seasonOverride === null && weatherOverride === null) {
    return <Story />;
  }
  return (
    <ThemeProvider
      seasonOverride={seasonOverride}
      weatherOverride={weatherOverride}
    >
      <Story />
    </ThemeProvider>
  );
};

const preview: Preview = {
  decorators: [withThemeControls],

  globalTypes: {
    season: {
      description: 'Season theme override for the story',
      toolbar: {
        title: 'Season',
        icon: 'sun',
        dynamicTitle: true,
        items: [
          { value: '', title: 'Season: auto' },
          { value: 'spring', title: 'Spring' },
          { value: 'summer', title: 'Summer' },
          { value: 'autumn', title: 'Autumn' },
          { value: 'winter', title: 'Winter' },
        ],
      },
    },
    weather: {
      description: 'Weather theme override for the story',
      toolbar: {
        title: 'Weather',
        icon: 'cloud',
        dynamicTitle: true,
        items: [
          { value: '', title: 'Weather: auto' },
          { value: 'clear', title: 'Clear' },
          { value: 'partly-cloudy', title: 'Partly cloudy' },
          { value: 'overcast', title: 'Overcast' },
          { value: 'rain', title: 'Rain' },
          { value: 'storm', title: 'Storm' },
          { value: 'snow', title: 'Snow' },
          { value: 'night', title: 'Night' },
        ],
      },
    },
  },

  initialGlobals: {
    season: '',
    weather: '',
  },

  parameters: {
    controls: {
      matchers: {
       color: /(background|color)$/i,
       date: /Date$/i,
      },
    },

    viewport: {
      options: {
        ...INITIAL_VIEWPORTS,
        framePortrait: {
          name: 'Frame portrait (1080×1920)',
          styles: { width: '1080px', height: '1920px' },
          type: 'desktop',
        },
      },
    },

    a11y: {
      // 'todo' - show a11y violations in the test UI only
      // 'error' - fail CI on a11y violations
      // 'off' - skip a11y checks entirely
      test: 'todo'
    }
  },
};

export default preview;
