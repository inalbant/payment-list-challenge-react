import axios from "axios";
import { API_URL } from "../constants";
import type { PaymentSearchParams, PaymentSearchResponse } from "../types/payment";

export function paymentParams(
  { search, currency, page = 1, pageSize = 5 }: PaymentSearchParams = {},
) {
  return { search: search || undefined, currency, page, pageSize };
}

export async function getPayments(
  params: PaymentSearchParams = {},
  signal?: AbortSignal,
): Promise<PaymentSearchResponse> {
  const { data } = await axios.get<PaymentSearchResponse>(API_URL, {
    params: paymentParams(params),
    signal,
  });

  return data;
}
