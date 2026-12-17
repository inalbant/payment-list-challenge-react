import { format } from "date-fns";
import { DEFAULT_PAGE_SIZE } from "../constants";
import { I18N } from "../constants/i18n";
import type { PaymentRow } from "../types/payment";
import {
  PageJump, PaginationSkeleton, SkeletonBar, StatusBadge, Table, TableBodyWrapper, TableCell, TableHeader,
  TableHeaderRow, TableHeaderWrapper, TableRow, TableWrapper,
} from "./components";

const columns = [
  { label: I18N.TABLE_HEADER_PAYMENT_ID, width: "16%" },
  { label: I18N.TABLE_HEADER_DATE, width: "23%" },
  { label: I18N.TABLE_HEADER_AMOUNT, width: "13%" },
  { label: I18N.TABLE_HEADER_CUSTOMER, width: "19%" },
  { label: I18N.TABLE_HEADER_CURRENCY, width: "14%" },
  { label: I18N.TABLE_HEADER_STATUS, width: "15%" },
];

function PaymentHeaders() {
  return (
    <TableHeaderWrapper>
      <TableHeaderRow>
        {columns.map(({ label, width }) => (
          <TableHeader key={label} scope="col" style={{ width }}>{label}</TableHeader>
        ))}
      </TableHeaderRow>
    </TableHeaderWrapper>
  );
}

export function PaymentsTableSkeleton() {
  return (
    <div aria-hidden="true" inert>
      <TableWrapper>
        <Table>
          <PaymentHeaders />
          <TableBodyWrapper>
            {Array.from({ length: DEFAULT_PAGE_SIZE }, (_, index) => (
              <TableRow key={index}>
                {columns.map(({ label }) => (
                  <TableCell key={label}><SkeletonBar /></TableCell>
                ))}
              </TableRow>
            ))}
          </TableBodyWrapper>
        </Table>
      </TableWrapper>
      <PaginationSkeleton>
        <SkeletonBar />
        <PageJump as="div"><SkeletonBar /></PageJump>
      </PaginationSkeleton>
    </div>
  );
}

export function PaymentsTable({ payments }: { payments: PaymentRow[] }) {
  return (
    <TableWrapper tabIndex={0} role="group" aria-label={I18N.TABLE_SCROLL_LABEL}>
      <Table aria-label={I18N.PAGE_TITLE}>
        <PaymentHeaders />
        <TableBodyWrapper>
          {payments.map((payment) => (
            <TableRow key={payment.id}>
              <TableCell>{payment.id}</TableCell>
              <TableCell>
                <time dateTime={payment.date}>
                  {format(new Date(payment.date), "dd/MM/yyyy, HH:mm:ss")}
                </time>
              </TableCell>
              <TableCell>{payment.amount.toFixed(2)}</TableCell>
              <TableCell>{payment.customerName || I18N.EMPTY_CUSTOMER}</TableCell>
              <TableCell>{payment.currency || I18N.EMPTY_CURRENCY}</TableCell>
              <TableCell>
                <StatusBadge status={payment.status}>
                  {I18N.PAYMENT_STATUS[payment.status]}
                </StatusBadge>
              </TableCell>
            </TableRow>
          ))}
        </TableBodyWrapper>
      </Table>
    </TableWrapper>
  );
}
