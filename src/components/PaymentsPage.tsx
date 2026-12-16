import { classifyPaymentFailure, type PaymentFailure } from "../api/paymentFailure";
import { I18N } from "../constants/i18n";
import { usePaymentSearch } from "../hooks/usePaymentSearch";
import { PaymentSearch } from "./PaymentSearch";
import { usePayments } from "../hooks/usePayments";
import { Container, EmptyBox, ErrorBox, Spinner, Title } from "./components";
import { PaymentsTable } from "./PaymentsTable";

const errorMessages: Record<PaymentFailure, string> = {
  notFound: I18N.PAYMENT_NOT_FOUND,
  unauthorized: I18N.UNAUTHORIZED,
  server: I18N.INTERNAL_SERVER_ERROR,
  network: I18N.NETWORK_ERROR,
  unexpected: I18N.SOMETHING_WENT_WRONG,
};

export function PaymentsPage() {
  const { search, applySearch } = usePaymentSearch();
  const { data, isPending, error, refetch } = usePayments({ search });
  const failure = error && classifyPaymentFailure(error).kind;

  function handleSearch(value: string) {
    if (failure && value === search) {
      void refetch();
      return;
    }
    applySearch(value);
  }

  return (
    <Container>
      <Title>{I18N.PAGE_TITLE}</Title>
      <PaymentSearch search={search} onSearch={handleSearch} />
      {isPending && (
        <div role="status">
          <Spinner aria-hidden="true" />
          <span className="sr-only">{I18N.LOADING_PAYMENTS}</span>
        </div>
      )}
      {failure && <ErrorBox role="alert">{errorMessages[failure]}</ErrorBox>}
      {!failure && data && (data.payments.length > 0 ? (
        <PaymentsTable payments={data.payments} />
      ) : (
        <EmptyBox role="status">{I18N.NO_PAYMENTS_FOUND}</EmptyBox>
      ))}
    </Container>
  );
}
