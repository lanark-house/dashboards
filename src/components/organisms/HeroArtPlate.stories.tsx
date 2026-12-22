import React from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { HeroArtPlate } from './HeroArtPlate';
import { ThemeProvider } from '../providers/ThemeProvider';
import type { Season, WeatherTheme } from '../../lib/theme/resolver';

interface HeroScene {
  season: Season;
  weather: WeatherTheme;
  isNight?: boolean;
}

const withScene = (scene: HeroScene) => {
  const Decorator = (Story: React.ComponentType) => (
    <ThemeProvider
      weatherCondition={null}
      seasonOverride={scene.season}
      weatherOverride={scene.weather}
      isNight={scene.isNight}
    >
      <div style={{ width: 900, height: 540 }}>
        <Story />
      </div>
    </ThemeProvider>
  );
  Decorator.displayName = 'WithHeroScene';
  return Decorator;
};

const meta: Meta<typeof HeroArtPlate> = {
  title: 'Organisms/HeroArtPlate',
  component: HeroArtPlate,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof HeroArtPlate>;

export const WinterSnow: Story = {
  decorators: [withScene({ season: 'winter', weather: 'snow', isNight: true })],
};

export const SummerClear: Story = {
  decorators: [withScene({ season: 'summer', weather: 'clear' })],
};

export const AutumnRain: Story = {
  decorators: [withScene({ season: 'autumn', weather: 'rain' })],
};
