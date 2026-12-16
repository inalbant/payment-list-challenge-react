import type { CURRENCIES } from "../constants";

export type Currency = (typeof CURRENCIES)[number];

export interface Payment {
  id: string;
  customerName?: string | null;
  customerAddress: string;
  amount: number;
  currency?: Currency | null;
  status: "completed" | "pending" | "failed" | "refunded";
  date: string;
  description: string;
  clientId?: string;
}

export interface PaymentSearchParams {
  search?: string;
  currency?: Currency;
  page?: number;
  pageSize?: number;
}

export interface PaymentSearchResponse {
  payments: Payment[];
  total: number;
  page: number;
  pageSize: number;
}
