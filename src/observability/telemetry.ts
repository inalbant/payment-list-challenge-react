import type { PaymentFailure } from "../api/paymentFailure";
import { sendRumAction } from "./datadog";
import { API_URL } from "../constants";

export type RequestOutcome = PaymentFailure | "success" | "empty" | "invalidResponse";
export type AppFailure = "mock.start.failed" | "react.caught" | "react.uncaught" | "react.recoverable";

// Only project known fields. Never forward an Axios error, query key or response.
export function reportRequest(kind: RequestOutcome, startedAt: number, status?: number) {
  const event = {
    endpoint: API_URL,
    kind,
    status,
    durationMs: Math.round(performance.now() - startedAt),
  };

  sendRumAction("payments.fetch", { kind, status, durationMs: event.durationMs });
  if (kind === "success" || kind === "empty" || kind === "notFound") {
    console.debug("payments.fetch.completed", event);
  } else {
    console.error("payments.fetch.failed", event);
  }
}

export function reportAppFailure(event: AppFailure) {
  sendRumAction(event);
  console.error(event);
}

export const reactErrorHandlers = {
  onCaughtError: () => reportAppFailure("react.caught"),
  onUncaughtError: () => reportAppFailure("react.uncaught"),
  onRecoverableError: () => reportAppFailure("react.recoverable"),
};
