# Tasks

## 1. Solution setup

- [ ] 1.1 Confirm `AcuityClubAccounting/` is available for the named login API; stop before overwriting any existing solution files or projects.
- [ ] 1.2 Run `dotnet --list-sdks` and identify the highest stable 10.0 SDK compatible with the requested `net10.0` target.
- [ ] 1.3 In that folder create `AcuityClubAccounting.slnx` with `dotnet new sln --name AcuityClubAccounting --format slnx`; check no legacy `.sln` exists.
- [ ] 1.4 Create `src/` and `tests/` and verify each initially contains only a zero-byte `.gitkeep`.
- [ ] 1.5 Generate `.gitignore` and `.editorconfig` using the SDK templates; verify runtime `appsettings.json` is ignored but `.gitkeep` is not.
- [ ] 1.6 Add `Directory.Build.props` with shared `net10.0`, latest language and analysis, nullable, implicit usings, style enforcement, warnings as errors and documentation generation off; check all settings are solution-local.
- [ ] 1.7 Add `Directory.Packages.props` and verify central package management and transitive pinning are enabled.
- [ ] 1.8 Generate `global.json` with the selected SDK and `latestFeature`; check `dotnet --version` resolves to stable 10.0.x.
- [ ] 1.9 Write the solution README with purpose, prerequisites, layout, restore/build/test commands, analyzer enforcement and project/package instructions; check examples inherit the TFM and central versions.
- [ ] 1.10 Run `dotnet sln AcuityClubAccounting.slnx list` and confirm the empty solution, both placeholders and generated configuration files exist.

## 2. Domain model

- [ ] 2.1 Resolve the single `.slnx` and confirm `AcuityClubAccounting.Domain` is absent from both the solution and `src/` before creating it.
- [ ] 2.2 Scaffold `src/AcuityClubAccounting.Domain` with `dotnet new classlib`; verify `Class1.cs` is removed.
- [ ] 2.3 Inherit shared properties and add Ardalis.GuardClauses centrally; verify the Domain project has just that versionless package reference and no project references.
- [ ] 2.4 Create `Base`, `Helpers`, `Interfaces`, `Entities` and `Lookups`; check only the last two initially have empty `.gitkeep` files.
- [ ] 2.5 Add `IAuditableCreatedAtEntity` and `IAuditableUpdatedAtEntity`; verify their read-only DateTime properties match the domain skill.
- [ ] 2.6 Copy `BaseEntity`, `AuditableEntity`, `LookupEntity`, `EnumerableExtensions` and `LookupHelper` exactly from the domain skill reference, verifying namespace substitution and signatures.
- [ ] 2.7 Add Domain with `dotnet sln add` and verify it appears once in the solution list.
- [ ] 2.8 Check shared props/targets for injected dependencies, run `dotnet restore`, build Domain warning-free and verify `dotnet list src/AcuityClubAccounting.Domain package --include-transitive` shows no EF Core dependencies.
- [ ] 2.9 Add `Entities/User` inheriting `BaseEntity` with username, password hash and role; verify it builds without persistence annotations or a plaintext password member.
- [ ] 2.10 Report the Domain path, folders, interfaces, base types, helpers, resolved guard version and build/dependency results; document API ownership of persistence and row version in the README.

## 3. SQL Server initialization and test host

- [ ] 3.1 Add `src/AcuityClubAccounting` (Web SDK) referencing Domain and `tests/AcuityClubAccounting.E2E.Tests` (xUnit) referencing the API to the solution. Remove sample code, inherit shared settings and centrally version EF Core 10 SQL Server/design, IdentityModel, MVC testing and test dependencies; verify `dotnet restore` and `dotnet build` succeed.
- [ ] 3.2 Bind runtime `ConnectionStrings:DefaultConnection` and `Jwt:SigningKey`, rejecting blank database settings or invalid signing material; verify startup tests fail without exposing values or falling back to another store.
- [ ] 3.3 Add the scoped SQL Server context, fluent User configuration and initial EF migration; inspect generated schema for `Users`, key, row version, unique username, required hash and role, and no plaintext column or embedded secrets.
- [ ] 3.4 Register matching synchronous and asynchronous EF seed hooks and migrate before listening. Verify missing admin requires the request-defined runtime bootstrap input, hashes it via `PasswordHasher<User>` and saves the admin role only on insertion.
- [ ] 3.5 Build an xUnit fixture using Kestrel on a dynamic port, isolated runtime `appsettings.json`, test secrets and unique databases on dedicated real SQL Server. Verify host startup, clear failure without prerequisites and cleanup of only fixture resources on disposal or failure.
- [ ] 3.6 Test fresh initialization by querying SQL Server: assert exactly one admin, correct role, no plaintext storage and an Identity hash verifying the requested initial password.
- [ ] 3.7 Replace the test admin hash with a different valid hash, restart against that database and assert one admin with the exact replacement hash unchanged.
- [ ] 3.8 Document runtime file location and keys, secure bootstrap provisioning and rotation, migration permissions, SQL Server test setup and cleanup. Follow the README to run the initialization tests without tracked secrets.

## 4. Login and HTTP contract

- [ ] 4.1 Map only the API controller `AuthenticationController` with `POST /login` and required nonblank string properties for `username` and `password`. Verify only this action is mapped and HTTP POST `/register` returns 404 without creating a row.
- [ ] 4.2 Exercise each field absent, null, empty, whitespace or non-string plus empty body and malformed JSON over HTTP; assert 400 without a token for every case.
- [ ] 4.3 Query the selected Users table asynchronously and verify the supplied password with Identity. Test wrong admin password and unknown username separately for identical 403 responses without tokens.
- [ ] 4.4 Issue short-lived HS256 JWTs with issuer, audience and stored username and role. Verify HTTP 200 JSON `accessToken` for the seeded login, validate signature and lifetime with the test key, check issuer and audience, and assert literal `username=admin` and `role=admin` claims.
- [ ] 4.5 Create a valid user only in a second fixture database; verify the same credentials succeed there but yield 403 without a token against the first database selected by runtime settings.
- [ ] 4.6 Document the login request, response and status codes without credentials; compare the examples with the passing HTTP tests.

## 5. Integration checks

- [ ] 5.1 From the solution folder run `dotnet restore`, `dotnet build` and `dotnet test` with real SQL Server; confirm all cases run without skips, temporary resources are removed and Domain remains EF-free.
- [ ] 5.2 Review the implementation diff for solution-only scope, no additional endpoints and no committed credentials, signing keys or connection strings; report SDK, target framework and verification results.
