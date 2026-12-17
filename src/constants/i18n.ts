export const I18N = {
  // App title
  APP_TITLE: "Checkout.com",
  
  // Page title
  PAGE_TITLE: "All payments",
  
  // Search and filter labels
  SEARCH_PLACEHOLDER: "Enter payment ID",
  SEARCH_LABEL: "Search payments",
  CURRENCY_FILTER_LABEL: "Filter by currency",
  
  // Filter options
  CURRENCIES_OPTION: "All",
  
  // Button text
  TRY_AGAIN: "Try again",
  SEARCH_BUTTON: "Search",
  CLEAR_FILTERS: "Clear Filters",
  
  TABLE_SCROLL_LABEL: "Scrollable payment table",

  // Table headers
  TABLE_HEADER_PAYMENT_ID: "Payment ID",
  TABLE_HEADER_DATE: "Date",
  TABLE_HEADER_AMOUNT: "Amount",
  TABLE_HEADER_CUSTOMER: "Customer",
  TABLE_HEADER_CURRENCY: "Currency",
  TABLE_HEADER_STATUS: "Status",
  
  // Pagination
  PREVIOUS_BUTTON: "◀ Previous",
  NEXT_BUTTON: "Next ▶",
  RESULTS_SUMMARY: (total: number, page: number, pages: number) =>
    `${total} ${total === 1 ? "payment" : "payments"} found. Page ${page} of ${pages}.`,
  PAGE_LABEL: (page: number, pages: number) => `Page ${page} of ${pages}`,
  JUMP_TO_PAGE: "Go to page",
  GO_BUTTON: "Go",
  PAGINATION_LABEL: "Payment pages",
  PAGE_OUT_OF_RANGE: "This page is beyond the available results.",
  LAST_PAGE: "Go to last page",
  
  PAYMENT_STATUS: {
    completed: "completed",
    pending: "pending",
    failed: "failed",
    refunded: "refunded",
  },

  // Messages
  LOADING_PAYMENTS: "Loading payments…",
  PAYMENTS_PAUSED: "You’re offline. Payments will load when you reconnect.",
  NO_PAYMENTS_FOUND: "No payments found.",
  PAYMENT_NOT_FOUND: "Payment not found.",
  INTERNAL_SERVER_ERROR: "Internal server error. Please try again later.",
  REFRESH_FAILED: "Could not refresh payments. These results may be out of date. Search again to retry.",
  NETWORK_ERROR: "Could not reach the payments service. Check your connection and try again.",
  UNAUTHORIZED: "Please sign in to view payments.",
  SOMETHING_WENT_WRONG: "Something went wrong!",
  
  // Fallback values
  EMPTY_CUSTOMER: "—",
  EMPTY_CURRENCY: "—",
} as const;
