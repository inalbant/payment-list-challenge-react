import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";

export function usePaymentSearch() {
  const [{ search, page }, setParams] = useQueryStates(
    {
      search: parseAsString.withDefault(""),
      page: parseAsInteger,
    },
    { history: "push" },
  );

  function applySearch(value: string) {
    if (value === search && page === null) return;
    void setParams({ search: value || null, page: null });
  }

  return { search: search.trim(), applySearch };
}
