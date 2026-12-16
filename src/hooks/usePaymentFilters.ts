import { createParser, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { CURRENCIES } from "../constants";

const currencyParser = parseAsStringLiteral(CURRENCIES);

const pageParser = createParser({
  parse(value) {
    const page = Number(value);
    return /^[1-9]\d*$/.test(value) && Number.isSafeInteger(page) ? page : null;
  },
  serialize: String,
}).withDefault(1);

export function usePaymentFilters() {
  const [{ search, currency, page }, setParams] = useQueryStates(
    {
      search: parseAsString.withDefault(""),
      currency: currencyParser,
      page: pageParser,
    },
    { history: "push" },
  );

  function applySearch(value: string) {
    if (value === search && page === 1) return;
    void setParams({ search: value || null, page: null });
  }

  function applyCurrency(value: string) {
    void setParams({ currency: currencyParser.parse(value), page: null });
  }

  function changePage(nextPage: number) {
    void setParams({ page: nextPage });
  }

  function clearFilters() {
    void setParams(null);
  }

  return {
    search: search.trim(),
    currency: currency ?? undefined,
    page,
    changePage,
    applySearch,
    applyCurrency,
    clearFilters,
  };
}
