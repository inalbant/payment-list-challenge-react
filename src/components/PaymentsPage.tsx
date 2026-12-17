import { useRef } from "react";
import { classifyPaymentFailure, type PaymentFailure } from "../api/paymentFailure";
import { I18N } from "../constants/i18n";
import { usePaymentFilters } from "../hooks/usePaymentFilters";
import { PaymentSearch } from "./PaymentSearch";
import { usePayments } from "../hooks/usePayments";
import { Container, ErrorBox, Spinner, Title } from "./components";
import { PaymentPagination } from "./PaymentPagination";
import { PaymentsTable } from "./PaymentsTable";

const errorMessages: Record<PaymentFailure, string> = {
  notFound: I18N.PAYMENT_NOT_FOUND,
  unauthorized: I18N.UNAUTHORIZED,
  server: I18N.INTERNAL_SERVER_ERROR,
  network: I18N.NETWORK_ERROR,
  unexpected: I18N.SOMETHING_WENT_WRONG,
};

export function PaymentsPage() {
  const results = useRef<HTMLElement>(null);
  const {
    search, currency, page, changePage, applySearch, applyCurrency, clearFilters,
  } = usePaymentFilters();
  const { data, isLoading, isPaused, isStale, error, refetch } = usePayments({
    search, currency, page,
  });
  const failure = error && classifyPaymentFailure(error).kind;
  const showCachedResults = data && (failure === "network" || failure === "server");

  function handleSearch(value: string) {
    if (value === search && (failure || page === 1)) {
      if (failure || isStale) void refetch({ cancelRefetch: false });
      return;
    }
    applySearch(value);
  }

  function handlePageChange(next: number) {
    results.current?.focus();
    changePage(next);
  }

  return (
    <Container>
      <Title>{I18N.PAGE_TITLE}</Title>
      <PaymentSearch
        search={search}
        currency={currency}
        onSearch={handleSearch}
        onCurrencyChange={applyCurrency}
        onClear={clearFilters}
      />
      <section ref={results} tabIndex={-1} aria-label={I18N.PAGE_TITLE} aria-busy={isLoading}>
        {isPaused && <p role="status">{I18N.PAYMENTS_PAUSED}</p>}
        {isLoading && (
          <div role="status">
            <Spinner aria-hidden="true" />
            <span className="sr-only">{I18N.LOADING_PAYMENTS}</span>
          </div>
        )}
        {failure && (
          <ErrorBox role="alert">
            {showCachedResults ? I18N.REFRESH_FAILED : errorMessages[failure]}
          </ErrorBox>
        )}
        {data && (!failure || showCachedResults) && (
          <>
            {data.payments.length > 0 && <PaymentsTable payments={data.payments} />}
            <PaymentPagination
              page={data.page}
              totalPages={Math.ceil(data.total / data.pageSize)}
              onChange={handlePageChange}
            />
          </>
        )}
      </section>
    </Container>
  );
}
