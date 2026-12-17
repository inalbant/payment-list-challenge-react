import "@testing-library/jest-dom";
import axios, { AxiosError } from "axios";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import App from "../App";
import { API_URL } from "../constants";
import { I18N } from "../constants/i18n";
import { server } from "../mocks/node";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
});
afterAll(() => server.close());

function openSearch(search: string) {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  window.history.replaceState(null, "", "/?search=" + search);
  render(<App />);
  return log;
}

it("treats a missing payment as a search outcome and recovers on clear", async () => {
  const log = openSearch("pay_404");
  expect(await screen.findByRole("alert")).toHaveTextContent(I18N.PAYMENT_NOT_FOUND);
  expect(log).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: I18N.CLEAR_FILTERS }));
  await screen.findByText("pay_134_1");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  await waitFor(() => expect(window.location.search).toBe(""));
});

it("reports a server failure once without search or response data and retries on submit", async () => {
  server.use(http.get(`*${API_URL}`, () =>
    HttpResponse.json({ message: "Private customer details" }, { status: 503 }),
    { once: true },
  ));
  const log = openSearch("pay_134_2");
  expect(await screen.findByRole("alert")).toHaveTextContent(I18N.INTERNAL_SERVER_ERROR);
  expect(log.mock.calls).toEqual([
    ["payments.fetch.failed", { endpoint: API_URL, kind: "server", status: 503, durationMs: expect.any(Number) }],
  ]);

  fireEvent.click(screen.getByRole("button", { name: I18N.SEARCH_BUTTON }));
  await screen.findByText("pay_134_2");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(window.location.search).toBe("?search=pay_134_2");
});

it("distinguishes a network failure from an HTTP response", async () => {
  server.use(http.get(`*${API_URL}`, () => HttpResponse.error()));
  const log = openSearch("pay_456_4");
  expect(await screen.findByRole("alert")).toHaveTextContent(I18N.NETWORK_ERROR);
  expect(log).toHaveBeenCalledWith("payments.fetch.failed", {
    endpoint: API_URL, kind: "network", status: undefined, durationMs: expect.any(Number),
  });
});

it("bounds each request and lets the user retry after a timeout", async () => {
  const get = vi.spyOn(axios, "get").mockRejectedValueOnce(
    new AxiosError("timeout", AxiosError.ECONNABORTED),
  );
  const log = openSearch("pay_134_3");
  expect(await screen.findByRole("alert")).toHaveTextContent(I18N.NETWORK_ERROR);
  expect(get).toHaveBeenCalledWith(API_URL, expect.objectContaining({ timeout: 10_000 }));
  expect(log).toHaveBeenCalledWith("payments.fetch.failed", expect.objectContaining({ kind: "network" }));

  fireEvent.click(screen.getByRole("button", { name: I18N.SEARCH_BUTTON }));
  await screen.findByText("pay_134_3");
  expect(get).toHaveBeenCalledTimes(2);
});

it("shows a sign-in message for a 401", async () => {
  openSearch("401");
  expect(await screen.findByRole("alert")).toHaveTextContent(I18N.UNAUTHORIZED);
});

it("uses the generic message for unrecognised HTTP errors", async () => {
  server.use(http.get(`*${API_URL}`, () => new HttpResponse(null, { status: 400 })));
  openSearch("invalid");
  expect(await screen.findByRole("alert")).toHaveTextContent(I18N.SOMETHING_WENT_WRONG);
});

it("distinguishes a successful empty page from an API error", async () => {
  server.use(http.get(`*${API_URL}`, () => HttpResponse.json({
    payments: [], total: 0, page: 1, pageSize: 5,
  })));
  const log = openSearch("empty");
  await screen.findByText(I18N.NO_PAYMENTS_FOUND);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  expect(log).not.toHaveBeenCalled();
});

it.each([
  { id: " " },
  { id: 42 },
  { status: "unknown" },
  { customerName: { name: "invalid" } },
  { currency: "XYZ" },
  { date: "not-a-date" },
  { amount: null },
])("rejects malformed display fields %j before rendering", async (invalid) => {
  const payment = {
    id: "pay_test", date: "2024-04-15", amount: 12, status: "completed", ...invalid,
  };
  server.use(http.get(`*${API_URL}`, () => HttpResponse.json({
    payments: [payment], total: 1, page: 1, pageSize: 5,
  })));
  const log = openSearch("malformed");
  expect(await screen.findByRole("alert")).toHaveTextContent(I18N.SOMETHING_WENT_WRONG);
  expect(log).toHaveBeenCalledWith("payments.fetch.failed", {
    endpoint: API_URL, kind: "invalidResponse", status: 200, durationMs: expect.any(Number),
  });
});

it("formats zero, local time and missing display fields", async () => {
  const payment = {
    id: "pay_zero", amount: 0, date: "2024-04-15T10:05:03", status: "refunded",
  };
  server.use(http.get(`*${API_URL}`, () => HttpResponse.json({
    payments: [payment], total: 1, page: 1, pageSize: 5,
  })));
  openSearch(payment.id);
  await screen.findByRole("cell", { name: "0.00" });
  expect(screen.getByText("15/04/2024, 10:05:03")).toHaveAttribute("datetime", payment.date);
  const cells = screen.getAllByRole("cell");
  expect(cells[3]).toHaveTextContent(I18N.EMPTY_CUSTOMER);
  expect(cells[4]).toHaveTextContent(I18N.EMPTY_CURRENCY);
  expect(cells[5]).toHaveTextContent(I18N.PAYMENT_STATUS.refunded);
});
