---
type: architecture
title: Portal login and dashboard access
description: How the Angular portal handles login responses, expires tab sessions and limits bearer headers to authenticated API calls.
tags: [angular, authentication, jwt, routing]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-29T17:49:24.235Z
sources:
  - id: openwiki-source-30db33ad12b288831a11ccdd
    resource: repo://portal/src/app/app.config.ts
  - id: openwiki-source-80eed12c057c2fc0232d1d90
    resource: repo://portal/src/app/app.routes.ts
  - id: openwiki-source-0b3eb7a8918a3476880e0715
    resource: repo://portal/src/app/authentication.ts
  - id: openwiki-source-766d13205f630ea8868d9000
    resource: repo://portal/src/app/bearer.ts
  - id: openwiki-source-0391ec99722dfad7b376ee49
    resource: repo://portal/src/app/dashboard.ts
  - id: openwiki-source-69f3c15190255dc6ba02bd11
    resource: repo://portal/src/app/login.ts
generated: { by: "copilot", at: "2026-12-29T17:49:24.235Z" }
---

# Portal login and dashboard access

## From form to dashboard

`/` redirects to `/login`. The reactive form requires both fields and blocks duplicate submissions while a request is pending. `Authentication.login()` clears the previous session before posting JSON with `username` and `password` to the configured origin’s `/login`, not `/api/login`.

The service reads `accessToken`, not `token`. It checks for three base64url-shaped segments, an `HS256` header and a finite `exp` in Unix seconds that is still in the future. These checks do not verify the signature; the API must do that. The service stores the JWT in the tab’s `sessionStorage` under `acuity.jwt` and rechecks it before the form navigates to `/dashboard`.

A 403 displays “Invalid username or password.” Other failures, including missing or unusable tokens, display “Sign-in failed. Please try again.” The form stays available for retry.

## Direct navigation and expiry

`requireSession` checks `currentToken()` before activating the blank dashboard, including on reload. It returns a redirect to `/login` if there is no current token. There is no role check. The service rechecks stored tokens on initialization and access, and schedules a timer so expiry also works without a new request. The dashboard listens for expiry and navigates back to login.

## Adding an authenticated request

Use Angular `HttpClient` and pass `context: new HttpContext().set(AUTHENTICATED, true)` in the request options. Import `AUTHENTICATED` from `portal/src/app/bearer.ts`. Without this opt-in the interceptor leaves the request unchanged.

The interceptor resolves relative URLs against the document base, not the API address. When hosting separately, use an absolute API URL. Only HTTP(S) requests matching the configured scheme, host and port, excluding `/login`, receive `Authorization: Bearer <JWT>` when the token is current. See [Run and test the Angular portal](quickstart.md) for origin configuration.
