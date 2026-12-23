# PulseLink

**PulseLink** is a community blood-donation platform that connects donors, recipients, volunteers, and administrators in Bangladesh. People can post urgent blood requests, donors can accept them, volunteers and admins can coordinate the lifecycle, and anyone can search for nearby active donors or contribute community funding through SSLCommerz.

- **Repository:** [github.com/Antor-Ali/Pulselink](https://github.com/Antor-Ali/Pulselink)
- **Client source:** [pulselink-client](https://github.com/Antor-Ali/Pulselink/tree/main/pulselink-client)
- **Server source:** [pulselink-server](https://github.com/Antor-Ali/Pulselink/tree/main/pulselink-server)

## Live deployment & submission info

> Production hosting has not been provisioned from this workspace yet. Add the final public URLs before submitting.

| Item | Value |
| --- | --- |
| Live client URL | _To be added after deployment (e.g. `https://pulselink-client.vercel.app`)_ |
| Live server/API URL | _To be added after deployment (e.g. `https://pulselink-api.onrender.com`)_ |
| GitHub repository | <https://github.com/Antor-Ali/Pulselink> |
| Client GitHub folder | <https://github.com/Antor-Ali/Pulselink/tree/main/pulselink-client> |
| Server GitHub folder | <https://github.com/Antor-Ali/Pulselink/tree/main/pulselink-server> |
| Local/staging admin email | `admin@pulselink.dev` (default in `.env.example`; override with `ADMIN_EMAIL`) |
| Local/staging admin password | `PulseLinkAdmin123!` (default in `.env.example`; override with `ADMIN_PASSWORD`) |

Admin credentials are created by `npm run seed` in `pulselink-server` from the `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_NAME` environment variables. Production credentials are configured only in the hosting provider's environment and are never committed.

## Purpose

Finding a matching blood donor during an emergency is often slow and fragmented. PulseLink centralizes pending blood requests, verified donor profiles (blood group, district, upazila), request status tracking, and community funding in one responsive application.

## Key features

### Public
- Marketing home page with hero banner, **Join as a donor** (`/register`) and **Search Donors** (`/search`) actions, latest pending requests, platform features, funding call-to-action, and a Contact Us form with contact details.
- Public `/donation-requests` page showing only **pending** requests (recipient name, location, blood group, date, time) with a View button that opens the private details page and redirects unauthenticated visitors to `/login`.
- Public donor search on `/search` with blood group, district, and upazila selectors (Bangladesh locations generated from `nuhil/bangladesh-geocode`). No donors load until the visitor submits the search; results include only active donors.
- Blood-donation AI chatbot widget covering eligibility, preparation, donation process, and aftercare, always including a clear healthcare-professional disclaimer.

### Authentication & roles
- Email/password registration and login using **Better Auth** with the MongoDB adapter and JWT-protected API access.
- Registration collects name, email, avatar (uploaded to ImageBB), blood group, district, upazila, password, and confirm password.
- New accounts are always created as role `donor` and status `active`; role, status, email, and user ID cannot be set by the client.
- Roles: `donor`, `volunteer`, and `admin`. Blocking a user revokes their sessions, prevents new logins, and blocks protected API actions.
- Private routes require login and remain authenticated across reloads.

### Donor dashboard (`/dashboard`)
- Welcome message with the logged-in user's name.
- Table of up to the latest 3 own donation requests (hidden when there are none) with recipient name, recipient location (district + upazila), date, time, blood group, status, donor info while `inprogress`, and Done/Cancel actions only while `inprogress`, plus Edit, Delete (confirmation modal), and View.
- Link to view all own requests when requests exist.
- `/dashboard/my-donation-requests`: paginated table of all own requests with status filter (`pending`, `inprogress`, `done`, `canceled`).
- Create Donation Request page with read-only requester name/email, recipient details, hospital, full address, blood group, date/time, and message. Status is never client-supplied and defaults to `pending`.

### Profile (`/dashboard/profile`)
- Accessible to every role: shows name, email, avatar, district, upazila, blood group, role, and status.
- Form opens read-only; the top **Edit profile** button enables fields and shows **Save changes**. Saving returns the form to read-only mode.
- Email is permanently read-only. Avatar replacement is supported through the server-side ImageBB upload endpoint.

### Request details (`/donation-requests/[id]`, private)
- Shows all request data to authenticated users.
- Donate button opens a confirmation modal with the logged-in user's name and email read-only; confirming moves the request from `pending` to `inprogress` and stores the donor identity server-side.
- Status transitions are validated: `pending → inprogress` by an active donor/volunteer/admin (not the requester's own request unless admin); `inprogress → done` or `canceled` by the requester, volunteer, or admin.
- Owners can edit their own `pending` requests and delete their own requests; admins can edit or delete any request. Delete always requires confirmation.

### Admin & volunteer dashboard
- Admin home (`/dashboard`) shows a welcome message, three stat cards (total donors/users, total funding, total blood donation requests), and a daily/weekly/monthly request trend chart.
- Volunteer home is identical to the admin home.
- Admin `/dashboard/all-users`: paginated user table (avatar, name, email, role, status), active/blocked status filter, and actions to Block/Unblock, Make Volunteer, and Make Admin. Admins cannot block or change their own role.
- Admin `/dashboard/all-blood-donation-request`: manage every request with status filtering, pagination, view, status updates, edit, and delete with confirmation.
- Volunteer `/dashboard/all-blood-donation-request`: view and filter all requests and update status only—no edit, delete, or user management.
- Sidebar-based, full-width responsive dashboard layout (no desktop top navbar) with role-filtered navigation.

### Funding
- Private `/dashboard/funding` page with a top **Give Fund** button and a table of successful funding entries showing supporter name, amount, and funding date, plus total funded amount.
- Payments use **SSLCommerz**. If gateway credentials are not configured, the API returns a clear `503` error instead of using a demo fallback. Gateway callbacks and IPN are verified server-side before a funding record is marked successful.
- Ledger responses expose only successful entries and never expose user emails, session keys, or raw gateway payloads.

### Backend hardening (Phase 06)
- Consistent API response envelopes, Zod request validation, JWT verification, and role-based authorization middleware.
- The authenticated user is always resolved from the verified JWT (`req.authUser`); client-supplied requester, donor, status, role, or identity fields are ignored/rejected.
- Public request endpoints expose only safe summary fields; private details require authentication.
- Pagination and status filtering are supported on list endpoints.
- Input validation, blocked-account enforcement, ownership checks, and cross-user access protection are applied across user, request, funding, stats, contact, and chatbot modules.

## Tech stack & npm packages

### Client (`pulselink-client`)

| Package | Purpose |
| --- | --- |
| `next` (16, App Router), `react`, `react-dom` | Frontend framework and UI runtime |
| `typescript` | Type-safe code |
| `tailwindcss` + `@tailwindcss/turbopack` | Responsive styling |
| `better-auth` (React client) | Session/auth client |
| `react-hook-form`, `@hookform/resolvers`, `zod` | Form state and client validation |
| `framer-motion` | Subtle animations |
| `lucide-react` | Icons and logo mark |
| `recharts` | Charting dependency available for dashboard visualizations |
| `sonner` | Toast notifications |

### Server (`pulselink-server`)

| Package | Purpose |
| --- | --- |
| `express` (5), `typescript`, `tsx` | API server and dev runtime |
| `mongoose`, `mongodb`, `@better-auth/mongo-adapter` | MongoDB access and Better Auth storage |
| `better-auth`, `jose` | Authentication, JWT signing/verification |
| `zod` | Environment and request validation |
| `multer` | Avatar upload parsing (max 5 MB, JPG/PNG/WEBP/GIF) |
| `helmet`, `cors` | HTTP hardening and allowed-origin handling |
| `dotenv` | Environment loading |

## Repository structure

```
PulseLink/
├── pulselink-client/   # Next.js 16 App Router + TypeScript + Tailwind CSS 4
│   └── src/
│       ├── app/        # Public, auth, and protected routes
│       ├── components/ # Navbar, sidebar, forms, chatbot, UI primitives
│       ├── data/       # Bangladesh district/upazila dataset
│       ├── lib/        # API client, auth client, hooks
│       ├── services/   # Typed API service functions
│       ├── types/      # Shared client types
│       └── validations/
└── pulselink-server/   # Express 5 + TypeScript + MongoDB API
    └── src/
        ├── config/     # Env validation, DB, CORS, SSLCommerz config
        ├── constants/# Bangladesh locations (from nuhil/bangladesh-geocode)
        ├── middlewares/# JWT verification, RBAC, upload, error handling
        └── modules/    # auth, user, donation-request, funding, stats, contact, chatbot
```

## Prerequisites

- Node.js 20+ and npm
- MongoDB (local MongoDB service or MongoDB Atlas connection string)
- Optional: ImageBB API key for avatar uploads
- Optional: SSLCommerz store ID/password for funding checkout
- Optional: OpenAI-compatible chat completions endpoint for AI chatbot responses (a built-in knowledge base is used otherwise)

## Local development

### 1. Server

```bash
cd pulselink-server
cp .env.example .env      # edit values; NEVER commit .env
npm install
npm run dev               # tsx watch, default http://localhost:5000
```

In a second terminal, create the admin account from your `.env` values:

```bash
cd pulselink-server
npm run seed
```

### 2. Client

```bash
cd pulselink-client
cp .env.example .env.local   # edit values if needed; NEVER commit .env.local
npm install
npm run dev                  # http://localhost:3000
```

Default local ports: client `http://localhost:3000`, server `http://localhost:5000`. Make sure MongoDB is running before starting the server.

## Environment variables

Do not commit real `.env` / `.env.local` files. Only `.env.example` placeholders belong in Git; both subprojects' `.gitignore` files exclude real env files.

### Client (`pulselink-client/.env.local`)

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_NAME` | No | Public app name (`PulseLink`) |
| `NEXT_PUBLIC_APP_URL` | Recommended in production | Public client origin |
| `NEXT_PUBLIC_API_BASE_URL` | Yes | Express API origin locally (`http://localhost:5000`), or `/` when using the same-origin proxy |
| `NEXT_PUBLIC_BETTER_AUTH_URL` | Yes | Better Auth base origin locally (`http://localhost:5000`), or `/` with the proxy |
| `BACKEND_URL` | Proxy mode only | Server-only Express origin; Next.js rewrites `/api/*` to `${BACKEND_URL}/api/*` |

Only `NEXT_PUBLIC_*` values are exposed to the browser. `BACKEND_URL` stays on the Next.js server.

### Server (`pulselink-server/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | No | `development`, `test`, or `production` |
| `PORT` | No | API port (default `5000`) |
| `MONGODB_URI` | Yes | MongoDB connection string (keep secret) |
| `DB_NAME` | No | Database name (default `pulselink`) |
| `CLIENT_URL` | Yes in production | Public client origin allowed by CORS / defaults for trusted origins |
| `ALLOWED_ORIGINS` | No | Comma-separated extra allowed frontend origins |
| `BETTER_AUTH_SECRET` | Yes | Long random secret (32+ chars); also signs API JWTs |
| `BETTER_AUTH_URL` | Yes | Public base URL of the Express server for Better Auth |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Recommended | Comma-separated trusted auth origins (include the public client origin) |
| `IMAGEBB_API_KEY` | Optional | Server-only ImageBB key for avatar uploads |
| `SSLCOMMERZ_STORE_ID` | For funding | SSLCommerz store ID |
| `SSLCOMMERZ_STORE_PASSWORD` | For funding | SSLCommerz store password |
| `SSLCOMMERZ_IS_LIVE` | No | `false` for sandbox, `true` for live |
| `SSLCOMMERZ_SUCCESS_URL` / `FAIL_URL` / `CANCEL_URL` / `IPN_URL` | Recommended | Public backend callback URLs under `/api/fundings/...` |
| `APP_URL` | Recommended | Public client URL used for post-payment redirects |
| `AI_API_URL` / `AI_API_KEY` / `AI_MODEL` | Optional | OpenAI-compatible `/chat/completions` provider; falls back to built-in blood-donation knowledge |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | For seeding | Admin account created by `npm run seed` |

## Production deployment

Recommended topology: **Next.js with same-origin `/api/*` rewrite → Express API + MongoDB Atlas**. This keeps Better Auth cookies first-party, avoids browser CORS issues, and makes client-side reloads on any route work.

### 1. Deploy the server (Render / Railway / Fly.io / similar)

- Root directory: `pulselink-server`
- Build command: `npm install && npm run build`
- Start command: `npm start` (runs `node dist/server.js`)
- Environment:
  - `NODE_ENV=production`
  - `PORT` (provider-provided or `5000`)
  - `MONGODB_URI`, `DB_NAME` from your MongoDB Atlas cluster
  - `BETTER_AUTH_SECRET` (long random value), `BETTER_AUTH_URL=https://<your-api-origin>`
  - `CLIENT_URL=https://<your-client-origin>`
  - `BETTER_AUTH_TRUSTED_ORIGINS=https://<your-client-origin>`
  - `APP_URL=https://<your-client-origin>`
  - `SSLCOMMERZ_*` credentials and callback URLs pointing at your public API origin (`https://<api>/api/fundings/success`, `/fail`, `/cancel`, `/ipn`)
  - Optional `IMAGEBB_API_KEY`, AI variables, admin seed variables
- After the database is reachable, run `npm run seed` once (e.g. via a one-off shell) to create the production admin.
- Health check endpoint: `GET /api/health`.

### 2. Deploy the client (Vercel or similar)

- Root directory: `pulselink-client`
- Build command: `npm run build`, output handled by Next.js
- Environment:
  - `NEXT_PUBLIC_APP_NAME=PulseLink`
  - `NEXT_PUBLIC_APP_URL=https://<your-client-origin>`
  - `BACKEND_URL=https://<your-api-origin>` (server-only)
  - `NEXT_PUBLIC_API_BASE_URL=/`
  - `NEXT_PUBLIC_BETTER_AUTH_URL=/`

With this setup the browser only talks to the client origin. Next.js proxies `/api/*` to Express, Better Auth session cookies are first-party, private-route reloads stay logged in, and no browser CORS configuration is needed. The Express server still accepts its configured `CLIENT_URL` / `ALLOWED_ORIGINS` for direct requests.

### Alternative: direct cross-origin client → server

If you do not use the Next.js rewrite proxy, set the client's `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_BETTER_AUTH_URL` to the public API origin and set `CLIENT_URL`/`ALLOWED_ORIGINS` on the server to the client origin. In production the server sets auth cookies with `SameSite=None; Secure` so they can work cross-site, but browsers that block third-party cookies may break login—the same-origin proxy is strongly preferred.

### External services

- **ImageBB** avatar uploads require `IMAGEBB_API_KEY` on the server. Without it, avatar uploads fail with a clear server error while the rest of the app remains usable.
- **SSLCommerz** funding requires store credentials. `PAYMENT_DEMO` and the former demo funding fallback were removed; unconfigured deployments return `503` for funding initialization.
- **AI chatbot** uses `AI_API_URL`/`AI_API_KEY`/`AI_MODEL` when configured and otherwise answers from the built-in blood-donation knowledge base with a healthcare-professional disclaimer.

## API overview

Base URL: `/api` on the Express server.

- `GET /api/health` – liveness and MongoDB state
- `GET /api/auth/token` – exchanges a valid Better Auth session for an API JWT
- `/api/auth/*` – Better Auth endpoints (sign up, sign in, session, sign out)
- `GET /api/users/me`, `PATCH /api/users/me`, `POST /api/users/me/avatar` – own profile
- `GET /api/users/search` – public active-donor search by blood group/district/upazila
- Admin only: `GET /api/users`, `PATCH /api/users/:id/status`, `PATCH /api/users/:id/role`
- Public: `GET /api/donation-requests/recent`, `GET /api/donation-requests/public`
- Authenticated: `POST /api/donation-requests`, `GET /api/donation-requests/my-requests`, `GET /api/donation-requests/:id`, `PATCH /api/donation-requests/:id/status`, `PATCH /api/donation-requests/:id`, `DELETE /api/donation-requests/:id`
- Admin/volunteer: `GET /api/donation-requests/all`, `GET /api/stats`
- Funding: `POST /api/fundings/init` (or `POST /api/fundings`), `GET /api/fundings`, plus SSLCommerz callback/IPN endpoints
- `POST /api/contact` (public), `GET /api/contact` (admin)
- `POST /api/chatbot` (public)

## Scripts

```bash
# In pulselink-client
npm run dev      # start Next.js dev server
npm run build    # production build (also type-checks)
npm run start    # run production build
npm run lint     # ESLint

# In pulselink-server
npm run dev      # tsx watch server
npm run build    # compile TypeScript to dist/
npm run start    # run compiled server
npm run lint     # ESLint
npm run seed     # create/promote the admin user
```
