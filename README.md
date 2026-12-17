# Payment search

A React 19 and TypeScript dashboard for finding payments by ID and currency. It implements all eight steps in the [original Checkout.com challenge](CHALLENGE.md), including error recovery and server-side pagination.

## Run the demo

The demo uses synthetic payments through Mock Service Worker (MSW). No backend, credentials or Datadog account are required. Use synthetic IDs only. Submitted searches appear in browser history.

### With Docker

Run these commands from the repository root with Docker running.

```sh
docker build -t payment-search:demo .
docker run --rm -d --name payment-demo -p 127.0.0.1:8080:8080 payment-search:demo
```

Open [the payment list](http://127.0.0.1:8080/). Stop the container with `docker stop payment-demo`.

### With Node.js 24

```sh
npm ci
npm run dev
```

Open [the development server](http://localhost:3000/). For an optimised demo without Docker, run `npm run build:demo` followed by `npm run preview` and open the URL Vite prints.

**Build choice matters.** The standard `npm run build` excludes MSW and requires a real same-origin `GET /api/payments` service. Both builds write to `dist/`. See the [hosting guide](docs/hosting.md) for deployment and CI.

## Try the main flow

1. Enter `pay_205`, press Enter and select **USD**. The first page shows five matching payments.
2. Select **Next**. The only row on page two is `pay_205_17`. Reload the page to confirm the filters and page survive. You can also [open this result directly in Docker](http://127.0.0.1:8080/?search=pay_205&currency=USD&page=2).
3. Type `pay_134` without submitting. The current rows stay visible. Press Enter to apply the new ID while keeping USD and returning to page one.
4. Search for `pay_404` and then `pay_500` to compare a missing payment with a service failure. **Clear Filters** restores the list. Focus returns to the currency dropdown if currency was the only applied filter, or to the search input if a payment ID was applied.

## Verify the implementation

After `npm ci`, run the checks from the repository root.

| Command | What it checks |
| --- | --- |
| `npm run lint` | TypeScript, React hooks, effect usage and TanStack Query rules |
| `npm test` | All Vitest tests, including the supplied acceptance suite |
| `npm run test:coverage` | The same suite with an HTML report at `coverage/index.html` |
| `npm run build` | TypeScript compilation and the real API production bundle |

For the [Chromium smoke test](scripts/smoke-demo.mjs), start the Docker demo on port 8080, then run `npx playwright install --only-shell chromium` and `npm run smoke:demo`. This checks that a service worker actually serves payments in the packaged app.

## Review the code

- [Architecture and trade-offs](docs/architecture.md) follows a filtered request from the form to the API and explains cache freshness, pagination and failure handling.
- [Testing strategy](docs/architecture.md#how-to-verify-the-decisions) links the main risks to their regression tests and describes the remaining gaps.
- [Observability](docs/observability.md) covers request timing, safe event fields and optional Datadog RUM. External reporting is off by default.
- [Packaging and hosting](docs/hosting.md) covers the Docker image, static hosting requirements and [GitHub Actions](.github/workflows/ci.yml).
