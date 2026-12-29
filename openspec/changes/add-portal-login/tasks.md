# Tasks

## 1. Portal and API configuration

- [ ] 1.1 Generate a standalone Angular CLI 21 application in `portal/` with routing, npm lockfile and test runner, without nested Git initialization. Verify Angular 21 with `npx ng version` and run `npm run build` there.
- [ ] 1.2 Register `HttpClient` and an injectable API origin. Document Node/npm prerequisites, install, serve, build, test, origin configuration and local TLS/CORS requirements in `portal/README.md`. Verify the documented start command serves the app.

## 2. Authentication service

- [ ] 2.1 Confirm #1's `/login` success content type and body against its controller or published contract. Create a matching synthetic test fixture without real credentials or tokens; verify the fixture shape against #1 before implementing extraction.
- [ ] 2.2 Implement session storage, JWT structure and expiry checks, timer cancellation and expiry notification in the root service. With a controlled clock, test reload, invalid stored data, replacement and removal exactly at expiry.
- [ ] 2.3 Implement login with prior-session clearing and contract-specific parsing. Use HTTP tests to verify a JSON POST to the configured origin's `/login` with only `username` and `password`, and retention of the exact returned current JWT.
- [ ] 2.4 Test that 403, other HTTP failures, network errors and successes with missing, empty, malformed, undated or expired JWTs leave no current or stored session, even after a prior success.

## 3. Login and dashboard navigation

- [ ] 3.1 Replace starter content with a router outlet, redirect `/` to `/login` and add the reactive login form. Test that a fresh visit shows username, masked password and submit controls and that a pending submission cannot be duplicated.
- [ ] 3.2 Add the blank `/dashboard`, functional guard and active-session expiry redirect. Test direct entry without a session or with expired storage never activates the component, a current non-admin sees an empty view without Roles or Users, and expiry returns to login.
- [ ] 3.3 Wire form submission to the service. Test a seeded-admin-style success navigates to the dashboard, and 403 displays invalid credentials, keeps dashboard access blocked and allows successful retry without reloading.
- [ ] 3.4 Test generic error and retry availability on network errors, non-403 HTTP failures and unusable success bodies; assert the login route stays active and dashboard navigation remains denied.

## 4. API bearer scope

- [ ] 4.1 Register the opt-in functional interceptor with parsed origin comparison. Test that marked API calls carry the exact login JWT as `Authorization: Bearer <JWT>` and unmarked calls and login do not.
- [ ] 4.2 Test that marked requests omit the session header for absent or expired sessions, malformed URLs, unrelated origins, lookalike host prefixes and different schemes or ports.

## 5. Integration checks

- [ ] 5.1 From `portal/`, run `npm ci`, `npm run build` and `npm test -- --watch=false`; verify the build and full portal suite pass.
- [ ] 5.2 Run locally against #1 using the documented configuration. Verify fresh login, direct dashboard denial, 403 for unknown username and wrong password, then successful seeded administrator retry to a blank dashboard. Confirm the browser posts directly to `/login` without recording credentials or JWTs.
