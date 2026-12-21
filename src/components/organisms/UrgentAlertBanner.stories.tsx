import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { UrgentAlertBanner } from "./UrgentAlertBanner";
import type { UrgentAlert } from "../../lib/alerts/store";

const base: Omit<UrgentAlert, "severity" | "title" | "detail" | "priority"> = {
  id: "story-alert",
  source: "Home Assistant",
  createdAt: "2026-12-21T12:04:00.000Z",
  expiresAt: "2026-12-21T13:04:00.000Z",
};

const meta: Meta<typeof UrgentAlertBanner> = {
  title: "Organisms/UrgentAlertBanner",
  component: UrgentAlertBanner,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div style={{ width: 900, height: 300 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof UrgentAlertBanner>;

export const Critical: Story = {
  args: {
    alert: {
      ...base,
      severity: "critical",
      priority: 3,
      title: "Water leak detected",
      detail: "The basement leak sensor is wet. The main shutoff valve is still open.",
    },
  },
};

export const Warning: Story = {
  args: {
    alert: {
      ...base,
      severity: "warning",
      priority: 2,
      title: "Front door left open",
      detail: "Open for 12 minutes while nobody is home.",
    },
  },
};

export const MultipleAlerts: Story = {
  args: {
    alert: {
      ...base,
      severity: "critical",
      priority: 3,
      title: "Water leak detected",
      detail: "The basement leak sensor is wet.",
    },
    additionalCount: 2,
  },
};
