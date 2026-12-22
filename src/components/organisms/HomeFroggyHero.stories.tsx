import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { HomeFroggyHero } from "./HomeFroggyHero";

const meta: Meta<typeof HomeFroggyHero> = {
  title: "Organisms/HomeFroggyHero",
  component: HomeFroggyHero,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div style={{ width: 640, height: 213 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof HomeFroggyHero>;

export const ClearSummer: Story = {
  args: {
    condition: "Sunny",
    temp: 24,
    summary: "Warm sunshine over the pond",
    season: "summer",
    weatherTheme: "clear",
    presence: "home",
  },
};

export const RainySpring: Story = {
  args: {
    condition: "Rain",
    temp: 11,
    summary: "Soft spring rain falling",
    season: "spring",
    weatherTheme: "rain",
    presence: "home",
  },
};

export const SnowyWinter: Story = {
  args: {
    condition: "Snow",
    temp: -8,
    summary: "Snow settling on the pond",
    season: "winter",
    weatherTheme: "snow",
    presence: "not_home",
  },
};

export const StormyNight: Story = {
  args: {
    condition: "Thunderstorms",
    temp: 18,
    summary: "Storm rolling over the pond",
    season: "summer",
    weatherTheme: "storm",
    isNight: true,
    presence: "home",
  },
};

export const DegradedOffline: Story = {
  args: {
    condition: "Unavailable",
    temp: null,
    summary: "",
    degraded: true,
    presence: "home",
  },
};
