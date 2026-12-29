---
type: guide
title: Run and test AcuityClubAccounting
description: Build the .NET 10 API, provision SQL Server and signing settings, and run end-to-end tests against a disposable database.
tags: [quickstart, dotnet, sql-server, testing]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-29T17:41:50.903Z
sources:
  - id: openwiki-source-149ffdc4afc356dbfc03b5d5
    resource: repo://AcuityClubAccounting/global.json
  - id: openwiki-source-047d8f1254bc2008ac689ffa
    resource: repo://AcuityClubAccounting/README.md
  - id: openwiki-source-f6576df9ea0bd674653fd9f1
    resource: repo://AcuityClubAccounting/src/AcuityClubAccounting/LoginSettings.cs
  - id: openwiki-source-6361a8c2c3fd3f4a2be984db
    resource: repo://AcuityClubAccounting/src/AcuityClubAccounting/Program.cs
  - id: openwiki-source-5aa9977a7f0604ca6723cc32
    resource: repo://AcuityClubAccounting/tests/AcuityClubAccounting.E2E.Tests/LoginFixture.cs
generated: { by: "copilot", at: "2026-12-29T17:41:50.903Z" }
---

# Run and test AcuityClubAccounting

Use SDK 10.0.405 or a later 10.0 feature band. Start at the repository root and stay in the solution directory for subsequent commands:

```sh
cd AcuityClubAccounting
dotnet restore
dotnet build
```

## Start the API

1. Provision `src/AcuityClubAccounting/appsettings.json` with restricted access. Inside `ConnectionStrings`, set `DefaultConnection` to the intended SQL Server connection string. The file is not published; provision it separately in the deployed API's content root.
2. Grant the application permission to migrate the schema and read and write users. Grant database creation only if the database does not already exist.
3. Inject `Jwt__SigningKey` from a secret store. Use Base64 encoding of at least 32 random bytes. A blank connection setting or invalid key stops startup before migration.
4. For a new database, supply the agreed initial credential through `Seed__AdminPassword`. Run `dotnet run --project src/AcuityClubAccounting`. Keep the API isolated until a trusted maintenance process replaces the bootstrap hash using `PasswordHasher<User>` and you remove the seed secret.

Use HTTPS for [POST /login](login.md). Expect `200` with `accessToken` for valid credentials, `403` for rejected credentials and `400` for malformed JSON. There is no registration endpoint.

## Run the SQL Server tests

The tests start their own Kestrel host on an ephemeral port. You do not need a running API. Set `FACTORY_SQL_CONNECTION_STRING` through a secret provider for a **dedicated disposable SQL Server** with database creation and drop permissions. Without it, fixture setup fails before login requests run.

To test the exact initial credential, supply it as `ACUITY_TEST_ADMIN_PASSWORD` before running `dotnet test`. Otherwise the fixture generates a password, so a passing run verifies the seed and login flow but not that specific value.

Each fixture overrides the catalog with a unique `AcuityTests_` database and writes temporary settings under the test output directory. Disposal drops that database and removes the settings directory. After an interrupted run, check for leftovers belonging to that run before cleaning up.
