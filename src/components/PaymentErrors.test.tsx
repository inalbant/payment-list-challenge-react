import "@testing-library/jest-dom";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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
});

it("reports a server failure once without search or response data and retries on submit", async () => {
  server.use(http.get(`*${API_URL}`, () =>
    HttpResponse.json({ message: "Private customer details" }, { status: 503 }),
    { once: true },
  ));
  const log = openSearch("pay_134_2");
  expect(await screen.findByRole("alert")).toHaveTextContent(I18N.INTERNAL_SERVER_ERROR);
  expect(log.mock.calls).toEqual([
    ["payments.fetch.failed", { endpoint: API_URL, kind: "server", status: 503 }],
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
    endpoint: API_URL, kind: "network", status: undefined,
  });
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
