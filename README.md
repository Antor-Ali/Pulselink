# PulseLink

Community blood donation platform — Next.js client + Express/MongoDB server with authentication, roles, donation requests, funding, dashboards, search, and chatbot.

## Repository structure

```
pullex-client/   # Next.js 16 App Router client (Turbopack, Tailwind 4, React 19)
pulselink-server/# Express 5 + TypeScript + Mongoose server (Better Auth + JWT)
```

## Features

- Authentication & roles (donor / volunteer / admin) via Better Auth + JWT
- Blood donation request lifecycle: create, view, status updates, cancel
- Public donor search by blood group, district, and upazila (Bangladesh locations)
- Volunteer/admin dashboards: all users, all requests, stats/charts
- Donor dashboard: my donation requests, profile with avatar upload
- Funding page with SSLcommerz payment flow and demo fallback
- Contact form, admin contact inbox, chatbot widget (local rules + optional OpenAI-compatible API)
- Responsive UI, protected routes, blocked-account guard

## Environment variables

### Client (`pulselink-client/.env.local`)

```
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000
NEXT_PUBLIC_BETTER_AUTH_URL=http://localhost:5000
```

### Server (`pulselink-server/.env`)

```
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/pulselink
BETTER_AUTH_URL=http://localhost:5000
BETTER_AUTH_SECRET=<random-32-char-secret>
JWT_SECRET=<random-jwt-secret>
JWT_EXPIRES_IN=7d
ADMIN_EMAIL=admin@pulselink.local
ADMIN_PASSWORD=ChangeMe123!
SSLCOMMERZ_STORE_ID=
SSLCOMMERZ_STORE_PASSWORD=
SSLCOMMERZ_IS_LIVE=false
PAYMENT_DEMO=true
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_API_KEY=sk-...
```

In production set `PAYMENT_DEMO=false`, configure real SSLcommerz store credentials and callback URLs, and use `https` origins.

## Local development

```bash
# Server
cd pulselink-server
cp .env.example .env   # then edit values
npm install
npm run dev            # ts-node watch on :5000

# Client (another terminal)
cd pulselink-client
cp .env.example .env.local
npm install
npm run dev            # Turbopack on :3000
```

Seed the admin user:

```bash
cd pulselink-server
npm run seed
```

## Production deployment

**Client (Vercel):** import `pulselink-client`, set the env vars above, build command `npm run build`. Point `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_BETTER_AUTH_URL` at your server origin.

**Server (Render / Railway / fly.io):** import `pulselink-server`, set env vars, start command `npm start` (builds via `npm run build` then `node dist/index.js`). Ensure MongoDB is reachable (MongoDB Atlas or self-hosted) and configure CORS origins accordingly.

## Commands

```
npm run build      # production build (client & server)
npm run lint       # if configured
npm run typecheck  # tsc --noEmit
```

## Commit conventions

Commits are prefixed by scope: `feat(client): ...` / `feat(server): ...` / `fix(client): ...`.
