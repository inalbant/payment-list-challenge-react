import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { API_URL } from "../constants";
import { mockPayments134 } from "../mocks/mockPaymentsData";
import { server } from "../mocks/node";
import { getPayments } from "./getPayments";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("getPayments", () => {
  it("requests five payments on the first page by default", async () => {
    const result = await getPayments();

    expect(result).toMatchObject({ page: 1, pageSize: 5 });
    expect(result.payments).toHaveLength(5);
  });

  it("applies search and currency together before paginating", async () => {
    const result = await getPayments({
      search: "pay_456",
      currency: "USD",
      page: 2,
      pageSize: 1,
    });

    expect(result).toMatchObject({
      page: 2,
      pageSize: 1,
      total: 5,
      payments: [{ id: "pay_456_4", currency: "USD" }],
    });
  });

  it.each([
    ["pay_404", 404],
    ["pay_500", 500],
    ["401", 401],
  ] as const)("preserves the HTTP status for %s", async (search, status) => {
    await expect(getPayments({ search })).rejects.toMatchObject({
      response: { status },
    });
  });

  it.each([
    { page: 1, pageSize: 2, total: 4, rows: 2 },
    { page: 2, pageSize: 3, total: 4, rows: 1 },
    { page: 2, pageSize: 2, total: 5, rows: 3 },
    { page: 2, pageSize: 2, total: 3, rows: 2 },
    { page: 2, pageSize: 2, total: 4, rows: 0 },
    { page: 2, pageSize: 2, total: 2, rows: 1 },
  ])("rejects inconsistent pagination %j for page 2 of size 2", async ({ rows, ...metadata }) => {
    server.use(http.get(`*${API_URL}`, () => HttpResponse.json({
      ...metadata, payments: mockPayments134.slice(0, rows),
    })));
    await expect(getPayments({ page: 2, pageSize: 2 })).rejects.toThrow("Invalid payments response");
  });

  it("respects cancellation", async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(getPayments({}, controller.signal)).rejects.toMatchObject({
      code: "ERR_CANCELED",
    });
  });
});
