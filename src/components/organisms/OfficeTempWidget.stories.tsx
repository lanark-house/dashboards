import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { OfficeTempWidget } from './OfficeTempWidget';

const meta: Meta<typeof OfficeTempWidget> = {
  title: 'Organisms/OfficeTempWidget',
  component: OfficeTempWidget,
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

type Story = StoryObj<typeof OfficeTempWidget>;

/** Without a reachable Home Assistant the card rests on its
 * degraded placard — the state the story environment shows. */
export const Resting: Story = {};
