import type { DatadogRum, RumEvent } from "@datadog/browser-rum";
import type { AppFailure, RequestOutcome } from "./telemetry";

const outcomes = [
  "success", "empty", "notFound", "unauthorized", "server", "network", "unexpected", "invalidResponse",
] as const satisfies readonly RequestOutcome[];
const failures = ["mock.start.failed", "react.caught", "react.uncaught", "react.recoverable"] as const satisfies readonly AppFailure[];

const sites = ["datadoghq.eu", "datadoghq.com", "us3.datadoghq.com", "us5.datadoghq.com",
  "ap1.datadoghq.com", "ap2.datadoghq.com"];

// View events cannot be dropped. Replace URL fields even on events we discard.
export function sanitiseRumEvent(event: RumEvent) {
  const context = event.context;
  event.context = {};
  if (event.view) {
    event.view.name = "Payments";
    event.view.url = window.location.origin + "/";
    event.view.referrer = "";
  }

  if (event.type === "view") {
    const lcp = event.view.performance?.lcp;
    if (lcp?.resource_url) lcp.resource_url = "";
    return true;
  }

  if (event.type === "long_task") {
    for (const script of event.long_task.scripts ?? []) {
      script.source_url = "";
      script.invoker = "";
    }
    return true;
  }

  // Drop automatic errors, resources and interactions, including raw stacks.
  if (event.type !== "action" || event.action.type !== "custom") return false;
  const name = event.action.target?.name;
  if (failures.some(failure => failure === name)) return true;
  if (name !== "payments.fetch") return false;

  const kind = outcomes.find(value => value === context?.kind);
  const durationMs = context?.durationMs;
  if (!kind || typeof durationMs !== "number" || !Number.isFinite(durationMs) || durationMs < 0) {
    return false;
  }

  event.context = { kind, durationMs };
  const status = context?.status;
  if (typeof status === "number" && Number.isInteger(status) && status >= 100 && status <= 599) {
    event.context.status = status;
  }
  return true;
}

let rum: Promise<DatadogRum | undefined> | undefined;

export function startRum() {
  if (import.meta.env.VITE_DATADOG_ENABLED !== "true") return;
  const applicationId = import.meta.env.VITE_DATADOG_APPLICATION_ID?.trim();
  const clientToken = import.meta.env.VITE_DATADOG_CLIENT_TOKEN?.trim();
  const site = import.meta.env.VITE_DATADOG_SITE;
  if (!applicationId || !clientToken || !sites.includes(site)) {
    console.warn("rum.configuration.invalid");
    return;
  }

  rum ??= import("@datadog/browser-rum").then(({ datadogRum }) => {
    datadogRum.init({
      applicationId, clientToken, site,
      service: "payment-search",
      env: import.meta.env.VITE_APP_ENV || import.meta.env.MODE,
      version: import.meta.env.VITE_APP_VERSION || "local",
      sessionSampleRate: 100,
      sessionPersistence: "memory",
      sessionReplaySampleRate: 0,
      telemetrySampleRate: 0,
      trackAnonymousUser: false,
      trackUserInteractions: false,
      trackResources: false,
      trackResourceHeaders: false,
      trackLongTasks: true,
      defaultPrivacyLevel: "mask",
      beforeSend: sanitiseRumEvent,
    });
    return datadogRum;
  }).catch(() => {
    console.warn("rum.initialisation.failed");
    return undefined;
  });
}

type RequestContext = { kind: RequestOutcome; durationMs: number; status?: number };

export function sendRumAction(...args: [AppFailure] | ["payments.fetch", RequestContext]) {
  // Let rendering proceed while the SDK loads. Never retry a failed delivery.
  void rum?.then(sdk => sdk?.addAction(args[0], args[1])).catch(() => {
    console.warn("rum.delivery.failed");
  });
}
