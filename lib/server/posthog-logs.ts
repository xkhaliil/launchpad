import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import {
  BatchLogRecordProcessor,
  LoggerProvider,
} from "@opentelemetry/sdk-logs";

function warnForMissingConfiguration(variable: string) {
  if (process.env.NODE_ENV !== "production") {
    console.warn(
      `${variable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${variable} is configured`,
    );
  }
}

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();

if (!token) {
  warnForMissingConfiguration("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN");
} else if (!host) {
  warnForMissingConfiguration("NEXT_PUBLIC_POSTHOG_HOST");
}

export const loggerProvider =
  token && host
    ? new LoggerProvider({
        resource: resourceFromAttributes({ "service.name": "launchpad" }),
        processors: [
          new BatchLogRecordProcessor({
            exporter: new OTLPLogExporter({
              url: `${host.replace(/\/$/, "")}/i/v1/logs`,
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            }),
            exportTimeoutMillis: 2_000,
          }),
        ],
      })
    : null;

// This logger is deliberately isolated so existing application logs stay local.
export const posthogLogger = loggerProvider?.getLogger("launchpad.posthog");

export async function flushPostHogLogs() {
  if (!loggerProvider) return;
  await loggerProvider.forceFlush().catch(() => {});
}
