import "@testing-library/jest-dom";
import { createRoot } from "react-dom/client";
import { act, fireEvent, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { getPayments } from "../api/getPayments";
import { PaymentErrorBoundary } from "../components/PaymentErrorBoundary";
import { API_URL } from "../constants";
import { I18N } from "../constants/i18n";
import { server } from "../mocks/node";
import { reactErrorHandlers } from "./telemetry";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});

function captureEvents() {
  return {
    completed: vi.spyOn(console, "debug").mockImplementation(() => {}),
    failed: vi.spyOn(console, "error").mockImplementation(() => {}),
  };
}

it("emits only timing and outcome metadata, even for a response containing customer data", async () => {
  const { completed, failed } = captureEvents();
  await getPayments({ search: "pay_134_1", currency: "USD" });

  expect(completed.mock.calls).toStrictEqual([
    ["payments.fetch.completed", {
      endpoint: API_URL, kind: "success", status: 200, durationMs: expect.any(Number),
    }],
  ]);
  expect(completed.mock.calls[0][1].durationMs).toBeGreaterThanOrEqual(0);
  expect(failed).not.toHaveBeenCalled();
});

it("keeps empty results and missing payments out of the failure count", async () => {
  const { completed, failed } = captureEvents();
  server.use(http.get(`*${API_URL}`, () => HttpResponse.json({
    payments: [], total: 0, page: 1, pageSize: 5,
  }), { once: true }));
  await getPayments();
  await expect(getPayments({ search: "pay_404" })).rejects.toMatchObject({ response: { status: 404 } });
  expect(completed.mock.calls.map(([, event]) => event.kind)).toEqual(["empty", "notFound"]);
  expect(failed).not.toHaveBeenCalled();
});

it("excludes cancelled searches from both counts", async () => {
  const { completed, failed } = captureEvents();
  await expect(getPayments({}, AbortSignal.abort())).rejects.toMatchObject({ code: "ERR_CANCELED" });
  expect(completed).not.toHaveBeenCalled();
  expect(failed).not.toHaveBeenCalled();
});

it("reports a render failure without its message or stack and lets the user retry", () => {
  const { failed } = captureEvents();
  let broken = true;
  function Results() {
    if (broken) throw new Error("pay_134_1 private customer details");
    return <p>Recovered</p>;
  }

  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container, reactErrorHandlers);
  try {
    act(() => {
      root.render(<PaymentErrorBoundary><Results /></PaymentErrorBoundary>);
    });
    expect(screen.getByRole("alert")).toHaveTextContent(I18N.SOMETHING_WENT_WRONG);
    expect(failed.mock.calls).toStrictEqual([["react.caught"]]);
    broken = false;
    fireEvent.click(screen.getByRole("button", { name: I18N.TRY_AGAIN }));
    expect(screen.getByText("Recovered")).toBeInTheDocument();
  } finally {
    act(() => root.unmount());
    container.remove();
  }
});
