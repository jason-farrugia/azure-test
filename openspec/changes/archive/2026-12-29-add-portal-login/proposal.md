# Proposal

## Why

AcuityClubAccounting needs a browser entry point where users can sign in through the API from #1. The dashboard must remain inaccessible without a current session, even when opened by URL.

## What Changes

- Add a separate Angular 21 portal that builds and runs locally with a configurable API address.
- Show a username and password form, submit credentials to `/login`, and allow retry after rejection. Only a successful response with a usable JWT opens a session.
- Open a blank dashboard for any authenticated user and redirect unauthenticated visitors to login before showing it.
- Send the session JWT only on authenticated requests to the configured API.
- Cover login success and failure, dashboard protection and bearer header scope with automated portal tests.

## Capabilities

### New Capabilities

- `portal-authentication`: Portal sign-in, session lifetime, dashboard access and authenticated API requests.

### Modified Capabilities

## Impact

The portal depends on #1 for the seeded administrator and the actual JWT response format. That contract is absent from this checkout, so no `token` property is assumed. Credential checks, storage, token issuance, endpoints and backend tests remain with #1. Roles and Users features and administrator restrictions belong to #3 and #4.
