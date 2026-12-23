# PulseLink Client

Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 frontend for [PulseLink](https://github.com/Antor-Ali/Pulselink), a community blood-donation platform with public request browsing, donor search, funding, authentication, and role-based dashboards for donors, volunteers, and admins.

## Local development

```bash
npm install
cp .env.example .env.local   # edit local values; NEVER commit .env.local
npm run dev                  # http://localhost:3000
```

The Express API server (`pulselink-server`) should be running at `http://localhost:5000` by default.

## Scripts

- `npm run dev` – start development server (Turbopack)
- `npm run build` – create production build (also type-checks)
- `npm run start` – run production build
- `npm run lint` – run ESLint

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_NAME` | No | Public app name (`PulseLink`) |
| `NEXT_PUBLIC_APP_URL` | Recommended in production | Public client origin |
| `NEXT_PUBLIC_API_BASE_URL` | Yes | Express API origin locally (`http://localhost:5000`), or `/` for same-origin proxy mode |
| `NEXT_PUBLIC_BETTER_AUTH_URL` | Yes | Better Auth origin locally (`http://localhost:5000`), or `/` for same-origin proxy mode |
| `BACKEND_URL` | Proxy mode only | Server-only Express origin; rewrites `/api/*` to `${BACKEND_URL}/api/*` |

Only `NEXT_PUBLIC_*` values are exposed to the browser. ImageBB, SSLCommerz, MongoDB, and JWT secrets belong only in the server environment.

## Production deployment

Recommended (avoids CORS and third-party cookie issues):

```env
NEXT_PUBLIC_APP_NAME=PulseLink
NEXT_PUBLIC_APP_URL=https://your-client-origin.example.com
BACKEND_URL=https://your-api-origin.example.com
NEXT_PUBLIC_API_BASE_URL=/
NEXT_PUBLIC_BETTER_AUTH_URL=/
```

With `BACKEND_URL` set, Next.js rewrites browser `/api/*` requests to the Express server, so Better Auth cookies are first-party and reloading any route keeps private sessions intact. Deploy with `npm run build` / `npm start` (or Vercel). For direct cross-origin mode, point `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_BETTER_AUTH_URL` at the public API origin and configure the server's CORS origins instead.

## Main routes

- `/` – public home (hero, latest pending requests, features, funding CTA, contact form)
- `/donation-requests` – public pending requests list
- `/search` – donor search by blood group, district, upazila (search on submit)
- `/login`, `/register` – auth pages
- `/dashboard` – role-aware dashboard (donor recent requests; admin/volunteer stats and charts)
- `/dashboard/my-donation-requests` – donor request list with pagination and status filter
- `/dashboard/create-donation-request` – create donation request
- `/dashboard/donation-requests/[id]/edit` – edit request
- `/donation-requests/[id]` – private request details with Donate modal and lifecycle actions
- `/dashboard/profile` – profile view/edit (read-only first; email locked)
- `/dashboard/funding` – Give Fund modal and funding ledger
- `/dashboard/all-users` – admin user management
- `/dashboard/all-blood-donation-request` – admin/volunteer request management
