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

export const Compact: Story = {
  args: {
    compact: true,
  },
};

export const CustomLabel: Story = {
  args: {
    label: 'Sensor resting',
  },
};
