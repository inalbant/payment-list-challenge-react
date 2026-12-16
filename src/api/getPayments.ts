import axios from "axios";
import { classifyPaymentFailure } from "./paymentFailure";
import { reportRequest } from "../observability/telemetry";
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
  const startedAt = performance.now();
  let response;
  try {
    response = await axios.get<PaymentSearchResponse>(API_URL, {
      params: paymentParams(params),
      signal,
    });
  } catch (error) {
    if (!axios.isCancel(error)) {
      const { kind, status } = classifyPaymentFailure(error);
      reportRequest(kind, startedAt, status);
    }
    throw error;
  }

  const { data, status } = response;
  if (isInvalidResponse(data)) {
    reportRequest("invalidResponse", startedAt, status);
    throw new Error("Invalid payments response");
  }

  reportRequest(data.total === 0 ? "empty" : "success", startedAt, status);
  return data;
}

function isInvalidResponse(data: PaymentSearchResponse) {
  return (
    !Array.isArray(data?.payments) ||
    !Number.isSafeInteger(data.total) || data.total < 0 ||
    !isPositiveInteger(data.page) ||
    !isPositiveInteger(data.pageSize) ||
    data.payments.some(payment =>
      !Number.isFinite(payment?.amount) ||
      typeof payment.date !== "string" || Number.isNaN(Date.parse(payment.date))
    )
  );
}
