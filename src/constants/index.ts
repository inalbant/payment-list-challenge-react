export const DEFAULT_PAGE_SIZE = 5;
export const API_URL = "/api/payments";
export const PAYMENT_STATUSES = ["completed", "pending", "failed", "refunded"] as const;

export const CURRENCIES = [
  "USD", "EUR", "GBP", "AUD", "CAD", "ZAR", "JPY", "CZK"
] as const;
