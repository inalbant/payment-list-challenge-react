import type { CURRENCIES, PAYMENT_STATUSES } from "../constants";

export type Currency = (typeof CURRENCIES)[number];

export interface Payment {
  id: string;
  customerName?: string | null;
  customerAddress: string;
  amount: number;
  currency?: Currency | null;
  status: (typeof PAYMENT_STATUSES)[number];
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

export type PaymentRow = Pick<Payment, "id" | "customerName" | "currency" | "amount" | "status" | "date">;

export interface PaymentSearchResponse {
  payments: PaymentRow[];
  total: number;
  page: number;
  pageSize: number;
}
