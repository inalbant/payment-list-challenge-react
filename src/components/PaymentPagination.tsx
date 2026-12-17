import { I18N } from "../constants/i18n";
import { EmptyBox, PageJump, PaginationButton, PaginationRow } from "./components";

interface PaymentPaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

export function PaymentPagination({ page, totalPages, onChange }: PaymentPaginationProps) {
  if (totalPages === 0) return null;

  if (page > totalPages) {
    return (
      <EmptyBox>
        <PaginationButton type="button" onClick={() => onChange(totalPages)}>
          {I18N.LAST_PAGE}
        </PaginationButton>
      </EmptyBox>
    );
  }

  return (
    <PaginationRow as="nav" aria-label={I18N.PAGINATION_LABEL}>
      <PaginationButton type="button" disabled={page === 1} onClick={() => onChange(page - 1)}>
        {I18N.PREVIOUS_BUTTON}
      </PaginationButton>
      <p>{I18N.PAGE_LABEL(page, totalPages)}</p>
      <PaginationButton type="button" disabled={page === totalPages} onClick={() => onChange(page + 1)}>
        {I18N.NEXT_BUTTON}
      </PaginationButton>
      {totalPages > 1 && (
        <PageJump
          key={page}
          onSubmit={(event) => {
            event.preventDefault();
            const target = Number(new FormData(event.currentTarget).get("page"));
            if (target !== page) onChange(target);
          }}
        >
          <label>
            {I18N.JUMP_TO_PAGE}
            <input name="page" type="number" inputMode="numeric" min={1} max={totalPages} required />
          </label>
          <PaginationButton type="submit">{I18N.GO_BUTTON}</PaginationButton>
        </PageJump>
      )}
    </PaginationRow>
  );
}
