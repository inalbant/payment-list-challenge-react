import { I18N } from "../constants/i18n";
import { usePayments } from "../hooks/usePayments";
import { Container, EmptyBox, ErrorBox, Spinner, Title } from "./components";
import { PaymentsTable } from "./PaymentsTable";

export function PaymentsPage() {
  const { data, isPending, isError } = usePayments();

  return (
    <Container>
      <Title>{I18N.PAGE_TITLE}</Title>
      {isPending && (
        <div role="status">
          <Spinner aria-hidden="true" />
          <span className="sr-only">{I18N.LOADING_PAYMENTS}</span>
        </div>
      )}
      {isError && <ErrorBox role="alert">{I18N.SOMETHING_WENT_WRONG}</ErrorBox>}
      {data && (data.payments.length > 0 ? (
        <PaymentsTable payments={data.payments} />
      ) : (
        <EmptyBox role="status">{I18N.NO_PAYMENTS_FOUND}</EmptyBox>
      ))}
    </Container>
  );
}
