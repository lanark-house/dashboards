import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { SunPositionWidget } from './SunPositionWidget';

const meta: Meta<typeof SunPositionWidget> = {
  title: 'Organisms/SunPositionWidget',
  component: SunPositionWidget,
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

type Story = StoryObj<typeof SunPositionWidget>;

/** Without a reachable Home Assistant feed the card rests on its
 * degraded placard — the state the story environment shows. */
export const Resting: Story = {};
