import React from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { IframeWidget } from './IframeWidget';

const meta: Meta<typeof IframeWidget> = {
  title: 'Organisms/IframeWidget',
  component: IframeWidget,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div style={{ width: 480, height: 336 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof IframeWidget>;

export const Xkcd: Story = {
  args: {
    src: 'https://m.xkcd.com/',
    title: 'xkcd',
  },
};

export const Unconfigured: Story = {
  args: {},
};
