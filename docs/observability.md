# Payment search diagnostics

Run `npm run dev`, open the browser console and enable debug or verbose messages. The default build writes local console events only. Optional Datadog Browser RUM can forward a smaller set of events. No live account, dashboard or alerts are provisioned.

## Check a search

| Action | Expected event | Meaning |
| --- | --- | --- |
| Search for `pay_134_2` | `payments.fetch.completed` with `success` | The response passed the API client's checks. |
| Search for `pay_404` | `payments.fetch.completed` with `notFound` | The mock uses 404 for no matches. A successful response with total zero uses `empty`. |
| Search for `pay_500` | `payments.fetch.failed` with `server` | HTTP 5xx. Submitting again makes a new attempt. |
| Search for `401` | `payments.fetch.failed` with `unauthorized` | Track access failures separately from service availability. |

Other failure kinds are `network`, `invalidResponse` and `unexpected`. Timeouts count as network failures. Requests served from a fresh cache, cancelled requests and queries paused before dispatch produce no request event. A background refresh does count. Each retry is a separate attempt.

React reports `react.caught`, `react.uncaught` or `react.recoverable` through the root callbacks. The payments error boundary offers a retry for rendering failures. If the development mock worker cannot start, `mock.start.failed` is logged and search stays unavailable.

## What to monitor in a deployment

- Compare request volume with failure counts. For a service health signal, divide server, network and invalid-response failures by completed and failed attempts, excluding unauthorized attempts. Investigate unexpected failures separately.
- Compare median and 95th percentile `durationMs` by outcome. Timing starts before Axios and ends after validation or rejection. It includes network and client work, excludes rendering, and cannot isolate backend latency.
- Track render failures and unexpected changes in no-match rates separately. Establish a baseline with real traffic before setting alerts. Mock timings cannot predict production performance.

## Data handling

Request events contain only the fixed endpoint, outcome kind, numeric HTTP status when available, and elapsed milliseconds. App events use fixed names. Keep query keys, full URLs, headers, response bodies, customer details, amounts, raw errors and stack traces out of telemetry. The browser history, network inspector and infrastructure access logs can still contain search terms. Review infrastructure URL redaction separately.

## Optional Datadog Browser RUM

The default setup needs no account. To test in an approved environment, copy the settings from [the example](../.env.example) into an ignored `.env.local`. Set the application ID and **browser client token** for a RUM application, its matching intake site, the environment and the release version. Use only non-sensitive deployment labels. Set `VITE_DATADOG_ENABLED=true` and restart Vite or rebuild. All Vite client settings are public. Never use API or application keys here.

The example site is EU. The adapter also accepts US1, US3, US5, AP1 and AP2. A missing ID, missing token or unsupported site leaves the SDK off. Initialisation runs once outside React rendering. Requests can proceed during the dynamic import. The adapter queues reporting behind that import and catches exceptions without retrying the underlying payment request. Early browser performance events may be missed during loading.

### How to count events

| Datadog signal | Interpretation |
| --- | --- |
| Custom action `payments.fetch` | Count these actions for request attempts. Group by `context.kind` or `context.status`. Use `context.durationMs` for latency percentiles. |
| Custom actions `react.caught`, `react.uncaught`, `react.recoverable`, `mock.start.failed` | Count each separately. They have no app-supplied context. |
| Views and long tasks | Check page performance and responsiveness. All searches share the view name `Payments`. |

Do not sum console events, automatic SDK error counters or resource counts with these actions. Automatic resources and interactions are disabled. The adapter rejects raw errors, so custom actions are the source for app failures. This gives up automatic stack traces and Error Tracking grouping. No browser logs SDK is configured.

### Privacy checks before live use

- The SDK samples all enabled sessions for this demo, uses in-memory session storage and disables anonymous user tracking, replay and SDK telemetry. It can still transmit session identifiers, browser metadata, timing and the page origin. Review consent, region, retention, sampling cost and access controls before enabling.
- The [beforeSend hook](https://docs.datadoghq.com/real_user_monitoring/guide/enrich-and-control-rum-data/) rewrites the view to the origin root and clears the referrer, largest-contentful-paint resource URL and long-task script URLs and invokers. It rebuilds custom context using only a recognised outcome, non-negative duration and optional numeric HTTP status. It drops unrecognised actions. The SDK controls other built-in fields, including DOM selectors. Keep identifiers out of DOM IDs, classes and deployment labels.
- Run `npm test -- src/observability` for synthetic payload and mocked SDK tests. In an approved staging account using synthetic data, verify outgoing batches and the resulting events after SDK upgrades. Search for a unique test ID, confirm it is absent from all payloads and referrers, and check one action per completed attempt. Check that a cancelled request and a fresh cache hit add none. Do not use real payment data for this verification.
