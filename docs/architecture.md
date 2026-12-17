# Architecture and trade-offs

[Run the demo](../README.md#run-the-demo) · [Original API brief](../CHALLENGE.md) · [Diagnostics](observability.md)

## Follow one search

Open `/?search=pay_205&currency=USD&page=2`. Six payments match these filters. The server returns the final record, `pay_205_17`, with `total=6`, `page=2` and `pageSize=5`. The UI disables **Next** because the last page is `Math.ceil(6 / 5)`.

| Step | Code | Responsibility |
| --- | --- | --- |
| Edit | [PaymentSearch](../src/components/PaymentSearch.tsx) | Keep an unfinished payment ID local until form submission. |
| Apply | [usePaymentFilters](../src/hooks/usePaymentFilters.ts) | Read and write the submitted search, currency and page with nuqs. |
| Fetch | [usePayments](../src/hooks/usePayments.ts) | Select the TanStack Query cache entry and pass its parameters and cancellation signal to the client. |
| Validate | [getPayments](../src/api/getPayments.ts) | Request one page, check rendering-critical fields and report the outcome. |
| Display | [PaymentsPage](../src/components/PaymentsPage.tsx) | Choose loading, failure or results. The [table](../src/components/PaymentsTable.tsx) and [pagination controls](../src/components/PaymentPagination.tsx) receive data through props. |

The same URL produces the following logical query key and HTTP request. Optional fields with no value are omitted here.

```ts
["payments", { search: "pay_205", currency: "USD", page: 2, pageSize: 5 }]
```

```http
GET /api/payments?search=pay_205&currency=USD&page=2&pageSize=5
```

## Why split state three ways?

**The form owns the draft.** A user can type a new ID and change currency before pressing Search. The currency applies immediately to the last submitted ID. The draft survives that change. When Back or Forward changes the applied ID, the form resets the draft without remounting the input and losing focus.

**The URL owns applied filters.** nuqs updates a filter and clears the page in one operation. This avoids requesting page two of a new result set that may only have one page. Pushing history entries makes searches bookmarkable and reversible. The cost is that search terms appear in history and may reach infrastructure logs. A deployment that prohibits identifiers in URLs would need a different persistence strategy.

**TanStack Query owns responses.** The API client's normalisation function supplies the defaults for both the key and the request. An omitted page and explicit page one share a cache entry. Different currencies and pages have separate entries. Keeping a second copy of the rows in React state would require synchronising it on each navigation, cancellation and failure.

## Freshness and navigation

The 30-second freshness window lets users revisit a recent page without another request. After it expires, submitting the same search on page one, revisiting a page or focusing the window can trigger a background refresh. Repeated submissions share an in-flight request. Submitting from a later page returns to page one unless retrying a failure. There is no polling, so a continuously open page can show older statuses. A reload restores URL state and starts with an empty in-memory cache. The freshness window is a demo choice to revisit against product requirements.

For an uncached query, `isPending` can mean either fetching or waiting for connectivity. The skeleton and busy state use `isLoading` (pending and fetching). When `isPaused` is true, the page announces that it is waiting for a connection. TanStack Query resumes the request on reconnect. A paused background refresh can leave cached rows visible. If a refresh fails with a network or server error, the same page stays visible with a warning until a successful retry. Other failures, including a 401 or 404, hide the cached results.

Unconditional `keepPreviousData` could show USD records under a newly selected GBP filter. A decorative skeleton shares the table headers, column widths and default page size, and reserves room for pagination. The live region announces loading separately. Short pages, wrapped content and errors can still change the height. A stable results region currently receives keyboard focus during pagination.

The server filters before slicing the page. On multi-page results, enter a page number and press Enter or Go to request that page directly with the current filters. Its filtered total determines the last page, including when the last page is full. This assumes a stable ordering. If new payments frequently move records between pages, cursor pagination would reduce skipped or repeated records at the cost of simple numbered deep links and a changed API contract.

## API assumptions and limits

The [mock handler](../src/mocks/handlers.ts), [fixtures](../src/mocks/mockPaymentsData.ts) and [brief](../CHALLENGE.md) differ in a few places.

| Behaviour | Handling |
| --- | --- |
| The brief defaults to five rows, the handler to ten | Send `pageSize=5` explicitly. |
| The brief lists six currencies | Use all eight [project codes](../src/constants/index.ts), including JPY and CZK. Invalid URL codes are ignored. |
| The handler searches ID, status and currency by case-insensitive substring | Present the requested ID search. Partial matches are possible. The mock does not implement the brief's customer-name search. |
| A malformed page and a valid page beyond the last have different meanings | Invalid page values default to one. A valid out-of-range page with a positive total offers a jump to the last page. |
| Dates are strings and amounts are numbers | Display browser-local time and two decimal places as in the reference, including JPY. Confirm timezone, currency precision and amount units before using real data. |

[TypeScript interfaces](../src/types/payment.ts) describe the expected payload. The client treats JSON as unknown and validates all six display fields before caching. The endpoint must echo the requested page and size and return the exact number of rows implied by the filtered total. A partial last page and an empty page beyond the last are valid. A backend that caps page sizes or estimates totals would need a different check. It requires a nonblank string ID, a recognised status, a finite amount and a parseable date. Customer names must be strings and currencies must be supported codes when provided. Missing or null values for those two fields use fallback labels. Unused fields such as the address remain unchecked. A stricter external API contract could justify schema validation.

## Failures and observability

The [classifier](../src/api/paymentFailure.ts) translates transport errors into categories. The page maps these to [localised messages](../src/constants/i18n.ts). The mock uses 404 for no matches. A successful response with zero total shows a separate empty state. Axios has a ten-second timeout per attempt. This demo default bounds the wait once a request starts and should be tuned using service latency and user expectations. A timeout is a network failure. A query paused before dispatch has no request to time out. Automatic retries are disabled. Resubmitting the same failed search explicitly calls `refetch` because its key is unchanged. The [error boundary](../src/components/PaymentErrorBoundary.tsx) handles rendering exceptions separately.

The API client measures each completed attempt once. Cache hits and cancellations are excluded. Optional RUM uses custom actions and suppresses raw resource and error events. That sacrifices automatic stack traces and grouping to limit sensitive data exposure. See [diagnostics and privacy checks](observability.md) for what remains visible and how to validate a live deployment.

## How to verify the decisions

| Risk | Evidence |
| --- | --- |
| A dropdown option makes a currency assertion pass even when results are wrong | [Filter and pagination tests](../src/components/PaymentSearch.test.tsx) check table cells, request parameters, browser history and request counts. |
| A return visit fetches a fresh page again or records a false network event | [Query tests](../src/hooks/usePayments.test.tsx) count requests and telemetry while switching pages. |
| Bad data crashes formatting or an error prevents recovery | [API tests](../src/api/getPayments.test.ts) and [error scenarios](../src/components/PaymentErrors.test.tsx) exercise the HTTP client against MSW. |
| Removing a focused control strands keyboard users | [Keyboard and axe checks](../src/components/Accessibility.test.tsx) exercise Enter, Tab, clearing and pagination. JSDOM cannot verify visual contrast or screen reader announcements. |
| Diagnostics expose payment details or count an attempt twice | [Telemetry](../src/observability/telemetry.test.tsx) and [RUM tests](../src/observability/datadog.test.ts) check emitted fields and mocked SDK calls. Live ingestion remains unverified. |
| A production bundle loads HTML but cannot serve mock payments | The [container smoke test](../scripts/smoke-demo.mjs) runs Chromium and checks the service worker response, navigation, reload and recovery. |

The [supplied suite](../src/App.test.tsx) is unchanged from the starter. Both it and the additional filter tests use the real nuqs browser adapter in JSDOM. The filter tests also control TanStack Query’s online manager to verify zero offline requests and one request on reconnect. [Coverage](../vitest.config.ts) includes application startup and excludes tests, mocks and type declarations. The smoke test runs separately from Vitest coverage.
