# AcuityClubAccounting portal

Use Node.js 24 and npm 11. Run these commands from `portal/`:

```sh
npm ci
npm start
```

Open http://localhost:4200/. For development set `apiOrigin` in
`src/environments/environment.development.ts` to the API's actual listening
origin (scheme, host and port only). `https://localhost:7001` is an example.
Production builds use the portal origin by default; set `apiOrigin` in
`src/environments/environment.ts` before building for a separate API origin.

The API in #1 does not enable CORS by default. For same-origin operation,
serve `dist/portal/browser/` at the API origin after `npm run build`. Serve
`index.html` for GET requests to `/`, `/login` and `/dashboard`, leaving
`POST /login` to the API.

For separate origins (including `npm start`), the browser must trust the
API's HTTPS certificate. Configure the API host to
allow the portal origin via CORS, including OPTIONS preflight for JSON POST
requests to `/login` and the Content-Type and Authorization headers. There
is no development proxy. Never put credentials in environment files.

```sh
npm run build
npm test -- --watch=false
```
