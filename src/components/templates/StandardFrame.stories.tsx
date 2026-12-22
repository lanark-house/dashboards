import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { StandardFrame } from './StandardFrame';

const meta: Meta<typeof StandardFrame> = {
  title: 'Templates/StandardFrame',
  component: StandardFrame,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof StandardFrame>;

export const Default: Story = {
  args: {
    children: (
      <div
        style={{ position: 'absolute', inset: 0 }}
        className="flex items-center justify-center text-slate-400"
      >
        Standard Frame Content (positioned by the masonry layout)
      </div>
    ),
  },
};
