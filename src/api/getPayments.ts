import axios from "axios";
import { API_URL } from "../constants";
import type { PaymentSearchParams, PaymentSearchResponse } from "../types/payment";

export function paymentParams(
  { search, currency, page = 1, pageSize = 5 }: PaymentSearchParams = {},
) {
  return { search: search || undefined, currency, page, pageSize };
}

function isPositiveInteger(value: number) {
  return Number.isSafeInteger(value) && value > 0;
}

export async function getPayments(
  params: PaymentSearchParams = {},
  signal?: AbortSignal,
): Promise<PaymentSearchResponse> {
  const { data } = await axios.get<PaymentSearchResponse>(API_URL, {
    params: paymentParams(params),
    signal,
  });

  // Reject unusable responses before they enter the cache or reach formatters.
  if (
    !Array.isArray(data?.payments) ||
    !Number.isSafeInteger(data.total) || data.total < 0 ||
    !isPositiveInteger(data.page) ||
    !isPositiveInteger(data.pageSize) ||
    data.payments.some(payment =>
      !Number.isFinite(payment?.amount) ||
      typeof payment.date !== "string" || Number.isNaN(Date.parse(payment.date))
    )
  ) {
    throw new Error("Invalid payments response");
  }

  return data;
}
