import { useRef, useState } from "react";
import { CURRENCIES } from "../constants";
import type { Currency } from "../types/payment";
import { I18N } from "../constants/i18n";
import { ClearButton, FilterField, FilterRow, SearchButton, SearchInput, Select } from "./components";

interface PaymentSearchProps {
  search: string;
  currency?: Currency;
  onCurrencyChange: (value: string) => void;
  onClear: () => void;
  onSearch: (value: string) => void;
}

export function PaymentSearch({
  search,
  currency,
  onSearch,
  onCurrencyChange,
  onClear,
}: PaymentSearchProps) {
  const input = useRef<HTMLInputElement>(null);
  const currencySelect = useRef<HTMLSelectElement>(null);
  const [draft, setDraft] = useState(search);
  const [previousSearch, setPreviousSearch] = useState(search);

  // Reset edits on navigation without remounting the focused input.
  if (search !== previousSearch) {
    setPreviousSearch(search);
    setDraft(search);
  }

  function submit() {
    const trimmed = draft.trim();
    setDraft(trimmed);
    onSearch(trimmed);
  }

  return (
    <FilterRow
      as="form"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <FilterField>
        <span>{I18N.SEARCH_LABEL}</span>
        <SearchInput
          ref={input}
          type="search"
          placeholder={I18N.SEARCH_PLACEHOLDER}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
      </FilterField>
      <SearchButton type="submit">{I18N.SEARCH_BUTTON}</SearchButton>
      <FilterField>
        <span>{I18N.CURRENCY_FILTER_LABEL}</span>
        <Select
          ref={currencySelect}
          value={currency ?? ""}
          onChange={(event) => onCurrencyChange(event.target.value)}
        >
          <option value="">{I18N.CURRENCIES_OPTION}</option>
          {CURRENCIES.map((code) => (
            <option key={code} value={code}>{code}</option>
          ))}
        </Select>
      </FilterField>
      {(search || currency) && (
        <ClearButton
          type="button"
          onClick={() => {
            setDraft("");
            onClear();
            const focusTarget = currency && !search ? currencySelect : input;
            focusTarget.current?.focus();
          }}
        >
          {I18N.CLEAR_FILTERS}
        </ClearButton>
      )}
    </FilterRow>
  );
}
