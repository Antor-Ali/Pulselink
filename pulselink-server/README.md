# PulseLink Server

Express 5 + TypeScript + MongoDB API for [PulseLink](https://github.com/Antor-Ali/Pulselink), a community blood-donation platform. It provides Better Auth authentication, JWT-protected role-based APIs, donation request lifecycle management, funding via SSLCommerz, donor search, dashboard statistics, contact messages, ImageBB avatar uploads, and a blood-donation chatbot.

## Local development

```bash
npm install
cp .env.example .env   # edit local values; NEVER commit .env
npm run dev            # tsx watch, default http://localhost:5000
```

Seed the admin user (reads `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` from `.env`):

```bash
npm run seed
```

MongoDB must be reachable before starting the server. The server validates environment variables at startup and only listens after a successful database connection.

## Scripts

- `npm run dev` – start development server with `tsx watch`
- `npm run build` – compile TypeScript to `dist/`
- `npm run start` – run compiled server (`node dist/server.js`)
- `npm run lint` – run ESLint
- `npm run seed` – create or promote the configured admin user

## Environment variables

Copy `.env.example` to `.env` and configure. Never commit real credentials.

| Variable | Required | Notes |
| --- | --- | --- |
| `NODE_ENV` | No | `development` (default), `test`, `production` |
| `PORT` | No | API port, default `5000` |
| `MONGODB_URI` | Yes | MongoDB connection string (secret) |
| `DB_NAME` | No | Database name, default `pulselink` |
| `CLIENT_URL` | Yes in production | Public frontend origin |
| `ALLOWED_ORIGINS` | No | Comma-separated extra allowed CORS origins |
| `BETTER_AUTH_SECRET` | Yes | 32+ char random secret; also signs API JWTs |
| `BETTER_AUTH_URL` | Yes | Public base URL of this Express server |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Recommended | Comma-separated trusted auth origins |
| `IMAGEBB_API_KEY` | Optional | Server-only ImageBB key for avatar uploads |
| `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD` | Funding only | SSLCommerz credentials |
| `SSLCOMMERZ_IS_LIVE` | No | `false` (sandbox) or `true` (live) |
| `SSLCOMMERZ_SUCCESS_URL`, `SSLCOMMERZ_FAIL_URL`, `SSLCOMMERZ_CANCEL_URL`, `SSLCOMMERZ_IPN_URL` | Recommended | Public callback URLs (`/api/fundings/...`) |
| `APP_URL` | Recommended | Public client URL for payment redirects |
| `AI_API_URL`, `AI_API_KEY`, `AI_MODEL` | Optional | OpenAI-compatible chat completions; falls back to local knowledge |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Seed only | Admin account created by `npm run seed` |

## API endpoints

All routes are mounted under `/api`.

### Public

- `GET /` – API welcome/liveness message
- `GET /api/health` – readiness check including MongoDB connection state
- `GET /api/auth/token` – exchanges a valid Better Auth session cookie for a JWT (403 if blocked)
- `/api/auth/*` – Better Auth (sign up, sign in, session, sign out)
- `GET /api/users/search` – active donors filtered by blood group, district, and upazila (no results without filters)
- `GET /api/donation-requests/recent` – recent pending request summaries
- `GET /api/donation-requests/public` – all pending request summaries (safe public fields only)
- `POST /api/contact` – contact form submission
- `POST /api/chatbot` – blood-donation Q&A with healthcare-professional disclaimer
- `POST|GET /api/fundings/success|fail|cancel`, `POST /api/fundings/ipn` – SSLCommerz callbacks/IPN

### Authenticated (JWT Bearer from `/api/auth/token`)

- `GET /api/users/me` – current profile
- `PATCH /api/users/me` – update own name, blood group, district, upazila (email/role/status are not writable)
- `POST /api/users/me/avatar` – multipart `avatar` upload (JPG/PNG/WEBP/GIF, max 5 MB) to ImageBB
- `POST /api/donation-requests` – create request; requester identity comes from JWT and status is forced to `pending`
- `GET /api/donation-requests/my-requests` – own requests with pagination and status filter
- `GET /api/donation-requests/:id` – private request details
- `PATCH /api/donation-requests/:id/status` – validated status transition (`pending → inprogress → done/canceled`)
- `PATCH /api/donation-requests/:id` – owner can edit own pending request; admin can edit any
- `DELETE /api/donation-requests/:id` – owner deletes own request; admin deletes any
- `POST /api/fundings/init` (alias `POST /api/fundings`) – create SSLCommerz payment session; returns `checkoutUrl` or `503` if SSLCommerz is not configured
- `GET /api/fundings` – successful funding ledger (supporter name, amount, date; no emails or gateway payloads)

### Admin / Volunteer

- `GET /api/donation-requests/all` – admin and volunteer: paginated list of every request with status filter
- `GET /api/stats` – admin and volunteer: totals for users/donors, funding, and requests plus daily/weekly/monthly charts

### Admin only

- `GET /api/users` – paginated users (`{ users, pagination }`) with status filter
- `PATCH /api/users/:id/status` – block/unblock (also revokes sessions; admins cannot block themselves)
- `PATCH /api/users/:id/role` – make volunteer or admin (admins cannot change their own role)
- `GET /api/contact` – list contact messages

## Security & business rules

- Protected routes use `verifyJWT` and `requireRole`; identity and authorization always come from the verified token (`req.authUser`).
- Request bodies are validated with Zod; client-supplied requester, donor, status, role, and identity fields are ignored/rejected.
- Signup always creates `role: "donor"` and `status: "active"`. Blocked users cannot create sessions or use blocked accounts.
- Cross-user access is restricted: private request details require authentication, owner edits are limited to pending requests, and status transitions are validated by role and ownership.
- Public request endpoints expose only safe summary fields; funding responses strip private fields.
- Funding has no demo fallback. SSLCommerz callbacks/IPN verify the transaction before marking a payment successful.
- Real `.env` files are ignored by `.gitignore` and must never be committed.

## Deployment notes

- Build with `npm run build`, start with `npm start`.
- Set `NODE_ENV=production`, public `BETTER_AUTH_URL`, `CLIENT_URL`, `BETTER_AUTH_TRUSTED_ORIGINS`, `APP_URL`, MongoDB credentials, and optional provider keys in the hosting provider.
- When the Next.js client is configured with `BACKEND_URL`, it proxies `/api/*` to this server on the same browser origin, avoiding CORS and third-party-cookie issues. Otherwise set `CLIENT_URL`/`ALLOWED_ORIGINS` to the public client origin.
- Configure SSLCommerz callback/IPN URLs to the public backend `/api/fundings/...` routes.
- Run `npm run seed` once after deployment to create the admin account.
