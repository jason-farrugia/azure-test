---
type: guide
title: Run and test the Angular portal
description: Start the Angular 21 portal locally, connect it to the AcuityClubAccounting API and run unit or Chromium login tests.
tags: [angular, setup, testing, cors]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-29T17:49:24.235Z
sources:
  - id: openwiki-source-52fa829c96eb7cc695063155
    resource: repo://portal/angular.json
  - id: openwiki-source-b4a26ca0c8e1fa13c32f15d4
    resource: repo://portal/package.json
  - id: openwiki-source-30f2684dd5bff11b1b623419
    resource: repo://portal/README.md
  - id: openwiki-source-b4113caecaf8ad091290b132
    resource: repo://portal/src/environments/environment.development.ts
  - id: openwiki-source-9c8029be163280def00d8c29
    resource: repo://portal/src/environments/environment.ts
generated: { by: "copilot", at: "2026-12-29T17:49:24.235Z" }
---

# Run and test the Angular portal

Use Node.js 24 and npm 11. From the repository root run `cd portal` and `npm ci`. Run all remaining commands in `portal/`. Sign-in needs the separate API from #1.

## Choose how to host the portal

**Same origin (recommended for #1).** The API does not enable CORS by default. Run `npm run build` and serve `dist/portal/browser/` at the API origin. The production environment uses `window.location.origin`. Return `index.html` for GET navigation to `/`, `/login` and `/dashboard`, but route `POST /login` to the API. This lets a dashboard reload reach Angular without swallowing the login request.

**Angular development server.** Set `apiOrigin` in `src/environments/environment.development.ts` to the API’s scheme, host and port. `https://localhost:7001` is a placeholder. Run `npm start` and open http://localhost:4200/. There is no proxy. Trust the API certificate and configure the API host to allow the portal origin, OPTIONS preflight, JSON POST and the `Content-Type` and `Authorization` headers. For a separate production API, set `apiOrigin` in `src/environments/environment.ts` before building.

## Check login

A fresh visit should show the form. Opening `/dashboard` without a session should return to login. After successful sign-in the dashboard is intentionally blank. See [Portal login and dashboard access](authentication.md) for session and request handling.

Run `npm test -- --watch=false` for a single Angular test run. For the Chromium suite, use a disposable seeded API hosting the production build on the same origin. Set `PORTAL_ORIGIN` to that trusted origin without a trailing slash and supply `ACUITY_TEST_ADMIN_PASSWORD` through a test secret provider, never a portal environment file.

```sh
npx playwright install chromium --only-shell
npm run test:e2e
```

Both rejected logins and the successful retry use real requests. The suite simulates network and unusable-token failures and advances browser time to test expiry.
