# portal-authentication Specification

## Purpose

Let AcuityClubAccounting users sign in through the configured API and access the dashboard only while their session is current.

## Requirements

### Requirement: Portal login form
The portal SHALL support local operation against a configurable API address and present a username and password form to new visitors.

#### Scenario: Fresh visit
- **WHEN** a visitor opens the locally running portal without a session
- **THEN** the portal shows username and password fields and a login action

#### Scenario: Submit credentials
- **WHEN** the visitor submits the form
- **THEN** the portal sends a JSON POST directly to `/login` on the configured API, not `/api/login`
- **AND** the body contains the entered values as `username` and `password`

### Requirement: Establish a session only after successful authentication
The portal SHALL establish a session only when login succeeds with a usable, unexpired JWT in the success response format defined by #1. It SHALL retain that JWT for the session, no longer than its expiry, and open the dashboard.

#### Scenario: Seeded administrator signs in
- **WHEN** the seeded administrator submits valid credentials and #1 returns its successful login response with a current JWT
- **THEN** the portal starts a session with the returned JWT and opens the blank dashboard

#### Scenario: Invalid credentials and retry
- **WHEN** the API returns HTTP 403 for an unknown username or incorrect password
- **THEN** the form displays an invalid-credentials message and remains available for retry without granting dashboard access
- **WHEN** the user retries with valid credentials and receives a successful response with a current JWT
- **THEN** the portal starts a session and opens the dashboard

#### Scenario: Request fails
- **WHEN** the login request fails due to a network or HTTP error
- **THEN** the portal establishes no session and keeps the user on the login form

#### Scenario: Successful response lacks a usable JWT
- **WHEN** a successful login response contains no JWT or an empty, malformed or expired JWT
- **THEN** the portal establishes no session and does not open the dashboard

### Requirement: Dashboard access
The portal SHALL check for a current authenticated session before displaying the dashboard on every navigation, including direct URL entry. It SHALL NOT require an administrator role.

#### Scenario: Missing or expired session
- **WHEN** a visitor opens the dashboard URL without a session or after the session JWT has expired
- **THEN** the portal redirects to login without displaying the dashboard

#### Scenario: Authenticated user without administrator privileges
- **WHEN** a non-administrator with a current session navigates to the dashboard
- **THEN** the portal displays a blank dashboard without Roles or Users menus or features

### Requirement: Limit bearer credentials to the configured API
The portal SHALL send the current session JWT as a bearer credential only on authenticated requests to the configured API.

#### Scenario: Authenticated API request
- **WHEN** a signed-in user makes a subsequent authenticated request to the configured API
- **THEN** the request carries `Authorization: Bearer <JWT>` using the JWT returned at login

#### Scenario: Unrelated destination
- **WHEN** the portal sends a request outside the configured API, including to a different origin whose URL starts with the API origin text
- **THEN** the request does not include the session JWT

#### Scenario: No current JWT
- **WHEN** the portal sends a request without a session or after JWT expiry
- **THEN** the portal attaches no session bearer credential
