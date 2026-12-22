import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { NorthernLightsWidget } from './NorthernLightsWidget';

const meta: Meta<typeof NorthernLightsWidget> = {
  title: 'Organisms/NorthernLightsWidget',
  component: NorthernLightsWidget,
  parameters: { layout: 'centered' },
  decorators: [
    (Story) => (
      <div style={{ width: 340, height: 368 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof NorthernLightsWidget>;

/** Without a reachable NOAA SWPC feed the card rests on its
 * degraded placard — the state the story environment may show. */
export const Resting: Story = {};
