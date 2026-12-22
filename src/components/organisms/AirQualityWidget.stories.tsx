import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { AirQualityWidget } from './AirQualityWidget';

const meta: Meta<typeof AirQualityWidget> = {
  title: 'Organisms/AirQualityWidget',
  component: AirQualityWidget,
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

type Story = StoryObj<typeof AirQualityWidget>;

/** Without a reachable air-quality feed the card rests on its
 * degraded placard — the state the story environment may show. */
export const Resting: Story = {};
