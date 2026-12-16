import axios, { AxiosError } from "axios";

export type PaymentFailure =
  | "notFound"
  | "unauthorized"
  | "server"
  | "network"
  | "unexpected";

export function classifyPaymentFailure(error: unknown): {
  kind: PaymentFailure;
  status?: number;
} {
  if (!axios.isAxiosError(error)) return { kind: "unexpected" };

  const status = error.response?.status;
  if (status === 404) return { kind: "notFound", status };
  if (status === 401) return { kind: "unauthorized", status };
  if (status && status >= 500 && status < 600) return { kind: "server", status };

  if (
    error.code === AxiosError.ERR_NETWORK ||
    error.code === AxiosError.ECONNABORTED ||
    error.code === AxiosError.ETIMEDOUT
  ) {
    return { kind: "network" };
  }

  return { kind: "unexpected", status };
}
