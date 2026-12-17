import "@testing-library/jest-dom";
import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import axios from "axios";
import { http, HttpResponse } from "msw";
import { API_URL, DEFAULT_PAGE_SIZE } from "../constants";
import { NuqsAdapter } from "nuqs/adapters/react";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { I18N } from "../constants/i18n";
import { server } from "../mocks/node";
import { PaymentsPage } from "./PaymentsPage";

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const onRequest = vi.fn();

beforeAll(() => {
  server.listen({ onUnhandledRequest: "error" });
  server.events.on("request:start", onRequest);
});

afterEach(() => {
  cleanup();
  client.clear();
  server.resetHandlers();
  vi.restoreAllMocks();
  onlineManager.setOnline(true);
  onRequest.mockClear();
  window.history.replaceState(null, "", "/");
});

afterAll(() => {
  server.events.removeListener("request:start", onRequest);
  server.close();
});

function renderPage(url: string) {
  window.history.replaceState(null, "", url);
  render(
    <QueryClientProvider client={client}>
      <NuqsAdapter>
        <PaymentsPage />
      </NuqsAdapter>
    </QueryClientProvider>,
  );
  return screen.getByRole("searchbox", { name: I18N.SEARCH_LABEL });
}

it("reserves a full page while loading without exposing placeholder rows or controls", async () => {
  renderPage("/");
  const results = screen.getByRole("region", { name: I18N.PAGE_TITLE });
  expect(results).toHaveAttribute("aria-busy", "true");
  expect(screen.getByRole("status")).toHaveTextContent(I18N.LOADING_PAYMENTS);
  const skeleton = results.querySelector('[aria-hidden="true"][inert]');
  expect(skeleton).toBeVisible();
  expect(skeleton?.querySelectorAll("th")).toHaveLength(6);
  expect(skeleton?.querySelectorAll("tbody tr")).toHaveLength(DEFAULT_PAGE_SIZE);
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
  expect(screen.queryByRole("navigation")).not.toBeInTheDocument();

  await screen.findByRole("table");
  expect(skeleton).not.toBeInTheDocument();
  expect(results).toHaveAttribute("aria-busy", "false");
  expect(screen.getByRole("navigation")).toBeVisible();
});

it("pauses an offline search and fetches it once on reconnect", async () => {
  onlineManager.setOnline(false);
  renderPage("/?search=pay_134_1");
  expect(screen.getByRole("status")).toHaveTextContent(I18N.PAYMENTS_PAUSED);
  expect(screen.getByRole("region")).toHaveAttribute("aria-busy", "false");
  expect(screen.queryByText(I18N.LOADING_PAYMENTS)).not.toBeInTheDocument();
  expect(screen.queryByRole("table", { hidden: true })).not.toBeInTheDocument();
  expect(onRequest).not.toHaveBeenCalled();

  onlineManager.setOnline(true);
  await screen.findByText("pay_134_1");
  expect(onRequest).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(I18N.PAYMENTS_PAUSED)).not.toBeInTheDocument();
});

it("cancels a slow search and keeps the newer result when the old handler finishes", async () => {
  let release!: () => void;
  const blocked = new Promise<void>((resolve) => { release = resolve; });
  const get = vi.spyOn(axios, "get");
  const started = vi.fn();
  const finished = vi.fn();
  server.use(http.get(`*${API_URL}`, async () => {
    started();
    await blocked;
    finished();
    return HttpResponse.json({ payments: [], total: 0, page: 1, pageSize: 5 });
  }, { once: true }));

  const input = renderPage("/?search=slow");
  try {
    await waitFor(() => expect(started).toHaveBeenCalledOnce());
    fireEvent.change(input, { target: { value: "pay_134_2" } });
    fireEvent.submit(screen.getByRole("search"));
    await screen.findByText("pay_134_2");
    expect(get.mock.calls[0][1]?.signal?.aborted).toBe(true);
  } finally {
    release();
  }

  await waitFor(() => expect(finished).toHaveBeenCalledOnce());
  await waitFor(() => expect(window.location.search).toBe("?search=pay_134_2"));
  expect(screen.getByRole("cell", { name: "pay_134_2" })).toBeInTheDocument();
  expect(screen.queryByText(I18N.NO_PAYMENTS_FOUND)).not.toBeInTheDocument();
});

it("keeps typing local, submits a trimmed ID and clears back to cached results", async () => {
  const input = renderPage("/?view=list#results");
  await screen.findByText("pay_134_1");
  fireEvent.change(input, { target: { value: "  pay_205_1  " } });
  expect(window.location.search).toBe("?view=list");
  expect(onRequest).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(I18N.CLEAR_FILTERS)).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: I18N.SEARCH_BUTTON }));
  await screen.findByText("pay_205_1");
  expect(screen.queryByText("pay_134_1")).not.toBeInTheDocument();
  await waitFor(() => expect(window.location.search).toBe("?view=list&search=pay_205_1"));
  expect(window.location.hash).toBe("#results");

  fireEvent.click(screen.getByRole("button", { name: I18N.CLEAR_FILTERS }));
  await waitFor(() => expect(window.location.search).toBe("?view=list"));
  expect(input).toHaveValue("");
  expect(screen.getByText("pay_134_1")).toBeInTheDocument();
  expect(onRequest).toHaveBeenCalledTimes(2);
});

it("restores a bookmarked search and updates the draft and rows on navigation", async () => {
  const input = renderPage("/?search=pay_205_1");
  expect(input).toHaveValue("pay_205_1");
  await screen.findByText("pay_205_1");

  input.focus();
  fireEvent.change(input, { target: { value: "pay_456_4" } });
  fireEvent.submit(screen.getByRole("search"));
  await screen.findByText("pay_456_4");
  expect(input).toHaveFocus();
  await waitFor(() => expect(window.location.search).toBe("?search=pay_456_4"));

  fireEvent.change(input, { target: { value: "unsubmitted" } });
  window.history.back();
  await waitFor(() => expect(input).toHaveValue("pay_205_1"));
  await screen.findByText("pay_205_1");

  window.history.forward();
  await waitFor(() => expect(input).toHaveValue("pay_456_4"));
  await screen.findByText("pay_456_4");
  expect(screen.queryByText("pay_205_1")).not.toBeInTheDocument();
  expect(onRequest).toHaveBeenCalledTimes(2);
});

function currencySelect() {
  return screen.getByRole("combobox", { name: I18N.CURRENCY_FILTER_LABEL });
}

it("defaults to All and removes only the currency when All is reselected", async () => {
  renderPage("/?search=pay_134");
  await screen.findByText("pay_134_2");
  const select = currencySelect();
  expect(select).toHaveDisplayValue("All");
  fireEvent.change(select, { target: { value: "USD" } });
  await waitFor(() => expect(screen.getAllByRole("row")).toHaveLength(2));
  await waitFor(() => expect(window.location.search).toContain("currency=USD"));

  fireEvent.change(select, { target: { value: "" } });
  expect(select).toHaveDisplayValue("All");
  await screen.findByText("pay_134_2");
  await waitFor(() => expect(window.location.search).toBe("?search=pay_134"));
});

it("filters the submitted ID without applying draft edits and reuses the previous result", async () => {
  const input = renderPage("/?search=pay_134&view=list");
  await screen.findByText("pay_134_2");
  fireEvent.change(input, { target: { value: "pay_205" } });
  fireEvent.change(currencySelect(), { target: { value: "USD" } });

  await screen.findByRole("cell", { name: "USD" });
  await waitFor(() => expect(screen.getAllByRole("row")).toHaveLength(2));
  expect(screen.getByRole("cell", { name: "pay_134_1" })).toBeInTheDocument();
  expect(input).toHaveValue("pay_205");
  const request = new URL(onRequest.mock.calls[1][0].request.url);
  expect(Object.fromEntries(request.searchParams)).toEqual({
    search: "pay_134", currency: "USD", page: "1", pageSize: "5",
  });
  await waitFor(() => expect(window.location.search).toContain("currency=USD"));

  window.history.back();
  await waitFor(() => expect(currencySelect()).toHaveValue(""));
  expect(screen.getByRole("cell", { name: "pay_134_2" })).toBeInTheDocument();
  expect(onRequest).toHaveBeenCalledTimes(2);
});

it("restores currency from the URL, keeps it on submit and clears both filters", async () => {
  const input = renderPage("/?currency=ZAR&view=list");
  expect(currencySelect()).toHaveValue("ZAR");
  await screen.findByRole("cell", { name: "pay_205_9" });

  fireEvent.change(input, { target: { value: "pay_456" } });
  fireEvent.submit(screen.getByRole("search"));
  await screen.findByRole("cell", { name: "pay_456_11" });
  expect(screen.getAllByRole("row")).toHaveLength(2);
  expect(screen.getByRole("cell", { name: "ZAR" })).toBeInTheDocument();
  await waitFor(() => expect(window.location.search).toContain("search=pay_456"));

  fireEvent.click(screen.getByRole("button", { name: I18N.CLEAR_FILTERS }));
  await screen.findByText("pay_134_1");
  expect(input).toHaveValue("");
  expect(input).toHaveFocus();
  expect(currencySelect()).toHaveValue("");
  await waitFor(() => expect(window.location.search).toBe("?view=list"));
});

it("ignores unsupported currencies and clears a currency-only filter with a draft", async () => {
  const input = renderPage("/?currency=XYZ");
  await screen.findByText("pay_134_1");
  expect(currencySelect()).toHaveValue("");
  expect(new URL(onRequest.mock.calls[0][0].request.url).searchParams.has("currency")).toBe(false);

  fireEvent.change(currencySelect(), { target: { value: "CZK" } });
  await screen.findByRole("cell", { name: "pay_456_6" });
  fireEvent.change(input, { target: { value: "draft" } });
  fireEvent.click(screen.getByRole("button", { name: I18N.CLEAR_FILTERS }));
  expect(input).toHaveValue("");
  expect(currencySelect()).toHaveValue("");
  expect(currencySelect()).toHaveFocus();
  expect(screen.getByText("pay_134_1")).toBeInTheDocument();
  await waitFor(() => expect(window.location.search).toBe(""));
});

it("updates one live region across pages, searches and cached results", async () => {
  const input = renderPage("/?search=pay_205&currency=USD");
  const status = screen.getByRole("status");
  expect(status).toHaveTextContent(I18N.LOADING_PAYMENTS);
  await screen.findByText("pay_205_1");
  expect(status).toHaveTextContent("6 payments found. Page 1 of 2.");

  fireEvent.click(screen.getByRole("button", { name: I18N.NEXT_BUTTON }));
  await screen.findByText("pay_205_17");
  expect(status).toHaveTextContent("6 payments found. Page 2 of 2.");
  fireEvent.click(screen.getByRole("button", { name: I18N.PREVIOUS_BUTTON }));
  expect(status).toHaveTextContent("6 payments found. Page 1 of 2.");

  fireEvent.change(input, { target: { value: "pay_134_1" } });
  fireEvent.submit(screen.getByRole("search"));
  await screen.findByText("pay_134_1");
  expect(screen.getByRole("status")).toBe(status);
  expect(status).toHaveTextContent("1 payment found. Page 1 of 1.");
  expect(screen.getByText("Page 1 of 1")).toBeVisible();
  expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
  await waitFor(() => expect(window.location.search).toContain("pay_134_1"));
});

it("jumps directly to a filtered page and rejects invalid page numbers", async () => {
  renderPage("/?search=pay_456");
  await screen.findByText("Page 1 of 3");
  const input = screen.getByRole("spinbutton", { name: I18N.JUMP_TO_PAGE });
  const go = screen.getByRole("button", { name: I18N.GO_BUTTON });
  for (const value of ["", "0", "1.5", "4"]) {
    fireEvent.change(input, { target: { value } });
    expect(input).toBeInvalid();
    fireEvent.click(go);
  }
  expect(onRequest).toHaveBeenCalledTimes(1);

  fireEvent.change(input, { target: { value: "3" } });
  fireEvent.click(go);
  await screen.findByText("pay_456_15");
  expect(screen.getByText("Page 3 of 3")).toBeVisible();
  expect(screen.getByRole("region")).toHaveFocus();
  expect(screen.getByRole("button", { name: I18N.NEXT_BUTTON })).toBeDisabled();
  await waitFor(() => expect(window.location.search).toBe("?search=pay_456&page=3"));
  expect(onRequest).toHaveBeenCalledTimes(2);
  expect(new URL(onRequest.mock.calls[1][0].request.url).searchParams.get("page")).toBe("3");
});

it("pages through filtered results and returns to a fresh page without refetching", async () => {
  renderPage("/?search=pay_205&currency=USD");
  await screen.findByText("pay_205_1");
  fireEvent.click(screen.getByRole("button", { name: I18N.NEXT_BUTTON }));
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
  expect(screen.getByText(I18N.LOADING_PAYMENTS)).toBeInTheDocument();
  expect(screen.getByRole("table", { hidden: true })).toBeVisible();

  await screen.findByText("pay_205_17");
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  expect(screen.getAllByRole("row")).toHaveLength(2);
  expect(screen.getByRole("button", { name: I18N.NEXT_BUTTON })).toBeDisabled();
  const request = new URL(onRequest.mock.calls[1][0].request.url);
  expect(Object.fromEntries(request.searchParams)).toEqual({
    search: "pay_205", currency: "USD", page: "2", pageSize: "5",
  });
  await waitFor(() => expect(window.location.search).toContain("page=2"));

  fireEvent.click(screen.getByRole("button", { name: I18N.PREVIOUS_BUTTON }));
  expect(screen.getByText("pay_205_1")).toBeInTheDocument();
  await waitFor(() => expect(window.location.search).toBe("?search=pay_205&currency=USD"));
  expect(onRequest).toHaveBeenCalledTimes(2);
});

it.each(["0", "-1", "2.5", "2abc", "9007199254740992"])(
  "defaults invalid page %s to the first page",
  async (value) => {
    renderPage("/?page=" + value);
    await screen.findByText("pay_134_1");
    expect(new URL(onRequest.mock.calls[0][0].request.url).searchParams.get("page")).toBe("1");
  },
);

it("offers the last available page for an out-of-range bookmark", async () => {
  renderPage("/?search=pay_456&page=999");
  fireEvent.click(await screen.findByRole("button", { name: I18N.LAST_PAGE }));
  await screen.findByText("pay_456_15");
  expect(screen.getByText("Page 3 of 3")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: I18N.NEXT_BUTTON })).toBeDisabled();
  await waitFor(() => expect(window.location.search).toContain("page=3"));
});

it.each(["currency", "search"])("resets the page in the same request as a %s change", async (filter) => {
  const input = renderPage("/?page=2");
  await screen.findByText("pay_456_1");
  if (filter === "currency") {
    fireEvent.change(currencySelect(), { target: { value: "CZK" } });
  } else {
    fireEvent.change(input, { target: { value: "pay_456_6" } });
    fireEvent.submit(screen.getByRole("search"));
  }
  await screen.findByText("pay_456_6");
  expect(screen.getByRole("button", { name: I18N.PREVIOUS_BUTTON })).toBeDisabled();
  await waitFor(() => expect(window.location.search).not.toContain("page="));
  expect(onRequest).toHaveBeenCalledTimes(2);
});

it.each([503, "network"])("warns on a %s refresh failure and retries the same page", async (status) => {
  renderPage("/?search=pay_205&currency=USD&page=2");
  await screen.findByText("pay_205_17");
  vi.spyOn(console, "error").mockImplementation(() => {});
  server.use(http.get(`*${API_URL}`, () =>
    status === "network" ? HttpResponse.error() : new HttpResponse(null, { status: Number(status) }),
    { once: true },
  ));

  await act(async () => { await client.invalidateQueries(); });
  expect(await screen.findByRole("alert")).toHaveTextContent(I18N.REFRESH_FAILED);
  expect(screen.getByText("pay_205_17")).toBeInTheDocument();

  fireEvent.submit(screen.getByRole("search"));
  await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  expect(screen.getByText("pay_205_17")).toBeInTheDocument();
  expect(onRequest).toHaveBeenCalledTimes(3);
  expect(new URL(onRequest.mock.calls[2][0].request.url).searchParams.get("page")).toBe("2");
});

it.each([
  [401, I18N.UNAUTHORIZED],
  [404, I18N.PAYMENT_NOT_FOUND],
  [200, I18N.SOMETHING_WENT_WRONG],
] as const)("hides cached rows after an unusable refresh response (%s)", async (status, message) => {
  renderPage("/");
  await screen.findByText("pay_134_1");
  vi.spyOn(console, "error").mockImplementation(() => {});
  server.use(http.get(`*${API_URL}`, () => HttpResponse.json({}, { status })));

  await act(async () => { await client.invalidateQueries(); });
  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

it("refreshes a stale search once without changing the URL", async () => {
  const url = "/?search=pay_134_2";
  renderPage(url);
  await screen.findByText("pay_134_2");

  const [query] = client.getQueryCache().getAll();
  await act(async () => {
    client.setQueryData(query.queryKey, query.state.data, { updatedAt: Date.now() - 31_000 });
  });
  await waitFor(() => expect(query.isStale()).toBe(true));

  const form = screen.getByRole("search");
  fireEvent.submit(form);
  expect(screen.getByRole("table")).toBeVisible();
  expect(screen.getByRole("region")).toHaveAttribute("aria-busy", "false");
  fireEvent.submit(form);
  await waitFor(() => expect(query.isStale()).toBe(false));
  expect(onRequest).toHaveBeenCalledTimes(2);
  expect(window.location.search).toBe("?search=pay_134_2");
});

it("ignores duplicate submissions and removes a whitespace-only search", async () => {
  const input = renderPage("/?search=pay_134_2&currency=EUR");
  await screen.findByText("pay_134_2");
  fireEvent.submit(screen.getByRole("search"));
  expect(onRequest).toHaveBeenCalledTimes(1);
  fireEvent.change(input, { target: { value: "   " } });
  fireEvent.submit(screen.getByRole("search"));
  await waitFor(() => expect(window.location.search).toBe("?currency=EUR"));
  await waitFor(() => expect(screen.getAllByRole("row")).toHaveLength(6));
  expect(input).toHaveValue("");
  expect(onRequest).toHaveBeenCalledTimes(2);
});
