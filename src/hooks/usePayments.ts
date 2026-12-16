import { useQuery } from "@tanstack/react-query";
import { getPayments, paymentParams } from "../api/getPayments";
import type { PaymentSearchParams } from "../types/payment";

export function usePayments(params: PaymentSearchParams = {}) {
  return useQuery({
    queryKey: ["payments", paymentParams(params)] as const,
    queryFn: ({ queryKey, signal }) => getPayments(queryKey[1], signal),
    staleTime: 30_000,
  });
}
