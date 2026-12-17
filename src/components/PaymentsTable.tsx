import { format } from "date-fns";
import { I18N } from "../constants/i18n";
import type { PaymentRow } from "../types/payment";
import {
  StatusBadge, Table, TableBodyWrapper, TableCell, TableHeader,
  TableHeaderRow, TableHeaderWrapper, TableRow, TableWrapper,
} from "./components";

const headers = [
  I18N.TABLE_HEADER_PAYMENT_ID,
  I18N.TABLE_HEADER_DATE,
  I18N.TABLE_HEADER_AMOUNT,
  I18N.TABLE_HEADER_CUSTOMER,
  I18N.TABLE_HEADER_CURRENCY,
  I18N.TABLE_HEADER_STATUS,
];

export function PaymentsTable({ payments }: { payments: PaymentRow[] }) {
  return (
    <TableWrapper tabIndex={0} role="group" aria-label={I18N.TABLE_SCROLL_LABEL}>
      <Table aria-label={I18N.PAGE_TITLE}>
        <TableHeaderWrapper>
          <TableHeaderRow>
            {headers.map((header) => (
              <TableHeader key={header} scope="col">{header}</TableHeader>
            ))}
          </TableHeaderRow>
        </TableHeaderWrapper>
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
