import type { RumEvent } from "@datadog/browser-rum";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { sanitiseRumEvent } from "./datadog";

const sdk = vi.hoisted(() => ({ init: vi.fn(), addAction: vi.fn() }));
vi.mock("@datadog/browser-rum", () => ({ datadogRum: sdk }));

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("VITE_DATADOG_ENABLED", "true");
  vi.stubEnv("VITE_DATADOG_APPLICATION_ID", "test-app");
  vi.stubEnv("VITE_DATADOG_CLIENT_TOKEN", "test-client");
  vi.stubEnv("VITE_DATADOG_SITE", "datadoghq.eu");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

it.each([
  ["VITE_DATADOG_ENABLED", "false"],
  ["VITE_DATADOG_APPLICATION_ID", " "],
  ["VITE_DATADOG_CLIENT_TOKEN", ""],
  ["VITE_DATADOG_SITE", "unknown.example"],
])("does not initialise with %s set to %s", async (key, value) => {
  vi.stubEnv(key, value);
  const { startRum } = await import("./datadog");
  startRum();
  await vi.dynamicImportSettled();
  expect(sdk.init).not.toHaveBeenCalled();
});

it("initialises once and forwards each typed event once, including during startup", async () => {
  const { startRum } = await import("./datadog");
  const { reportRequest, reactErrorHandlers } = await import("./telemetry");
  startRum();
  startRum();
  reportRequest("server", performance.now(), 503);
  reactErrorHandlers.onCaughtError();
  await vi.dynamicImportSettled();

  expect(sdk.init).toHaveBeenCalledTimes(1);
  expect(sdk.init).toHaveBeenCalledWith(expect.objectContaining({
    beforeSend: expect.any(Function), sessionReplaySampleRate: 0, trackResources: false,
    trackUserInteractions: false, trackAnonymousUser: false, trackResourceHeaders: false,
    sessionPersistence: "memory", defaultPrivacyLevel: "mask", telemetrySampleRate: 0,
  }));
  expect(sdk.addAction.mock.calls).toStrictEqual([
    ["payments.fetch", { kind: "server", status: 503, durationMs: expect.any(Number) }],
    ["react.caught", undefined],
  ]);
});

it.each(["init", "addAction"] as const)("isolates SDK %s failures", async method => {
  sdk[method].mockImplementationOnce(() => { throw new Error("private payload"); });
  const { startRum } = await import("./datadog");
  const { reportAppFailure } = await import("./telemetry");
  startRum();
  reportAppFailure("react.caught");
  await vi.dynamicImportSettled();
  expect(console.error).toHaveBeenCalledWith("react.caught");
  expect(console.warn).toHaveBeenCalledWith(
    method === "init" ? "rum.initialisation.failed" : "rum.delivery.failed",
  );
});

const sensitive = "https://example.test/pay_123?search=pay_123#pay_123";

function sample(fields: object) {
  // Only the SDK fields relevant to the privacy policy are populated.
  return {
    view: { name: sensitive, url: sensitive, referrer: sensitive },
    context: { customer: sensitive },
    ...fields,
  } as unknown as RumEvent;
}

it("scrubs page, referrer and LCP URLs from non-discardable views", () => {
  const event = sample({
    type: "view",
    view: { url: sensitive, referrer: sensitive, name: sensitive,
      performance: { lcp: { resource_url: sensitive } } },
  });
  expect(sanitiseRumEvent(event)).toBe(true);
  expect(event.view?.url).toBe(window.location.origin + "/");
  expect(JSON.stringify(event)).not.toContain("pay_123");
});

it("removes script URLs and invokers from long tasks", () => {
  const event = sample({
    type: "long_task", long_task: { scripts: [{ source_url: sensitive, invoker: sensitive }] },
  });
  expect(sanitiseRumEvent(event)).toBe(true);
  expect(JSON.stringify(event)).not.toContain("pay_123");
});

const paymentAction = { type: "custom", target: { name: "payments.fetch" } };

it("rebuilds request context and clears all app failure context", () => {
  const event = sample({
    type: "action", action: paymentAction,
    context: { kind: "success", durationMs: 12, status: 200, headers: sensitive, payload: sensitive },
  });
  expect(sanitiseRumEvent(event)).toBe(true);
  expect(event.context).toStrictEqual({ kind: "success", durationMs: 12, status: 200 });
  expect(JSON.stringify(event)).not.toContain("pay_123");

  const failure = sample({ type: "action", action: { type: "custom", target: { name: "react.caught" } } });
  expect(sanitiseRumEvent(failure)).toBe(true);
  expect(failure.context).toEqual({});
});

it.each([
  { type: "error", error: { message: sensitive, stack: sensitive } },
  { type: "resource", resource: { url: sensitive } },
  { type: "action", action: { type: "click", target: { name: sensitive } } },
  { type: "action", action: { type: "custom", target: { name: sensitive } } },
  { type: "action", action: paymentAction, context: { kind: sensitive, durationMs: 10 } },
  { type: "action", action: paymentAction, context: { kind: "server", durationMs: sensitive } },
])("rejects unapproved $type events", fields => {
  expect(sanitiseRumEvent(sample(fields))).toBe(false);
});
