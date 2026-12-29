# user-authentication Specification

## Purpose

AcuityClubAccounting lets existing users exchange credentials for a signed access token that identifies the user and conveys administrator status.

## Requirements

### Requirement: SQL Server user storage
The API SHALL authenticate against the Users table in the SQL Server database selected by a nonblank connection string supplied through runtime application settings. Passwords SHALL be stored only as secure salted password hashes.

#### Scenario: Database selection determines access
- **WHEN** a user present only in another database submits otherwise valid credentials
- **THEN** the API returns HTTP 403 without issuing a token

### Requirement: Initial administrator
The first migration or seed SHALL provision the `admin` account with the administrator role and the initial password specified in request #1.

#### Scenario: Fresh database
- **WHEN** initialization completes on an empty database
- **THEN** exactly one `admin` account exists with a hash that verifies the requested initial password and no plaintext password

#### Scenario: Repeated initialization
- **WHEN** initialization runs again with an existing `admin` account
- **THEN** the account is neither duplicated nor given a new password

### Requirement: Login request validation
The API SHALL expose only `POST /login`, accepting a JSON object with required nonblank string fields `username` and `password`. Invalid input SHALL return HTTP 400 without a token.

#### Scenario: Missing or invalid fields
- **WHEN** either field is absent, null, blank or not a string
- **THEN** the API returns HTTP 400 without a token

#### Scenario: Invalid request body
- **WHEN** the login request has an empty body or malformed JSON
- **THEN** the API returns HTTP 400 without a token

#### Scenario: Registration is unavailable
- **WHEN** a client posts to `/register`
- **THEN** the API returns HTTP 404 and creates no user

### Requirement: Successful login
For valid credentials the API SHALL return HTTP 200 with a signed JWT in the JSON `accessToken` field. The token SHALL identify the authenticated user by the `username` claim and reflect their assigned role.

#### Scenario: Administrator signs in
- **WHEN** the seeded administrator submits valid credentials to `POST /login`
- **THEN** the response is HTTP 200 and `accessToken` contains a JWT with a valid signature, `username` equal to `admin` and `role` equal to `admin`

### Requirement: Rejected credentials
The API SHALL return HTTP 403 without a token for well-formed credentials that fail authentication.

#### Scenario: Wrong password
- **WHEN** a client submits `admin` with an incorrect nonblank password
- **THEN** the response is HTTP 403 without a token

#### Scenario: Unknown username
- **WHEN** a client submits a nonexistent username and a nonblank password
- **THEN** the response is HTTP 403 without a token

### Requirement: End-to-end login verification
Automated tests SHALL send HTTP requests to the running API backed by a real SQL Server instance, not a simulated database.

#### Scenario: Verify the login contract
- **WHEN** the suite runs against a freshly initialized database
- **THEN** it verifies HTTP 200 and the signed admin JWT claims, HTTP 403 for both wrong passwords and unknown users, and HTTP 400 for both missing fields and malformed JSON
