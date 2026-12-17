import axios from "axios";
import { classifyPaymentFailure } from "./paymentFailure";
import { reportRequest } from "../observability/telemetry";
import { API_URL, CURRENCIES, DEFAULT_PAGE_SIZE, PAYMENT_STATUSES } from "../constants";
import type { PaymentRow, PaymentSearchParams, PaymentSearchResponse } from "../types/payment";

const REQUEST_TIMEOUT_MS = 10_000;

export function paymentParams(
  { search, currency, page = 1, pageSize = DEFAULT_PAGE_SIZE }: PaymentSearchParams = {},
) {
  return { search: search || undefined, currency, page, pageSize };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function getPayments(
  params: PaymentSearchParams = {},
  signal?: AbortSignal,
): Promise<PaymentSearchResponse> {
  const startedAt = performance.now();
  const request = paymentParams(params);
  let response;
  try {
    response = await axios.get<unknown>(API_URL, {
      params: request,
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
  if (!isValidResponse(data, request)) {
    reportRequest("invalidResponse", startedAt, status);
    throw new Error("Invalid payments response");
  }

  reportRequest(data.total === 0 ? "empty" : "success", startedAt, status);
  return data;
}

function hasValidDisplayFields(payment: unknown): payment is PaymentRow {
  return (
    isRecord(payment) &&
    typeof payment.id === "string" && payment.id.trim() !== "" &&
    PAYMENT_STATUSES.some(status => status === payment.status) &&
    (payment.customerName == null || typeof payment.customerName === "string") &&
    (payment.currency == null || CURRENCIES.some(code => code === payment.currency)) &&
    Number.isFinite(payment.amount) &&
    typeof payment.date === "string" && !Number.isNaN(Date.parse(payment.date))
  );
}

function isValidResponse(
  data: unknown,
  { page, pageSize }: ReturnType<typeof paymentParams>,
): data is PaymentSearchResponse {
  if (!isRecord(data) || !Array.isArray(data.payments)) return false;
  if (data.page !== page || data.pageSize !== pageSize) return false;
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(pageSize) || pageSize < 1) {
    return false;
  }

  const { total, payments } = data;
  if (typeof total !== "number" || !Number.isSafeInteger(total) || total < 0) return false;

  const remaining = Math.max(0, total - (page - 1) * pageSize);
  return payments.length === Math.min(pageSize, remaining) && payments.every(hasValidDisplayFields);
}
