import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { server } from "../mocks/node";
import type { PaymentSearchParams } from "../types/payment";
import { usePayments } from "./usePayments";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());

it("keeps pages separate and reuses a fresh first page", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const completed = vi.spyOn(console, "debug").mockImplementation(() => {});
  const onRequest = vi.fn();
  server.events.on("request:start", onRequest);

  const { result, rerender, unmount } = renderHook(
    (params: PaymentSearchParams) => usePayments(params),
    {
      initialProps: {},
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );

  try {
    await waitFor(() => expect(result.current.data?.page).toBe(1));
    const firstPage = result.current.data;

    rerender({ page: 2 });
    await waitFor(() => expect(result.current.data?.page).toBe(2));

    rerender({ page: 1, pageSize: 5 });
    expect(result.current.data).toEqual(firstPage);
    expect(result.current.isFetching).toBe(false);
    expect(onRequest).toHaveBeenCalledTimes(2);
    expect(completed).toHaveBeenCalledTimes(2);
  } finally {
    completed.mockRestore();
    server.events.removeListener("request:start", onRequest);
    unmount();
    client.clear();
  }
});
