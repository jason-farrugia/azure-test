# Design

## Context

The checkout has no application or test harness. The API in #1 is a separate dependency; neither its local address nor its login response representation is present here. See proposal.md for motivation and specs/portal-authentication/spec.md for scenarios.

## Goals / Non-Goals

**Goals:** Use one definition of a current session for login, routing and HTTP requests. Keep the API contract isolated and exercise the browser flow independently of a running backend.

**Non-Goals:** No .NET scaffolding, server changes, client-side credential verification, refresh protocol, role checks or dashboard content.

## Decisions

1. **Separate browser application.** Generate a standalone Angular 21 CLI workspace in `portal/` with routing, reactive forms, `HttpClient` and the CLI test runner. Use a router outlet rather than embedding the login form in the shell so the dashboard can be empty. Inject one environment-configured absolute API origin (scheme, host and port) rather than hard-coding URLs or relying on a development proxy. Construct `/login` at the origin root.
2. **One login boundary.** Redirect `/` to `/login`. Submit only `{ username, password }` as JSON through a root authentication service. Match the HTTP response type and extraction logic to #1's actual content type and body, not a guessed `token` field or a search through arbitrary fields. Clear prior session state before submission and prevent overlapping submissions. Navigate to `/dashboard` only after session creation. On 403 show an inline invalid-credentials message; on other errors or invalid responses show a generic failure. Re-enable the form after either outcome and clear stale errors on retry.
3. **Tab-scoped session.** Use `sessionStorage` to survive reloads without the persistence of `localStorage`. Store only the JWT. On acceptance, restoration and every read, reject malformed compact JWTs, invalid header or payload encoding, missing signature or missing/non-finite numeric `exp`. Require `exp` in Unix seconds strictly later than now. Remove invalid entries. Schedule clearing at expiry and return an active dashboard to login; rechecking on access also covers delayed timers. Cancel the previous timer on session replacement. A functional `CanActivate` guard returns true or a login `UrlTree` before component activation, rather than redirecting after render. No role claim is needed.
4. **Explicit authenticated HTTP requests.** Use an opt-in `HttpContextToken` and functional interceptor rather than attaching credentials to every request. Resolve the request URL against the document base and compare parsed origins for equality, never string prefixes. Only clone a marked request with `Authorization: Bearer <JWT>` for the configured origin and a current session. Leave login, unmarked requests and unrelated or unparseable destinations untouched. Exercise this with test requests rather than adding a dashboard API call.
5. **Test at Angular boundaries.** Use `HttpTestingController` with the real interceptor, routed components via `RouterTestingHarness`, synthetic JWTs matching #1's response envelope and a controlled clock. This makes expiry and failure cases repeatable without seeded credentials. A separate local smoke test verifies the real wire contract.

## Risks / Trade-offs

- Browser storage is script-readable and mutable → never store passwords or log tokens. Decoding checks structure and freshness only; the API remains responsible for signature validation and authorization. The guard controls UI, not server access.
- A wrong origin, untrusted development certificate or missing CORS permission can prevent direct login → document the local origin and browser prerequisites, and verify with #1 before claiming integration. Do not mask failures with a mock fallback.
- Browser clock skew may end sessions early or late → use absolute expiry, test the exact boundary and leave server enforcement authoritative.
