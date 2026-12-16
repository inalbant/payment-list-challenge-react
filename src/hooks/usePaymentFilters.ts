import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { CURRENCIES } from "../constants";

const currencyParser = parseAsStringLiteral(CURRENCIES);

export function usePaymentFilters() {
  const [{ search, currency, page }, setParams] = useQueryStates(
    {
      search: parseAsString.withDefault(""),
      currency: currencyParser,
      page: parseAsInteger,
    },
    { history: "push" },
  );

  function applySearch(value: string) {
    if (value === search && page === null) return;
    void setParams({ search: value || null, page: null });
  }

  function applyCurrency(value: string) {
    void setParams({ currency: currencyParser.parse(value), page: null });
  }

  function clearFilters() {
    void setParams(null);
  }

  return {
    search: search.trim(),
    currency: currency ?? undefined,
    applySearch,
    applyCurrency,
    clearFilters,
  };
}
