# AcuityClubAccounting portal

Use Node.js 24 and npm 11. Run these commands from `portal/`:

```sh
npm ci
npm start
```

Open http://localhost:4200/. For development set `apiOrigin` in
`src/environments/environment.development.ts` to the API's actual listening
origin (scheme, host and port only). `https://localhost:7001` is an example.
Production builds use the portal origin by default; set `apiOrigin` in
`src/environments/environment.ts` before building for a separate API origin.

The API in #1 does not enable CORS by default. For same-origin operation,
serve `dist/portal/browser/` at the API origin after `npm run build`. Serve
`index.html` for GET requests to `/`, `/login` and `/dashboard`, leaving
`POST /login` to the API.

For separate origins (including `npm start`), the browser must trust the
API's HTTPS certificate. Configure the API host to
allow the portal origin via CORS, including OPTIONS preflight for JSON POST
requests to `/login` and the Content-Type and Authorization headers. There
is no development proxy. Never put credentials in environment files.

```sh
npm run build
npm test -- --watch=false
```

### Login E2E tests

Run against a disposable, seeded #1 API serving the production build on the
same origin as described above. Set `PORTAL_ORIGIN` to that trusted origin
(without a trailing slash) and supply `ACUITY_TEST_ADMIN_PASSWORD` through
your test secret provider. Use HTTPS with a trusted certificate or isolated
loopback for local testing. From `portal/` after `npm ci`:

```sh
npx playwright install chromium --only-shell
npm run test:e2e
```

Chromium submits real `POST /login` requests for both 403 cases and the
successful retry. Only the network failure and unusable JWT cases intercept
requests. The expiry check advances browser time, not the API clock.
