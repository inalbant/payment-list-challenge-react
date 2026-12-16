# Payment search diagnostics

Run `npm run dev`, open the browser console and enable debug or verbose messages. The app writes local console events only. There is no remote collector, dashboard or alert service.

## Check a search

| Action | Expected event | Meaning |
| --- | --- | --- |
| Search for `pay_134_2` | `payments.fetch.completed` with `success` | The response passed the API client's checks. |
| Search for `pay_404` | `payments.fetch.completed` with `notFound` | The mock uses 404 for no matches. A successful response with total zero uses `empty`. |
| Search for `pay_500` | `payments.fetch.failed` with `server` | HTTP 5xx. Submitting again makes a new attempt. |
| Search for `401` | `payments.fetch.failed` with `unauthorized` | Track access failures separately from service availability. |

Other failure kinds are `network`, `invalidResponse` and `unexpected`. Requests served from a fresh cache and cancelled requests produce no event. A background refresh does count. Each retry is a separate attempt.

React reports `react.caught`, `react.uncaught` or `react.recoverable` through the root callbacks. The payments error boundary offers a retry for rendering failures. If the development mock worker cannot start, `mock.start.failed` is logged and search stays unavailable.

## What to monitor in a deployment

- Compare request volume with failure counts. For a service health signal, divide server, network and invalid-response failures by completed and failed attempts, excluding unauthorized attempts. Investigate unexpected failures separately.
- Compare median and 95th percentile `durationMs` by outcome. Timing starts before Axios and ends after validation or rejection. It includes network and client work, excludes rendering, and cannot isolate backend latency.
- Track render failures and unexpected changes in no-match rates separately. Establish a baseline with real traffic before setting alerts. Mock timings cannot predict production performance.

## Data handling

Request events contain only the fixed endpoint, outcome kind, numeric HTTP status when available, and elapsed milliseconds. App events use fixed names. Keep query keys, full URLs, headers, response bodies, customer details, amounts, raw errors and stack traces out of telemetry. The browser history, network inspector and infrastructure access logs can still contain search terms. Review URL redaction and disable automatic payload capture before connecting an external monitoring SDK.
