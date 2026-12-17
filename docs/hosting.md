# Running and hosting payment search

## Standalone reviewer demo

From the repository root with Docker running, build and start the demo.

```sh
docker build -t payment-search:demo .
docker run --rm -d --name payment-demo -p 127.0.0.1:8080:8080 payment-search:demo
```

Open [the demo](http://127.0.0.1:8080/). Try [filtered page two](http://127.0.0.1:8080/?search=pay_205&currency=USD&page=2) and refresh it. Search for `pay_500` to check recovery with **Clear Filters**. Stop the container with `docker stop payment-demo`.

The Node 24 build stage installs the locked dependencies with `npm ci` and compiles the demo. The runtime serves the static output through unprivileged Nginx on port 8080. The Docker build context excludes local environment files, Git history and host dependencies. The image uses synthetic fixtures and has Datadog disabled.

## Choose a build

| Command | Payments source | How to run |
| --- | --- | --- |
| `npm run dev` | MSW in the browser | Vite on port 3000 |
| `npm run build:demo` | MSW in the browser | Serve `dist/` or run `npm run preview` for a local check |
| `npm run build` | Same-origin `GET /api/payments` | Serve `dist/` and route the endpoint to a real backend |

For local npm commands use Node 24 and run `npm ci` first. Both builds replace `dist/`. The demo uses an optimised Vite build with mode `demo`. It awaits service worker startup before rendering the app. Startup failures show an error and prevent the first search from reaching an unintended endpoint. The standard build omits the worker and mock data.

## Hosting requirements

- Serve from the origin root. Use HTTPS outside localhost or loopback so the browser can register the service worker. Give the demo its own origin, separate from real payments.
- For a hosted demo, deploy the demo image behind TLS or upload the demo build to an HTTPS static host. Serve `/mockServiceWorker.js` as JavaScript. A direct curl request to the demo's `/api/payments` returns 404 because only the browser intercepts that path.
- For a real deployment, route `/api/payments` at the same origin to an authenticated payments service. This repository does not include that service. Avoid a catch-all HTML fallback for API errors. The UI uses query parameters on the root path.
- Revalidate HTML and the worker. Cache hashed assets under `/assets/` for one year. The demo disables Nginx access logging to avoid recording payment searches. Review upstream proxy logs separately.
- Vite embeds public environment values at build time. Passing environment variables to a running Nginx container does not rewrite the bundle. See [observability](observability.md) for the optional browser monitoring setup.

## Verification

[CI](../.github/workflows/ci.yml) runs on pushes and pull requests with read-only repository permissions. It installs from the lockfile, runs lint and coverage, checks the real API build for a leaked worker or fixture, and builds and tests the Docker demo. It does not publish an image or deploy a site.

With the demo running locally on port 8080, run these checks from the repository root.

```sh
curl --fail http://127.0.0.1:8080/healthz
npm ci
npx playwright install --only-shell chromium
npm run smoke:demo
```

The health check verifies that Nginx responds. The Chromium test separately checks that a service worker answered the payments request, five rows appeared, pagination survived reload, and the app recovered from a simulated server error and an offline search. A fresh browser context then rejects worker registration. The test expects a startup event, a visible alert, no search box and zero payments requests.
