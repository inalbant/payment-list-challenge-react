import { I18N } from "../constants/i18n";
import { PaginationButton, PaginationRow } from "./components";

interface PaymentPaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

export function PaymentPagination({ page, totalPages, onChange }: PaymentPaginationProps) {
  return (
    <PaginationRow as="nav" aria-label={I18N.PAGINATION_LABEL}>
      {page > totalPages ? (
        <>
          <p role="status">{I18N.PAGE_OUT_OF_RANGE}</p>
          <PaginationButton type="button" onClick={() => onChange(totalPages)}>
            {I18N.LAST_PAGE}
          </PaginationButton>
        </>
      ) : (
        <>
          <PaginationButton
            type="button"
            disabled={page === 1}
            onClick={() => onChange(page - 1)}
          >
            {I18N.PREVIOUS_BUTTON}
          </PaginationButton>
          <p role="status">{I18N.PAGE_LABEL} {page}</p>
          <PaginationButton
            type="button"
            disabled={page === totalPages}
            onClick={() => onChange(page + 1)}
          >
            {I18N.NEXT_BUTTON}
          </PaginationButton>
        </>
      )}
    </PaginationRow>
  );
}
