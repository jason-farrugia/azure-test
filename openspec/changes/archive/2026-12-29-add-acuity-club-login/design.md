# Design

## Context

There is no existing .NET solution, schema or test harness. See `proposal.md` for motivation and `specs/user-authentication/spec.md` for the HTTP and persistence contracts. The installed SDKs include 10.0.405 and 11.0.101; the requested target is .NET 10.

## Goals / Non-Goals

**Goals:** Keep the user model independent of persistence, initialize the selected database before serving requests, and verify the production HTTP pipeline and signing behavior without test-only routes.

**Non-Goals:** No general identity platform, token consumption, refresh flow, account management, separate data project or changes to repository-wide build settings.

## Decisions

1. **Solution boundary.** Put `AcuityClubAccounting.slnx` and all implementation files under `AcuityClubAccounting/`. Pin the latest stable 10.0 SDK with `latestFeature` rather than inheriting SDK 11 defaults. Share `net10.0`, nullable analysis, implicit usings, build-time style enforcement, warnings as errors and central package versions. The Web SDK project `src/AcuityClubAccounting` references the standard `src/AcuityClubAccounting.Domain` library. Use its `BaseEntity` for `Entities/User` without auditing. Keep the prescribed base types, helpers and interfaces in Domain with only Ardalis.GuardClauses. Unlike putting EF attributes on User, API-side fluent mapping keeps SQL dependencies out of Domain. Keep tests in `tests/AcuityClubAccounting.E2E.Tests`.

2. **Runtime configuration.** Provision an ignored, access-restricted `appsettings.json` at the API content root. Read `ConnectionStrings:DefaultConnection` through ASP.NET Core configuration and reject missing or blank values before connecting. Supply `Jwt:SigningKey` (base64 encoding of at least 32 random bytes) and the request-defined `Seed:AdminPassword` through a secret provider, including environment variables for local runs. Validate the key at startup; require the seed input only when inserting admin. Document key names rather than committing credentials, a usable connection string or empty defaults. No fallback database.

3. **Persistence and initialization.** Use EF Core 10 SQL Server with a scoped context, a `Users` mapping and an initial migration rather than `EnsureCreated`, so schema changes are tracked. Map the inherited key and row version, a unique bounded username, required password hash and role. Use EF's migration-locked `UseSeeding` and `UseAsyncSeeding` hooks with matching logic for tooling and startup `MigrateAsync`. If admin exists, do nothing; otherwise hash the bootstrap input with `PasswordHasher<User>` and insert one administrator. This avoids fixed hashes in migrations and the unrelated tables and routes of full Identity.

4. **HTTP and signing.** Map only `AuthenticationController` via `[ApiController]` and `[HttpPost("/login")]`. Use required string properties with `[Required]` and the default JSON formatter for automatic 400 responses, not manual parsing. Query a single user asynchronously without tracking; verify the unmodified password with Identity, accepting both success results. Return a bare 403 for either rejection rather than `Forbid()` which requires a configured authentication handler. On success use Microsoft IdentityModel's `JsonWebTokenHandler` with HS256, explicit `username` and `role` from the stored row, fixed application issuer and audience and a 15-minute UTC lifetime. Return only `accessToken` in JSON. Explicit claim names avoid claim-type remapping; symmetric signing avoids certificate infrastructure for this single issuer.

5. **Real HTTP verification.** Use xUnit and .NET 10 `WebApplicationFactory<Program>` with `UseKestrel(0)` before creating the client, not the default in-memory server. Set an isolated content root containing a generated runtime settings file before configuration loads. Use a dedicated local SQL Server supplied by test configuration, unique database names per fixture and ephemeral signing material. Supply the required bootstrap input from test secrets. Never replace the provider or override the selected database in DI. Use a second database with a distinct user to prove selection, and restart the host against existing data to check reseeding. Verify signatures, issuer, audience, expiration and literal claims independently of issuance. Fail clearly if SQL Server or required settings are unavailable; never silently skip.

## Risks / Trade-offs

- [Known bootstrap password] → Restrict initial access, rotate the stored hash before external exposure and remove the bootstrap secret after initialization. Never log credentials, tokens or settings.
- [Startup migration needs schema permissions] → Run initialization under controlled deployment permissions and fail before listening if migration fails.
- [Tests manipulate real databases] → Require a dedicated test instance, restrict cleanup to fixture-created names and dispose hosts before dropping databases and deleting temporary configuration, even on failure.

## Migration Plan

Provision the SQL Server database and runtime settings, start one API instance to migrate and seed, then verify login before admitting traffic. For rollback, stop the new service and retain persistent data; remove a newly created disposable database only if no data must be preserved. There is no previous application schema to restore.
