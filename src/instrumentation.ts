import { registerOTel } from "@vercel/otel";

// The exporter reads its destination and credentials from the standard
// OTEL_* environment variables (e.g. OTEL_EXPORTER_OTLP_ENDPOINT,
// OTEL_EXPORTER_OTLP_HEADERS) at runtime; no endpoint is set in code.
export function register() {
  registerOTel({ serviceName: "dashboards-app" });
}
