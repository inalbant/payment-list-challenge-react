import { useState } from "react";
import { I18N } from "../constants/i18n";
import { ClearButton, FilterRow, SearchButton, SearchInput } from "./components";

interface PaymentSearchProps {
  search: string;
  onSearch: (value: string) => void;
}

export function PaymentSearch({ search, onSearch }: PaymentSearchProps) {
  const [draft, setDraft] = useState(search);

  const [previousSearch, setPreviousSearch] = useState(search);

  // Reset edits on navigation without remounting the focused input.
  if (search !== previousSearch) {
    setPreviousSearch(search);
    setDraft(search);
  }

  function submit(value: string) {
    const trimmed = value.trim();
    setDraft(trimmed);
    onSearch(trimmed);
  }

  return (
    <FilterRow
      as="form"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        submit(draft);
      }}
    >
      <SearchInput
        type="search"
        aria-label={I18N.SEARCH_LABEL}
        placeholder={I18N.SEARCH_PLACEHOLDER}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <SearchButton type="submit">{I18N.SEARCH_BUTTON}</SearchButton>
      {search && (
        <ClearButton type="button" onClick={() => submit("")}>
          {I18N.CLEAR_FILTERS}
        </ClearButton>
      )}
    </FilterRow>
  );
}
