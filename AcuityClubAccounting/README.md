# AcuityClubAccounting

SQL Server-backed login API. Use SDK 10.0.405 or later in the 10.0 feature bands (global.json) and a dedicated SQL Server for tests. From this folder, after configuring test settings below:

```sh
dotnet restore
dotnet build
dotnet test
```

`AcuityClubAccounting.slnx` groups application projects under `src/` and xUnit projects under `tests/`. `Directory.Build.props` supplies net10.0, nullable analysis and build-time style enforcement. Warnings, including .editorconfig warnings, fail the build.

To add a library, run `dotnet new classlib -o src/Example --no-restore`, remove the inherited framework, nullable and implicit using settings from its project, then run `dotnet sln add src/Example`. Use `dotnet add src/Example package PackageName` to keep versions in `Directory.Packages.props` and references versionless.

`src/AcuityClubAccounting.Domain` builds independently with only Ardalis.GuardClauses 6.0.0 and no EF dependencies. `Entities/User` derives from `Base/BaseEntity`. Base also provides AuditableEntity and LookupEntity, with IAuditableCreatedAtEntity and IAuditableUpdatedAtEntity in Interfaces, EnumerableExtensions and LookupHelper in Helpers, and Lookups reserved for reference data. The API owns persistence, row version mapping and any future audit timestamp assignment.

## Runtime

Provision an access-restricted `src/AcuityClubAccounting/appsettings.json` (published deployment: API content root). Set `DefaultConnection` inside the `ConnectionStrings` JSON object to the nonblank connection string for the intended SQL Server database. This file is ignored and excluded from publish. Provision secrets through your deployment secret store, e.g. as environment variables:

- `Jwt__SigningKey` (`Jwt:SigningKey`): Base64 of at least 32 cryptographically random bytes. Replacing it invalidates existing tokens.
- `Seed__AdminPassword` (`Seed:AdminPassword`): supply the initial password specified in request #1 on first startup. Missing input stops creation. Keep the service isolated until you replace the bootstrap hash using `PasswordHasher<User>` in a trusted maintenance process and remove the seed secret. Restarting does not reset an existing password.

Run `dotnet run --project src/AcuityClubAccounting`. Startup applies migrations before listening. Grant schema migration and user read/write permissions, plus database creation if not pre-provisioned. Use HTTPS for credential and token traffic.

## SQL Server tests

Set `FACTORY_SQL_CONNECTION_STRING` through a secret provider for a **dedicated disposable SQL Server** with database creation and drop permissions. Supply `ACUITY_TEST_ADMIN_PASSWORD` with the request #1 bootstrap value to verify that exact credential; otherwise each test host uses a randomly generated test-only password. Tests generate signing keys, write private runtime settings under the test output directory and run Kestrel on ephemeral ports. Each fixture replaces the catalog with a unique `AcuityTests_` database and drops only that database on disposal, then deletes its settings directory. After interruption, identify and remove only databases and settings left by that run.

Run `dotnet test --filter 'FullyQualifiedName~InitializationTests|FullyQualifiedName~SeedTests|FullyQualifiedName~RestartTests'` for initialization alone.

## Login

Send `POST /login` with `Content-Type: application/json` and a JSON object containing nonblank strings `username` and `password`. Success returns HTTP 200 with `{"accessToken":"<signed JWT>"}`. The HS256 token has issuer `AcuityClubAccounting`, audience `AcuityClubAccounting.Api`, the stored `username` and `role`, and expires after 15 minutes. Wrong passwords and unknown users both return empty HTTP 403. Missing, malformed or invalid JSON login data returns HTTP 400. No registration route is available.
