import styled from "styled-components";

export const Container = styled.div`
  width: 100%;
  max-width: 72rem;
  margin: 0 auto;
  padding: 2.5rem 1rem;
`;

export const Title = styled.h2`
  font-size: 1.5rem;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 1.5rem;
`;

export const FilterRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-bottom: 1rem;

  @media (min-width: 768px) {
    flex-direction: row;
    align-items: flex-end;

    > button {
      white-space: nowrap;
    }
  }
`;

export const FilterField = styled.label`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;

  > span {
    font-size: 0.875rem;
    font-weight: 600;
    color: #374151;
  }

  @media (min-width: 768px) {
    flex-shrink: 0;

    &:first-child {
      flex: 0 1 50%;
    }
  }
`;

export const SearchInput = styled.input`
  width: 100%;
  padding: 0.5rem 1rem;
  border: 1px solid #6b7280;
  border-radius: 0.375rem;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);

  &:focus {
    border-color: rgb(61, 70, 83);
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.4);
  }
`;

export const Select = styled.select`
  appearance: none;
  padding: 0.5rem 2.5rem 0.5rem 0.875rem;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E%3Cpath d='m3 6 5 5 5-5' fill='none' stroke='%23475569' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.75rem center;
  border: 1px solid #6b7280;
  border-radius: 0.375rem;
  background-color: white;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  cursor: pointer;

  &:focus {
    border-color: rgb(61, 70, 83);
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.4);
  }

  @media (min-width: 768px) {
    min-width: 9rem;
  }

  @media (forced-colors: active) {
    appearance: auto;
    background-image: none;
    padding-right: 0.5rem;
  }
`;

export const SearchButton = styled.button`
  padding: 0.5rem 1rem;
  background-color: rgb(61, 108, 209);
  color: white;
  border-radius: 0.375rem;
  transition: background-color 0.2s ease;

  &:hover {
    background-color: rgb(33, 65, 154);
  }
`;

export const ClearButton = styled.button`
  padding: 0.5rem 1rem;
  background-color: #6b7280;
  color: white;
  border-radius: 0.375rem;
  transition: background-color 0.2s ease;

  &:hover {
    background-color: #4b5563;
  }
`;

export const TableWrapper = styled.div`
  overflow-x: auto;
  border: 1px solid #e5e7eb;
  border-radius: 0.375rem;
  background-color: white;
  margin-top: 1.5rem;
`;

export const Table = styled.table`
  width: 100%;
  min-width: 54rem;
  table-layout: fixed;
  overflow-wrap: anywhere;
  text-align: left;
`;

export const TableHeader = styled.th`
  padding: 1rem;
  font-weight: 600;
  background-color: #f3f4f6;
`;

export const TableRow = styled.tr`
  transition: background-color 0.2s ease;

  &:hover {
    background-color: #f1f5f9;
  }
`;

export const TableCell = styled.td`
  padding: 1rem;
  font-size: 0.875rem;
  color: #4b5563;
`;

export const StatusBadge = styled.span<{ status: string }>`
  padding: 0.25rem 0.75rem;
  border-radius: 0.375rem;
  font-size: 0.75rem;
  font-weight: 600;

  ${(props) =>
    props.status === "completed"
      ? `background-color: #d1fae5; color: #166534;`
      : props.status === "pending"
      ? `background-color: #fef3c7; color: #92400e;`
      : `background-color: #fee2e2; color: #b91c1c;`}
`;

export const SkeletonBar = styled.span`
  display: block;
  height: 0.875rem;
  width: 80%;
  border-radius: 0.25rem;
  background-color: #e2e8f0;

  tr:nth-child(even) td:nth-child(odd) & { width: 65%; }
  td:last-child & { height: 1.5em; border-radius: 0.375rem; }

  @media (prefers-reduced-motion: no-preference) {
    animation: payment-pulse 1.5s ease-in-out infinite;
  }

  @keyframes payment-pulse {
    50% { opacity: 0.5; }
  }
`;

export const ErrorBox = styled.div`
  padding: 1rem;
  margin-bottom: 1rem;
  color: #b91c1c;
  background-color: #fee2e2;
  border-radius: 0.375rem;
`;

export const EmptyBox = styled.div`
  color: #4b5563;
  text-align: center;
  background-color: #f9fafb;
  padding: 1rem;
  border-radius: 0.375rem;
`;

export const PaginationRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  justify-content: center;
  padding: 0.75rem 0;
  border-top: 1px solid #e5e7eb;
  font-size: 0.875rem;
  color: #374151;
`;

export const PageJump = styled.form`
  display: flex;
  align-items: center;
  gap: 0.5rem;

  input {
    width: 4.5rem;
    margin-left: 0.5rem;
    padding: 0.25rem 0.5rem;
    border: 1px solid #6b7280;
    border-radius: 0.375rem;
  }

  @media (max-width: 559px) {
    flex-basis: 100%;
    justify-content: center;
  }

  @media (min-width: 640px) {
    margin-left: auto;
  }
`;

export const PaginationSkeleton = styled(PaginationRow)`
  span {
    width: 12rem;
    height: calc(1.5em + 0.5rem + 2px);
  }

  & > span { width: 16rem; }
`;

export const PaginationButton = styled.button`
  padding: 0.25rem 0.75rem;
  border: 1px solid #6b7280;
  border-radius: 0.375rem;
  transition: background-color 0.2s ease;

  @media (max-width: 399px) {
    padding-inline: 0.375rem;
  }

  &:hover:not(:disabled) {
    background-color: #f3f4f6;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

export const TableHeaderWrapper = styled.thead`
  background-color: #f9fafb; /* Slightly darker background to differentiate the header */
`;

export const TableHeaderRow = styled.tr`
  border-bottom: 2px solid #e5e7eb;
`;

export const TableBodyWrapper = styled.tbody`
  background-color: white;
`;
