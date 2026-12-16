import axios from "axios";
import { API_URL } from "../constants";
import type { PaymentSearchParams, PaymentSearchResponse } from "../types/payment";

export async function getPayments(
  { search, currency, page = 1, pageSize = 5 }: PaymentSearchParams = {},
  signal?: AbortSignal,
): Promise<PaymentSearchResponse> {
  const { data } = await axios.get<PaymentSearchResponse>(API_URL, {
    params: { search, currency, page, pageSize },
    signal,
  });

  return data;
}
