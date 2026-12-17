import axios from "axios";
import { classifyPaymentFailure } from "./paymentFailure";
import { reportRequest } from "../observability/telemetry";
import { API_URL, CURRENCIES, PAYMENT_STATUSES } from "../constants";
import type { Payment, PaymentSearchParams, PaymentSearchResponse } from "../types/payment";

const REQUEST_TIMEOUT_MS = 10_000;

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
      timeout: REQUEST_TIMEOUT_MS,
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

function hasValidDisplayFields(payment: Payment) {
  return (
    typeof payment?.id === "string" && payment.id.trim() !== "" &&
    PAYMENT_STATUSES.includes(payment.status) &&
    (payment.customerName == null || typeof payment.customerName === "string") &&
    (payment.currency == null || CURRENCIES.includes(payment.currency)) &&
    Number.isFinite(payment.amount) &&
    typeof payment.date === "string" && !Number.isNaN(Date.parse(payment.date))
  );
}

function isInvalidResponse(data: PaymentSearchResponse) {
  return (
    !Array.isArray(data?.payments) ||
    !Number.isSafeInteger(data.total) || data.total < 0 ||
    !isPositiveInteger(data.page) ||
    !isPositiveInteger(data.pageSize) ||
    !data.payments.every(hasValidDisplayFields)
  );
}
