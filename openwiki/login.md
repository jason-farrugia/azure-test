---
type: api
title: Login and admin initialization
description: How SQL Server initialization establishes the admin account and how POST /login validates credentials and issues JWTs.
tags: [authentication, sql-server, jwt]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-29T17:41:50.903Z
sources:
  - id: openwiki-source-047d8f1254bc2008ac689ffa
    resource: repo://AcuityClubAccounting/README.md
  - id: openwiki-source-e89dd2bb64cf5a0171e2c401
    resource: repo://AcuityClubAccounting/src/AcuityClubAccounting/AccountingContext.cs
  - id: openwiki-source-8e436d517dffa2fd8efa90bd
    resource: repo://AcuityClubAccounting/src/AcuityClubAccounting/AdminSeed.cs
  - id: openwiki-source-353e824584c8565321652c0a
    resource: repo://AcuityClubAccounting/src/AcuityClubAccounting/AuthenticationController.cs
  - id: openwiki-source-6361a8c2c3fd3f4a2be984db
    resource: repo://AcuityClubAccounting/src/AcuityClubAccounting/Program.cs
generated: { by: "copilot", at: "2026-12-29T17:41:50.903Z" }
---

# Login and admin initialization

## Request and responses

Send `POST /login` with `Content-Type: application/json` and an object containing nonblank `username` and `password` strings. There is no registration route.

| Status | Meaning |
| --- | --- |
| 400 | The JSON body is missing, malformed or fails model validation. |
| 403 | The username was not found or Identity password verification failed. Both cases return an empty body. |
| 200 | The response is a JSON object with a signed JWT in `accessToken`. |

`AuthenticationController` reads one user by username without tracking changes. It takes `username` and `role` from the database, not from client-supplied claims. Both are `admin` for the seeded account. The HS256 token's issuer is `AcuityClubAccounting` and its audience is `AcuityClubAccounting.Api`. Its validity starts at issuance and ends 15 minutes later.

## How the admin account gets created

Before accepting requests, the API runs EF Core migrations against SQL Server. `AccountingContext` maps the domain user to `Users` with a unique username index, required password hash and role, and a row version for concurrency.

Both synchronous and asynchronous seeding check for `admin` first. Only a missing row requires `Seed:AdminPassword`. A blank or absent value stops creation; otherwise `PasswordHasher<User>` hashes the supplied password before insertion. Changing the seed setting and restarting **does not reset an existing password**. See [Run and test AcuityClubAccounting](quickstart.md) for provisioning and test isolation.
