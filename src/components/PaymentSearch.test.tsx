import "@testing-library/jest-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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
