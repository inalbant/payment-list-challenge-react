import { classifyPaymentFailure } from "../api/paymentFailure";
import { API_URL } from "../constants";

export function reportPaymentFailure(error: unknown) {
  const { kind, status } = classifyPaymentFailure(error);
  if (kind === "notFound") return;

  // Both the query key and the Axios error can contain payment details.
  console.error("payments.fetch.failed", { endpoint: API_URL, kind, status });
}
