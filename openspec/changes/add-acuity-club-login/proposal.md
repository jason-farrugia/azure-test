# Proposal

## Why

AcuityClubAccounting needs a way to authenticate existing users and identify administrators without offering public registration. A seeded account lets a fresh installation exercise the full login flow.

## What Changes

- Introduce a .NET 10 ASP.NET Core API named `AcuityClubAccounting` with only `POST /login`.
- Authenticate against SQL Server and initialize the admin account with a securely hashed password.
- Issue a JWT on success, return 403 for rejected credentials and 400 for invalid login data.
- Exercise these outcomes and verify admin claims over HTTP against the running API and a real SQL Server instance.

## Capabilities

### New Capabilities

- `user-authentication`: Initial administrator access, credential validation and JWT issuance.

### Modified Capabilities

## Impact

Implementation is limited to the new API and its tests. The only controller is `AuthenticationController`. The deployment supplies a nonblank SQL Server connection string through runtime `appsettings.json`; no actual connection string, credentials or signing secrets belong in source control.

Assumptions: successful responses use a JSON `accessToken` field, the admin role is `admin`, and validation failures use HTTP 400. Repeating initialization preserves existing credentials.
