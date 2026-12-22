import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { DegradedPlaceholder } from './DegradedPlaceholder';

const meta: Meta<typeof DegradedPlaceholder> = {
  title: 'Atoms/DegradedPlaceholder',
  component: DegradedPlaceholder,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof DegradedPlaceholder>;

export const Default: Story = {
  args: {},
};

export const StandardWithTitle: Story = {
  args: {
    title: 'Weather',
    status: 'Weather feed paused',
  },
};

export const Compact: Story = {
  args: {
    variant: 'compact',
    title: 'Weather',
    status: 'Weather feed paused',
  },
  decorators: [
    (Story) => (
      <div style={{ width: 300 }}>
        <Story />
      </div>
    ),
  ],
};

export const CompactWithLastKnown: Story = {
  args: {
    variant: 'compact',
    title: 'Home Telemetry',
    status: 'Home feed paused',
    lastKnown: 'Last updated 14:32',
  },
  decorators: [
    (Story) => (
      <div style={{ width: 300 }}>
        <Story />
      </div>
    ),
  ],
};

export const CustomLabel: Story = {
  args: {
    label: 'Sensor resting',
  },
};
