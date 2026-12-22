import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { HackerNewsWidget } from './HackerNewsWidget';

const meta: Meta<typeof HackerNewsWidget> = {
  title: 'Organisms/HackerNewsWidget',
  component: HackerNewsWidget,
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

type Story = StoryObj<typeof HackerNewsWidget>;

/** Without a reachable Hacker News API the card rests on its
 * degraded placard — the state the story environment shows. */
export const Resting: Story = {};
