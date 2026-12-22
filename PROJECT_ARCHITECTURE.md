# PulseLink — Project Architecture & Planning (Phase 01)

> **Project:** PulseLink (Blood Donation Application)  
> **Phase:** 01 — Architecture & Planning only  
> **Status:** Planning complete. **No implementation started.**  
> **Requested rule:** Stop after architecture/planning. Do not implement frontend/backend until Phase 02 is explicitly requested.

---

## Table of Contents

1. [Requirement Analysis](#1-requirement-analysis)
2. [Project Architecture & Repository Structure](#2-project-architecture--repository-structure)
3. [Database Design (MongoDB)](#3-database-design-mongodb)
4. [Backend Architecture (Express.js)](#4-backend-architecture-expressjs)
5. [Frontend Architecture (Next.js App Router)](#5-frontend-architecture-nextjs-app-router)
6. [API Endpoint Plan](#6-api-endpoint-plan)
7. [Security Plan](#7-security-plan)
8. [GitHub Commit Strategy](#8-github-commit-strategy)
9. [Development Roadmap](#9-development-roadmap)
10. [First Practical Development Step](#10-first-practical-development-step)

---

## 1. Requirement Analysis

This section is based on the features you listed. In a real assignment, the official PDF/rubric is the final source of truth; if the assignment document adds extra rules (specific fields, page names, or bonus marks), we should align Phase 02 with it.

### 1.1 Mandatory Requirements (from your brief)

| Area | Mandatory requirement | Notes |
|---|---|---|
| Public | Public homepage | Landing page with clear CTA, sections, responsive design |
| Auth | User registration and login | Secure auth flow; store user role/status |
| Auth | JWT authentication | Protected backend APIs must verify JWT |
| Auth | Role-based access control / authorization | Donor, Volunteer, Admin permissions enforced on backend |
| Dashboard | Donor dashboard | Donor-specific overview and actions |
| Dashboard | Admin dashboard | Admin management and statistics |
| Dashboard | Volunteer dashboard | Volunteer-limited management capabilities |
| Profile | Profile management | View/update profile, avatar upload via ImageBB |
| Donation | Donation request management | Create/read/update/delete or manage requests based on role |
| Donation | Donation status management | Status flow: pending → inprogress → done/canceled |
| Search | Donor search | Search donors by criteria |
| Search | District and upazila filtering | Location-based filtering (Bangladesh districts/upazilas) |
| Funding | Funding system | SSLcommerz payment flow for funding/donations to org |
| AI | AI-powered chatbot | User assistance/chat experience (scoped safely) |
| UI | Responsive UI | Mobile/tablet/desktop support |
| Deployment | Production deployment | Frontend on Vercel, Backend on Render |
| Quality | Secure config | No secrets in code; env vars only |

### 1.2 Optional / Enhancing Requirements (recommended, not assumed mandatory)

These improve quality but should only be built after mandatory features are stable (or if the assignment rubric awards marks for them):

| Item | Why optional | Recommendation |
|---|---|---|
| Email verification / password reset | Not listed explicitly | Add only if assignment requires; otherwise keep as post-MVP |
| Admin audit logs | Useful for tracking admin actions | Nice-to-have |
| Pagination, sorting, advanced filters | Not listed, but improves UX | Implement where lists grow (donation requests, funding) |
| Dark mode / theme toggle | Not listed | Optional polish |
| Notifications (in-app/email) | Not listed | Optional; can be Phase-later |
| Rate limiting on chatbot | Not listed but good practice | Recommended for production safety |
| Unit/integration tests | Not listed | Recommended for confidence; keep lightweight |
| PWA/offline support | Not listed | Not needed |
| Multi-language (BN/EN) | Not listed | Optional |

### 1.3 Roles & Permissions (high-level)

| Capability | Donor | Volunteer | Admin |
|---|---|---|---|
| Register/login | Yes | Usually created/promoted by admin (decision below) | Created/seeded/promoted securely |
| View/update own profile | Yes | Yes | Yes |
| Create donation request | Yes | Optional (usually donor/admin) | Yes |
| View own donation requests | Yes | Yes (if owns) | Yes (all) |
| View all donation requests | No | Yes (limited management) | Yes |
| Update donation status | Own/inprogress rules | Yes (status updates) | Yes |
| Delete donation request | Own (if allowed) / Admin | Usually no | Yes |
| Manage users (role/status) | No | No | Yes |
| Block/unblock user | No | No | Yes |
| Search donors | Public/Authenticated (design choice) | Yes | Yes |
| Give funding | Yes/authenticated user | Yes | Yes |
| View funding history | Own | Own/all depending on rule | All |
| View dashboard statistics | Own stats | Operational stats | Full stats |
| Use chatbot | Public/authenticated | Yes | Yes |

**Design decision (to confirm in Phase 02):** Volunteers are typically *promoted by Admin* from existing users, not self-registered as volunteer/admin. This prevents privilege escalation.

### 1.4 Core User Flows

1. **Registration:** User registers as donor (default role=`donor`, status=`active`) → profile created in MongoDB → can log in.
2. **Login:** User logs in → Better Auth session/token established → frontend loads role-based dashboard.
3. **Protected dashboard:** User refreshes page → session/JWT is re-validated → same private route remains accessible.
4. **Create donation request:** Donor submits request (recipient, district, upazila, hospital, date, time, message) → status=`pending`.
5. **Respond to request:** Another donor volunteers → status becomes `inprogress` (stores donor info).
6. **Complete/cancel:** Donor/admin/authorized volunteer marks `done` or `canceled`.
7. **Donor search:** User filters by blood group, district, upazila → sees matching active donors.
8. **Funding:** User enters amount → SSLcommerz payment initiated → success/fail/IPN updates funding record.
9. **Chatbot:** User asks app-related questions (how to donate, eligibility, request help) → AI responds; no secrets or unauthorized data exposed.

---

## 2. Project Architecture & Repository Structure

### 2.1 Why Two Separate Repositories

We will use **two repositories**:

- `pulselink-client` — Next.js frontend (UI, forms, dashboard pages, client-side API calls)
- `pulselink-server` — Express.js backend (API, auth verification, DB, payments, business rules)

**Why this is professional/scalable:**
- **Separation of concerns:** UI and API evolve independently.
- **Independent deployment:** Vercel for client, Render for server.
- **Clear security boundary:** Secrets stay on server; client only uses public config.
- **Team-friendly:** Frontend/backend can be worked on in parallel.
- **Simpler debugging:** API issues and UI issues are isolated.

### 2.2 High-Level System Architecture

```text
[Browser / User]
      |
      | HTTPS
      v
[Next.js App (Vercel) - pulselink-client]
  - Pages/UI (App Router)
  - Better Auth client/session handling
  - Form validation (React Hook Form + Zod)
  - Calls backend API with credentials/JWT
      |
      | HTTPS (REST JSON)
      v
[Express API (Render) - pulselink-server]
  - Auth middleware (JWT verification)
  - Role authorization middleware
  - Validation middleware (Zod)
  - Controllers -> Services -> Models
      |                    |                \
      |                    |                 \--> [ImageBB API] (avatar upload)
      |                    |                 \--> [SSLcommerz API] (funding)
      |                    |                 \--> [AI Provider API] (chatbot)
      v
[MongoDB Atlas]
  - users
  - donationRequests
  - fundings
  - contactMessages
```

### 2.3 `pulselink-client` (Frontend) Folder Structure

```text
pulselink-client/
├── .env.example
├── .env.local                  # local only, never commit
├── .gitignore
├── README.md
├── components.json             # shadcn/ui config
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tailwind.config.ts          # if needed by chosen Tailwind/shadcn setup
├── tsconfig.json
├── public/
│   ├── images/
│   ├── icons/
│   └── favicon.ico
└── src/
    ├── app/
    │   ├── (public)/
    │   │   ├── layout.tsx
    │   │   ├── page.tsx                    # Home
    │   │   ├── search-donors/page.tsx
    │   │   ├── donation-requests/page.tsx  # public/visible pending requests (as per assignment)
    │   │   ├── funding/page.tsx
    │   │   ├── blog/page.tsx               # optional/static if needed
    │   │   └── contact/page.tsx
    │   ├── (auth)/
    │   │   ├── layout.tsx
    │   │   ├── login/page.tsx
    │   │   └── register/page.tsx
    │   ├── (dashboard)/
    │   │   ├── layout.tsx                  # dashboard shell + auth guard
    │   │   ├── dashboard/page.tsx          # role-based redirect/overview
    │   │   ├── dashboard/profile/page.tsx
    │   │   ├── dashboard/donor/
    │   │   │   ├── page.tsx
    │   │   │   ├── my-donation-requests/page.tsx
    │   │   │   └── create-donation-request/page.tsx
    │   │   ├── dashboard/volunteer/
    │   │   │   ├── page.tsx
    │   │   │   └── all-blood-donation-requests/page.tsx
    │   │   └── dashboard/admin/
    │   │       ├── page.tsx
    │   │       ├── all-users/page.tsx
    │   │       ├── all-blood-donation-requests/page.tsx
    │   │       └── funding/page.tsx
    │   ├── api/                            # only if using Next.js route handlers for Better Auth/proxy
    │   │   └── auth/[...all]/route.ts
    │   ├── error.tsx
    │   ├── loading.tsx
    │   ├── not-found.tsx
    │   ├── layout.tsx
    │   └── globals.css
    ├── components/
    │   ├── ui/                             # shadcn/ui components
    │   ├── shared/
    │   │   ├── Navbar.tsx
    │   │   ├── Footer.tsx
    │   │   ├── Container.tsx
    │   │   ├── SectionHeading.tsx
    │   │   ├── LoadingSpinner.tsx
    │   │   ├── EmptyState.tsx
    │   │   └── ConfirmDialog.tsx
    │   ├── forms/
    │   │   ├── LoginForm.tsx
    │   │   ├── RegisterForm.tsx
    │   │   ├── ProfileForm.tsx
    │   │   ├── DonationRequestForm.tsx
    │   │   └── DonorSearchForm.tsx
    │   ├── dashboard/
    │   │   ├── Sidebar.tsx
    │   │   ├── DashboardHeader.tsx
    │   │   ├── StatsCards.tsx
    │   │   ├── RoleGuard.tsx
    │   │   └── DataTable.tsx
    │   ├── charts/
    │   │   └── DashboardCharts.tsx
    │   └── chatbot/
    │       ├── ChatWidget.tsx
    │       └── ChatMessage.tsx
    ├── hooks/
    │   ├── useAuth.ts
    │   ├── useRole.ts
    │   ├── useDebounce.ts
    │   └── useApi.ts
    ├── lib/
    │   ├── auth-client.ts                 # Better Auth client config
    │   ├── api-client.ts                  # fetch/axios wrapper
    │   ├── env.ts                         # typed public env access
    │   ├── utils.ts
    │   └── constants.ts
    ├── services/
    │   ├── auth.service.ts
    │   ├── user.service.ts
    │   ├── donation-request.service.ts
    │   ├── funding.service.ts
    │   └── chatbot.service.ts
    ├── types/
    │   ├── user.ts
    │   ├── donation-request.ts
    │   ├── funding.ts
    │   ├── api.ts
    │   └── index.ts
    ├── validations/
    │   ├── auth.schema.ts
    │   ├── profile.schema.ts
    │   ├── donation-request.schema.ts
    │   └── funding.schema.ts
    ├── data/
    │   ├── districts.ts / districts.json
    │   └── upazilas.ts / upazilas.json
    └── providers/
        ├── AuthProvider.tsx
        └── QueryProvider.tsx               # optional, if using TanStack Query
```

#### Client folder responsibilities

| Path | Responsibility |
|---|---|
| `src/app` | App Router routes, layouts, pages, loading/error states |
| `src/app/(public)` | Public pages (home, search, public requests, funding entry) |
| `src/app/(auth)` | Login/register pages |
| `src/app/(dashboard)` | Protected dashboard pages grouped by role |
| `src/app/api/auth/[...all]` | Better Auth handler (if using Next route handler pattern) |
| `src/components/ui` | Reusable shadcn/ui primitives |
| `src/components/shared` | App-wide shared UI (navbar/footer/container) |
| `src/components/forms` | Form UI components wired to React Hook Form + Zod |
| `src/components/dashboard` | Dashboard shell, guards, tables, stats |
| `src/hooks` | Reusable client hooks (auth state, debounce, etc.) |
| `src/lib` | Core utilities: API client, env parsing, auth client |
| `src/services` | API call functions grouped by domain (no UI) |
| `src/types` | Shared TypeScript types/interfaces |
| `src/validations` | Zod schemas for forms/request payloads |
| `src/data` | Static district/upazila data for filters/forms |
| `src/providers` | App-level providers (auth/query/theme if needed) |

### 2.4 `pulselink-server` (Backend) Folder Structure

```text
pulselink-server/
├── .env.example
├── .env                        # local only, never commit
├── .gitignore
├── README.md
├── package.json
├── tsconfig.json
├── vercel.json / render.yaml   # optional deployment config (choose one as needed)
└── src/
    ├── server.ts               # boots app + DB connection
    ├── app.ts                  # Express app setup
    ├── config/
    │   ├── index.ts            # env loading/validation
    │   ├── db.ts               # MongoDB connection
    │   ├── cors.ts
    │   └── sslcommerz.ts
    ├── modules/
    │   ├── auth/
    │   │   ├── auth.controller.ts
    │   │   ├── auth.service.ts
    │   │   ├── auth.route.ts
    │   │   ├── auth.validation.ts
    │   │   └── auth.interface.ts
    │   ├── user/
    │   │   ├── user.model.ts
    │   │   ├── user.interface.ts
    │   │   ├── user.controller.ts
    │   │   ├── user.service.ts
    │   │   ├── user.route.ts
    │   │   └── user.validation.ts
    │   ├── donation-request/
    │   │   ├── donation-request.model.ts
    │   │   ├── donation-request.interface.ts
    │   │   ├── donation-request.controller.ts
    │   │   ├── donation-request.service.ts
    │   │   ├── donation-request.route.ts
    │   │   └── donation-request.validation.ts
    │   ├── funding/
    │   │   ├── funding.model.ts
    │   │   ├── funding.interface.ts
    │   │   ├── funding.controller.ts
    │   │   ├── funding.service.ts
    │   │   ├── funding.route.ts
    │   │   └── funding.validation.ts
    │   ├── stats/
    │   │   ├── stats.controller.ts
    │   │   ├── stats.service.ts
    │   │   └── stats.route.ts
    │   ├── contact/
    │   │   ├── contact.model.ts
    │   │   ├── contact.interface.ts
    │   │   ├── contact.controller.ts
    │   │   ├── contact.service.ts
    │   │   ├── contact.route.ts
    │   │   └── contact.validation.ts
    │   └── chatbot/
    │       ├── chatbot.controller.ts
    │       ├── chatbot.service.ts
    │       ├── chatbot.route.ts
    │       └── chatbot.validation.ts
    ├── middlewares/
    │   ├── auth.ts                 # JWT/session verification
    │   ├── authorize.ts            # role-based guard
    │   ├── validateRequest.ts      # Zod validation
    │   ├── globalErrorHandler.ts
    │   ├── notFound.ts
    │   └── rateLimiter.ts          # optional but recommended
    ├── utils/
    │   ├── catchAsync.ts
    │   ├── sendResponse.ts
    │   ├── AppError.ts
    │   ├── jwt.ts
    │   ├── pick.ts
    │   └── pagination.ts
    ├── types/
    │   ├── express.d.ts            # extends Request with user
    │   └── index.ts
    ├── constants/
    │   ├── roles.ts
    │   ├── userStatus.ts
    │   └── donationStatus.ts
    └── routes/
        └── index.ts                # mounts all module routes
```

#### Server folder responsibilities

| Path | Responsibility |
|---|---|
| `src/server.ts` | Entry point: load env, connect DB, start server |
| `src/app.ts` | Express app config (middlewares, routes, error handlers) |
| `src/config` | Environment/configuration and external service setup |
| `src/modules/*` | Feature modules (model + business logic + HTTP layer) |
| `src/modules/*/*.route.ts` | Endpoint definitions for a feature |
| `src/modules/*/*.controller.ts` | Request/response handling only (no heavy business logic) |
| `src/modules/*/*.service.ts` | Business logic and DB operations |
| `src/modules/*/*.model.ts` | Mongoose schema/model |
| `src/modules/*/*.validation.ts` | Zod schemas for params/query/body |
| `src/middlewares` | Auth, role checks, validation, errors, 404 |
| `src/utils` | Reusable helpers (async wrapper, response format, JWT) |
| `src/types` | TypeScript type declarations (including Express request user) |
| `src/constants` | Enums/constants to avoid magic strings |
| `src/routes/index.ts` | Central route registry (`/api/v1/...`) |

---

## 3. Database Design (MongoDB)

We will use **MongoDB + Mongoose**. The design is normalized enough for clarity, but still Mongo-friendly.

### 3.1 Collections Overview

| Collection | Purpose |
|---|---|
| `users` | Stores all users (donor/volunteer/admin), profile, role, status |
| `donationrequests` | Stores blood donation requests and lifecycle status |
| `fundings` | Stores funding/payment records and SSLcommerz transaction state |
| `contactmessages` | Stores messages submitted from contact form |

### 3.2 `users` Collection

**Purpose:** Authentication identity + profile + authorization role/status.

| Field | Type | Required | Default | Notes |
|---|---|---|---:|---|
| `_id` | ObjectId | Yes | auto | Primary key |
| `name` | String | Yes | - | Full name |
| `email` | String | Yes | - | Unique, lowercase, trimmed |
| `passwordHash` | String | Conditional | - | Required for credential-based auth; never store plain password |
| `avatar` | String | No | `""` | ImageBB URL |
| `bloodGroup` | String | Yes (donor profile) | - | `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-` |
| `district` | String | Yes | - | District name/id (match static dataset) |
| `upazila` | String | Yes | - | Upazila name/id |
| `role` | String enum | Yes | `donor` | `donor`, `volunteer`, `admin` |
| `status` | String enum | Yes | `active` | `active`, `blocked` |
| `phone` | String | No | `""` | Optional contact number |
| `lastLoginAt` | Date | No | - | Useful for admin/audit |
| `createdAt` | Date | Yes | auto | Mongoose timestamp |
| `updatedAt` | Date | Yes | auto | Mongoose timestamp |

**Indexes:**
- `email` unique index
- `role` index
- `status` index
- compound index `{ bloodGroup: 1, district: 1, upazila: 1, status: 1 }` for donor search
- optional text index `{ name: "text", email: "text" }` for admin user search

**Important note (Better Auth + backend JWT):**
- Better Auth may manage its own auth collections depending on adapter configuration.
- Our application still needs an application `users` collection (or a clear mapping) for role, status, blood group, district, upazila, and dashboard/profile features.
- In Phase 02 we will choose one of two explicit patterns:
  1. **Single source of truth:** Use Better Auth + Mongo adapter collections and extend user profile fields in the same user record.
  2. **Split identity/profile:** Better Auth handles identity; `users` stores app profile/role/status linked by `authUserId/email`. (Only if needed.)
- The final choice will be documented before implementation to avoid duplicate/conflicting user records.

### 3.3 `donationrequests` Collection

**Purpose:** Donation request created by donors/admin and managed through status lifecycle.

| Field | Type | Required | Default | Notes |
|---|---|---:|---|---|
| `_id` | ObjectId | Yes | auto | Primary key |
| `requesterId` | ObjectId (ref `users`) | Yes | - | Request creator |
| `requesterName` | String | Yes | - | Snapshot for easy display |
| `requesterEmail` | String | Yes | - | Snapshot for easy display |
| `recipientName` | String | Yes | - | Patient/recipient name |
| `recipientDistrict` | String | Yes | - | District |
| `recipientUpazila` | String | Yes | - | Upazila |
| `hospitalName` | String | Yes | - | Hospital |
| `fullAddress` | String | Yes | - | Address line |
| `bloodGroup` | String | Yes | - | Requested blood group |
| `donationDate` | String/Date | Yes | - | Date (store consistently; prefer ISO date string or Date) |
| `donationTime` | String | Yes | - | Time slot |
| `requestMessage` | String | Yes | - | Reason/details |
| `status` | String enum | Yes | `pending` | `pending`, `inprogress`, `done`, `canceled` |
| `donorId` | ObjectId (ref `users`) | No | `null` | Set when a donor accepts |
| `donorName` | String | No | `""` | Snapshot |
| `donorEmail` | String | No | `""` | Snapshot |
| `isDeleted` | Boolean | No | `false` | Soft delete option (safer than hard delete) |
| `createdAt` | Date | Yes | auto | Timestamp |
| `updatedAt` | Date | Yes | auto | Timestamp |

**Indexes:**
- `requesterId`
- `status`
- `donorId`
- compound `{ status: 1, recipientDistrict: 1, recipientUpazila: 1, bloodGroup: 1 }`
- compound `{ requesterId: 1, createdAt: -1 }` for "my requests"
- `createdAt` descending for recent requests

**Status transition rules (enforced in service layer):**
- `pending` → `inprogress` (when donor confirms donation)
- `inprogress` → `done` (donation completed)
- `inprogress` → `canceled` (canceled by authorized user)
- No invalid jumps (e.g., `pending` → `done` directly) unless explicitly allowed by assignment.

### 3.4 `fundings` Collection

**Purpose:** Track funding attempts and confirmed payments.

| Field | Type | Required | Default | Notes |
|---|---|---:|---|---|
| `_id` | ObjectId | Yes | auto | Primary key |
| `userId` | ObjectId (ref `users`) | No | `null` | Null if guest funding is allowed; prefer authenticated |
| `donorName` | String | Yes | - | Name shown in funding list |
| `donorEmail` | String | Yes | - | Email for receipt/tracking |
| `amount` | Number | Yes | - | In BDT (or configured currency) |
| `currency` | String | Yes | `BDT` | Currency code |
| `transactionId` | String | Yes | - | Unique gateway transaction ID |
| `paymentMethod` | String | No | `""` | From gateway response |
| `status` | String enum | Yes | `pending` | `pending`, `success`, `failed`, `canceled` |
| `gateway` | String | Yes | `sslcommerz` | Future-proofing |
| `sessionKey` | String | No | `""` | SSLcommerz session key |
| `gatewayResponse` | Object | No | `{}` | Sanitized gateway payload (no secrets) |
| `paidAt` | Date | No | - | Set on success |
| `createdAt` | Date | Yes | auto | Timestamp |
| `updatedAt` | Date | Yes | auto | Timestamp |

**Indexes:**
- `transactionId` unique index
- `userId`
- `status`
- `createdAt` descending

### 3.5 `contactmessages` Collection

**Purpose:** Store contact form submissions for admin review.

| Field | Type | Required | Default | Notes |
|---|---|---:|---|---|
| `_id` | ObjectId | Yes | auto | Primary key |
| `name` | String | Yes | - | Sender name |
| `email` | String | Yes | - | Sender email |
| `subject` | String | No | `""` | Optional subject |
| `message` | String | Yes | - | Message body |
| `status` | String enum | Yes | `new` | `new`, `read`, `resolved` |
| `createdAt` | Date | Yes | auto | Timestamp |
| `updatedAt` | Date | Yes | auto | Timestamp |

**Indexes:**
- `status`
- `createdAt` descending

### 3.6 Relationship Diagram (logical)

```text
users (1) ------------------- (many) donationrequests
  |  _id                         requesterId / donorId

users (1) ------------------- (many) fundings
  |  _id                         userId

contactmessages (standalone; no required user reference)
```

**Why references are simple:** This app's relationships are straightforward. We store a few snapshot fields (name/email) on requests/fundings to make list UIs fast and readable even if user profile changes later.

---

## 4. Backend Architecture (Express.js)

### 4.1 Architecture Style

We will use a **modular, layered architecture**:

`Route -> Middleware(s) -> Controller -> Service -> Model/External API`

**Why this works well for beginners and teams:**
- **Route:** maps URL + HTTP method to controller.
- **Middleware:** checks auth, role, validation before controller runs.
- **Controller:** reads request, calls service, returns response.
- **Service:** contains business rules (the real logic).
- **Model:** defines DB shape and talks to MongoDB.

This prevents "fat controllers" and makes testing/debugging easier.

### 4.2 Request Lifecycle (example)

Example: `PATCH /api/v1/donation-requests/:id/status`

1. Request hits route.
2. `auth` middleware verifies JWT/session token.
3. `authorize('admin','volunteer','donor')` checks role.
4. `validateRequest(...)` validates params/body with Zod.
5. Controller calls `donationRequestService.updateStatus(...)`.
6. Service checks ownership/role rules and valid status transition.
7. Service updates MongoDB.
8. `sendResponse()` returns consistent JSON.
9. Errors go to `globalErrorHandler`.

### 4.3 Authentication & JWT Verification Plan

The stack includes **Better Auth** and also requires **JWT verification for protected backend APIs**. We will make this explicit in Phase 02:

**Planned approach (recommended):**
- Better Auth manages authentication flow on the client/auth layer (register/login/session).
- Backend issues/verifies a **JWT access token** (or verifies Better Auth-issued token/JWT plugin token) for API authorization.
- Protected API requests send `Authorization: Bearer <token>`.
- `auth` middleware:
  - extracts token
  - verifies signature/expiry using server secret
  - loads user identity (id/email/role/status) from token payload or DB
  - attaches `req.user`
  - rejects missing/invalid/expired tokens with `401`

**Beginner-friendly rule:** Frontend "being logged in" is not enough. Every protected backend endpoint must verify the token itself.

### 4.4 Role Authorization

`authorize(...allowedRoles)` middleware runs after `auth`:

- Checks `req.user.role`
- If role not allowed → `403 Forbidden`
- If user status is `blocked` → `403` (or `401/403` by policy; we will use consistent `403` with clear message)

Role rules will be centralized in constants:

```text
ROLES = { DONOR: 'donor', VOLUNTEER: 'volunteer', ADMIN: 'admin' }
```

### 4.5 Validation & Error Handling

- **Zod** validates request `body`, `params`, and `query` before controllers.
- **Mongoose schema validation** acts as a second safety layer.
- **`catchAsync`** wraps async controllers to avoid repetitive try/catch.
- **`AppError`** is a custom error class with `statusCode` and message.
- **`globalErrorHandler`** formats all errors consistently:

```json
{
  "success": false,
  "message": "Validation error",
  "errorSources": [{ "path": "email", "message": "Invalid email" }],
  "stack": "only in development"
}
```

### 4.6 Standard API Response Shape

Success:
```json
{
  "success": true,
  "message": "Donation requests retrieved successfully",
  "meta": { "page": 1, "limit": 10, "total": 120, "totalPage": 12 },
  "data": []
}
```

Error:
```json
{
  "success": false,
  "message": "Unauthorized access",
  "errorSources": [],
  "stack": null
}
```

### 4.7 Backend Environment Variables (planned)

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:3000
MONGODB_URI=
JWT_ACCESS_SECRET=
JWT_ACCESS_EXPIRES_IN=7d
JWT_REFRESH_SECRET=
JWT_REFRESH_EXPIRES_IN=30d
BETTER_AUTH_SECRET=
IMAGEBB_API_KEY=
SSLCOMMERZ_STORE_ID=
SSLCOMMERZ_STORE_PASSWORD=
SSLCOMMERZ_IS_LIVE=false
SSLCOMMERZ_SUCCESS_URL=
SSLCOMMERZ_FAIL_URL=
SSLCOMMERZ_CANCEL_URL=
SSLCOMMERZ_IPN_URL=
AI_PROVIDER_API_KEY=
AI_PROVIDER_MODEL=
```

**Note:** Only variables actually used will be added. No secrets will be committed.

---

## 5. Frontend Architecture (Next.js App Router)

### 5.1 App Router Strategy

We will use Next.js App Router with route groups:

- `(public)` — pages visible to everyone
- `(auth)` — login/register
- `(dashboard)` — protected pages with dashboard layout

This keeps URLs clean while organizing layouts.

### 5.2 Rendering Strategy (planned)

| Page type | Rendering choice | Reason |
|---|---|---|
| Home/public marketing sections | Server Component where possible | Fast load/SEO |
| Search/filter pages | Client + server hybrid | Interactive filters |
| Auth forms | Client Component | Form state/validation |
| Dashboard pages | Client Component (protected) | Role-based dynamic data |
| Charts/stats widgets | Client Component | Recharts runs in browser |

### 5.3 Private Route / Refresh Persistence Plan

The assignment requires that private routes remain accessible after refresh when a valid session exists.

**Planned approach:**
- Use Better Auth session on client (`useSession` / auth client).
- `AuthProvider` loads session state once and exposes `user`, `session`, `isLoading`.
- Dashboard layout uses a guard:
  - while loading session: show loading skeleton/spinner (not redirect)
  - if no valid session: redirect to `/login?callbackUrl=...`
  - if session exists but role not allowed: redirect to `/dashboard` or unauthorized page
  - if blocked: show blocked message and block actions
- On refresh, Better Auth session is re-fetched from cookies/session endpoint; because we wait for loading state, user is not wrongly redirected.
- Backend APIs also verify JWT/token, so protected data stays secure even if UI is bypassed.

**Beginner-friendly explanation:** The page should *wait* for the auth check to finish before deciding "logged out". Without that wait, refresh can look like a logout.

### 5.4 State Management

Keep state simple:
- **Server/remote data:** fetch via service functions; optionally TanStack Query in Phase 02+ if needed for caching/invalidation.
- **Form state:** React Hook Form.
- **Validation:** Zod schemas (shared patterns where practical).
- **Global auth state:** AuthProvider/Better Auth hooks.
- **Local UI state:** `useState` for modals, filters, pagination.

We avoid heavy global state libraries unless complexity requires them.

### 5.5 Form & UI Standards

- React Hook Form + Zod for all major forms.
- shadcn/ui for accessible, consistent components.
- Tailwind for responsive layout.
- Framer Motion for small meaningful animations only (hero, cards, section reveals), not excessive motion.
- Reusable components for tables, stats cards, dialogs, and empty states.

### 5.6 Frontend Environment Variables (planned)

```env
NEXT_PUBLIC_APP_NAME=PulseLink
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000
MONGODB_URI=                      # only if Better Auth server config needs it in Next app
IMAGEBB_API_KEY=                  # server-side only if uploading via Next route; prefer backend upload
```

**Rule:** Only `NEXT_PUBLIC_*` vars are exposed to browser. Secrets stay server-side.

---

## 6. API Endpoint Plan

Base URL: `/api/v1`

### 6.1 Authentication

| Method | URL | Purpose | Required role | Expected request data |
|---|---|---|---|---|
| POST | `/auth/register` | Register a new donor account | Public | `name, email, password, avatar, bloodGroup, district, upazila` |
| POST | `/auth/login` | Login and receive token/session | Public | `email, password` |
| POST | `/auth/logout` | Logout/invalidate session (if applicable) | Authenticated | none (cookie/token context) |
| GET | `/auth/me` | Get current authenticated user profile | Authenticated | none |
| POST | `/auth/refresh-token` | Refresh access token (if refresh flow used) | Authenticated (refresh token) | cookie or `refreshToken` |

*Note:* Exact auth endpoints may be adjusted to match Better Auth integration chosen in Phase 02, but protected API JWT verification will still be implemented.

### 6.2 Users

| Method | URL | Purpose | Required role | Expected request data |
|---|---|---|---|---|
| GET | `/users` | Get all users (admin management) | Admin | query: `page, limit, search, status, role` |
| GET | `/users/:id` | Get single user by ID | Admin (or self via separate rule) | params: `id` |
| GET | `/users/profile/me` | Get own profile | Authenticated | none |
| PATCH | `/users/profile/me` | Update own profile | Authenticated | `name, avatar, bloodGroup, district, upazila, phone` |
| PATCH | `/users/:id/role` | Change user role | Admin | params: `id`, body: `role` |
| PATCH | `/users/:id/status` | Block/unblock user | Admin | params: `id`, body: `status` |
| GET | `/users/donors/search` | Search donors for donation | Public (or Authenticated, per assignment) | query: `bloodGroup, district, upazila, page, limit` |

### 6.3 Donation Requests

| Method | URL | Purpose | Required role | Expected request data |
|---|---|---|---|---|
| POST | `/donation-requests` | Create donation request | Donor (and/or Admin if allowed) | `recipientName, recipientDistrict, recipientUpazila, hospitalName, fullAddress, bloodGroup, donationDate, donationTime, requestMessage` |
| GET | `/donation-requests` | Get donation requests (public/all management with filters) | Public for pending list; Admin/Volunteer for full management | query: `status, bloodGroup, district, upazila, requesterId, page, limit, sort` |
| GET | `/donation-requests/my` | Get logged-in donor's requests | Donor | query: `status, page, limit` |
| GET | `/donation-requests/:id` | Get donation request details | Authenticated (or public if assignment requires) | params: `id` |
| PATCH | `/donation-requests/:id` | Update donation request details | Owner Donor / Admin | params: `id`, body: editable request fields |
| PATCH | `/donation-requests/:id/status` | Update donation status | Owner Donor / Volunteer / Admin (rule-based) | params: `id`, body: `status`, optional donor confirmation data |
| PATCH | `/donation-requests/:id/donate` | Confirm donation (pending → inprogress) | Donor (not requester, active only) | params: `id`, body: `donorName, donorEmail` (or from token) |
| DELETE | `/donation-requests/:id` | Delete donation request | Owner Donor / Admin | params: `id` |

### 6.4 Donor Search (convenience/public endpoint)

| Method | URL | Purpose | Required role | Expected request data |
|---|---|---|---|---|
| GET | `/search/donors` | Public donor search with district/upazila/blood group filters | Public | query: `bloodGroup, district, upazila` |

*Note:* This can be an alias of `/users/donors/search` to keep API readable.

### 6.5 Funding

| Method | URL | Purpose | Required role | Expected request data |
|---|---|---|---|---|
| POST | `/fundings/init` | Initialize SSLcommerz payment session | Authenticated (recommended) | `amount, donorName, donorEmail, phone?` |
| POST | `/fundings/success/:transactionId` | SSLcommerz success callback | Gateway callback (validated) | SSLcommerz payload + `transactionId` param |
| POST | `/fundings/fail/:transactionId` | SSLcommerz fail callback | Gateway callback (validated) | SSLcommerz payload + `transactionId` param |
| POST | `/fundings/cancel/:transactionId` | SSLcommerz cancel callback | Gateway callback (validated) | SSLcommerz payload + `transactionId` param |
| POST | `/fundings/ipn` | SSLcommerz IPN (server-to-server confirmation) | Gateway callback (validated) | SSLcommerz IPN payload |
| GET | `/fundings` | Get funding records | Admin (all), User (own via query/own endpoint) | query: `page, limit, status` |
| GET | `/fundings/my` | Get logged-in user's funding history | Authenticated | query: `page, limit` |
| GET | `/fundings/summary` | Get total funding amount/stats | Admin | none |

### 6.6 Statistics

| Method | URL | Purpose | Required role | Expected request data |
|---|---|---|---|---|
| GET | `/stats/overview` | Dashboard stats (users, requests, funding totals) | Admin / Volunteer (role-filtered) | none |
| GET | `/stats/donor/me` | Donor's own request stats | Donor | none |

### 6.7 Contact Messages

| Method | URL | Purpose | Required role | Expected request data |
|---|---|---|---|---|
| POST | `/contact-messages` | Submit contact message | Public | `name, email, subject?, message` |
| GET | `/contact-messages` | List contact messages | Admin | query: `page, limit, status` |
| PATCH | `/contact-messages/:id/status` | Update message status | Admin | params: `id`, body: `status` |

### 6.8 Chatbot

| Method | URL | Purpose | Required role | Expected request data |
|---|---|---|---|---|
| POST | `/chatbot/message` | Send user message and get AI response | Public (rate-limited) | `message, conversationId?`, optional context |

**Chatbot safety rule:** The chatbot only receives necessary context. It must not access secrets, raw tokens, or unauthorized user data.

---

## 7. Security Plan

### 7.1 Password Security

- Never store plain-text passwords.
- If credentials are handled by our backend, hash with **bcrypt** (or argon2) with safe salt rounds.
- If Better Auth handles credential hashing internally, do not duplicate/override insecurely; still enforce strong password validation.
- Password validation rules: minimum length, max length, no leading/trailing weirdness, clear error messages.

### 7.2 JWT Verification

- Use signed JWTs (`HS256` or stronger strategy chosen in implementation).
- Store secret in env (`JWT_ACCESS_SECRET`).
- Set token expiry (`JWT_ACCESS_EXPIRES_IN`).
- Verify on every protected route via middleware.
- Reject invalid signature, expired token, malformed token, missing token.
- Do not trust role/admin claims from frontend without server verification.

### 7.3 Role-Based Authorization

- Backend middleware enforces roles (not frontend only).
- Frontend role guards are for UX only (hide/show pages/buttons).
- Sensitive actions (role change, block user, status updates) always re-checked server-side.
- Use least privilege: volunteer gets only required permissions.

### 7.4 Blocked User Restrictions

- `status=blocked` users cannot perform protected actions.
- Block check occurs in auth middleware/service after token verification.
- Blocked users may be allowed to see a "blocked account" message but cannot create/manage requests or funding actions.
- Admin can unblock user.

### 7.5 Input Validation

- Validate all inputs with Zod on backend (body/query/params).
- Validate forms with Zod + React Hook Form on frontend.
- Enforce enums for role/status/blood group/donation status.
- Limit lengths for text fields (message, address, name).
- Sanitize/normalize emails (trim/lowercase).

### 7.6 MongoDB Injection Prevention

- Use Mongoose schema validation and typed queries.
- Never build raw queries directly from untrusted objects.
- Whitelist sortable/filterable fields (`pick()` utility).
- Reject unknown operators/keys where appropriate.
- Validate ObjectId params before querying.

### 7.7 CORS Configuration

- Allow only trusted client origins (`CLIENT_URL`, production Vercel domain).
- Enable credentials only if needed.
- Do not use wildcard `*` with credentials.
- Keep allowed methods/headers minimal.

### 7.8 Environment Variables

- `.env` and `.env.local` are gitignored.
- Commit `.env.example` files with key names only.
- Use config module to validate required env vars at startup.
- Separate dev/prod secrets (Render/Vercel dashboard).

### 7.9 SSLcommerz Payment Verification

The assignment specifies **SSLcommerz** for funding. (Stripe webhook verification is not applicable unless Stripe is added later.)

For SSLcommerz we will:
- Create payment session server-side only.
- Generate unique `transactionId` before redirecting to gateway.
- Store funding as `pending` first.
- Verify payment using SSLcommerz validation API/server-side check before marking `success`.
- Validate amount/currency/transactionId match our DB record.
- Handle success/fail/cancel/IPN idempotently (same transaction should not be processed twice).
- Never trust only browser redirect; confirm with server-side validation.

### 7.10 Protection Against Unauthorized Role Changes

- Registration endpoint forces default role to `donor`.
- `role` and `status` are ignored if sent by normal users during registration/profile update.
- Only Admin can call role/status update endpoints.
- Backend uses whitelist: only `donor|volunteer|admin` accepted.
- Prevent admin from accidentally demoting/blocking their own account without safeguards (optional safety check).

### 7.11 Additional API Hardening

- Helmet for secure HTTP headers.
- Rate limiting on auth/chatbot/contact endpoints.
- Request size limits (`express.json({ limit: '1mb' })`).
- Consistent error messages (no secret leakage / stack traces in production).
- Logging (request errors) without logging secrets/tokens.

---

## 8. GitHub Commit Strategy

### 8.1 Rules

- Use **meaningful commits** only (one logical change per commit).
- Do **not** create fake/empty commits.
- Commit after testing the feature/fix in that scope.
- Use conventional, descriptive messages.

### 8.2 Client-side Commits (20+) — `pulselink-client`

| # | Commit message | Scope |
|---:|---|---|
| 1 | `chore: initialize next.js typescript app with tailwind` | Project bootstrap |
| 2 | `chore: configure shadcn ui and base project utilities` | UI foundation |
| 3 | `feat: add public layout with responsive navbar and footer` | Public shell |
| 4 | `feat: build homepage hero and core landing sections` | Home page |
| 5 | `feat: add registration page with form validation` | Auth UI |
| 6 | `feat: add login page with form validation` | Auth UI |
| 7 | `feat: integrate better auth client and session provider` | Auth state |
| 8 | `feat: add protected dashboard layout and route guard` | Private routing |
| 9 | `feat: implement role-based dashboard navigation` | Role UX |
| 10 | `feat: create donor dashboard overview page` | Donor dashboard |
| 11 | `feat: add profile page with update form` | Profile |
| 12 | `feat: integrate imagebb avatar upload in profile form` | Avatar upload |
| 13 | `feat: add create donation request form` | Donation create |
| 14 | `feat: add my donation requests page with filters` | Donor requests |
| 15 | `feat: add admin users management table` | Admin users |
| 16 | `feat: add admin and volunteer donation request management pages` | Request management |
| 17 | `feat: implement donor search with district and upazila filters` | Donor search |
| 18 | `feat: add funding page and sslcommerz payment flow ui` | Funding |
| 19 | `feat: add dashboard statistics charts with recharts` | Stats UI |
| 20 | `feat: integrate ai chatbot widget and chat ui` | Chatbot |
| 21 | `fix: improve responsive layout and loading states` | Polish |
| 22 | `docs: add environment example and deployment notes` | Docs/deploy |

### 8.3 Server-side Commits (12+) — `pulselink-server`

| # | Commit message | Scope |
|---:|---|---|
| 1 | `chore: initialize express typescript server structure` | Project bootstrap |
| 2 | `chore: add env config database connection and error handling` | Core setup |
| 3 | `feat: add user model and authentication endpoints` | Auth base |
| 4 | `feat: implement jwt verification and role authorization middlewares` | Security |
| 5 | `feat: add user profile and admin user management apis` | Users |
| 6 | `feat: implement donation request crud apis` | Donation requests |
| 7 | `feat: add donation status workflow and role rules` | Status management |
| 8 | `feat: add donor search api with location filters` | Search |
| 9 | `feat: implement sslcommerz funding initialization and callbacks` | Funding |
| 10 | `feat: add dashboard statistics and contact message apis` | Stats/contact |
| 11 | `feat: add chatbot api endpoint with validation` | Chatbot |
| 12 | `chore: harden security cors validation and deployment config` | Hardening |
| 13 | `docs: add api documentation and environment example` | Docs |

---

## 9. Development Roadmap

Each phase is small, testable, and ends with a clear commit. No phase assumes future work is already done.

### Phase 02 — Project Bootstrap (Both Repos)

1. **Objective:** Create clean Next.js and Express TypeScript projects with base tooling.
2. **Files to create or modify:** `pulselink-client` base Next.js files, `pulselink-server` base Express TS files, `.gitignore`, `.env.example`, `README.md`, `tsconfig.json`, package manifests.
3. **Features to implement:** App boots locally; lint/typecheck scripts; folder skeleton.
4. **Dependencies required:** Next.js, React, TypeScript, Tailwind, Express, cors, dotenv, mongoose, ts-node-dev/nodemon, types.
5. **Testing instructions:** Run client dev server and server dev server; confirm both start without errors.
6. **Expected result:** Two separate repos/projects run locally.
7. **Git commit message:** `chore: initialize pulselink client and server projects`

### Phase 03 — Backend Core & Database Connection

1. **Objective:** Set up Express app structure, MongoDB connection, config, and global error handling.
2. **Files to create or modify:** `src/server.ts`, `src/app.ts`, `src/config/*`, `src/middlewares/globalErrorHandler.ts`, `src/middlewares/notFound.ts`, `src/utils/*`, `src/routes/index.ts`.
3. **Features to implement:** `/health` endpoint, DB connect, standard response/error format.
4. **Dependencies required:** mongoose, zod, http-status (optional), cookie-parser (optional).
5. **Testing instructions:** Start server; call `/health`; test unknown route returns 404 JSON; test DB connection logs.
6. **Expected result:** Stable backend foundation.
7. **Git commit message:** `chore: add server core config database and error handling`

### Phase 04 — User Model & Auth Foundation

1. **Objective:** Implement user schema and registration/login foundation.
2. **Files to create or modify:** `modules/user/*`, `modules/auth/*`, auth routes, validation schemas, JWT utils.
3. **Features to implement:** Register donor, login, get current user, password hashing/token issuance (per chosen Better Auth/JWT pattern).
4. **Dependencies required:** bcryptjs, jsonwebtoken, zod, better-auth/mongo adapter packages (as selected).
5. **Testing instructions:** Register user; verify DB record has hashed password/no plain password; login returns token/session; fetch `/auth/me`.
6. **Expected result:** Users can register/login securely.
7. **Git commit message:** `feat: implement user auth registration and login`

### Phase 05 — JWT/Auth Middleware & RBAC

1. **Objective:** Protect APIs and enforce role/status rules.
2. **Files to create or modify:** `middlewares/auth.ts`, `middlewares/authorize.ts`, `types/express.d.ts`, role constants.
3. **Features to implement:** JWT verification, blocked-user check, role guard.
4. **Dependencies required:** jsonwebtoken types/utilities.
5. **Testing instructions:** Call protected route without token (401), with invalid token (401), with wrong role (403), with blocked user (403), with valid admin token (200).
6. **Expected result:** Backend authorization works reliably.
7. **Git commit message:** `feat: add jwt authentication and role-based authorization`

### Phase 06 — User Profile & Admin User Management APIs

1. **Objective:** Support profile updates and admin user control.
2. **Files to create or modify:** `modules/user/*`, validations, routes index.
3. **Features to implement:** Get/update own profile, list users, change role, block/unblock.
4. **Dependencies required:** existing stack.
5. **Testing instructions:** Update profile as user; attempt role change as non-admin (403); admin changes role/status (200); blocked user cannot access protected action.
6. **Expected result:** User management APIs ready for dashboards.
7. **Git commit message:** `feat: add profile and admin user management endpoints`

### Phase 07 — Donation Request APIs

1. **Objective:** Implement donation request CRUD and ownership rules.
2. **Files to create or modify:** `modules/donation-request/*`, constants, route mount.
3. **Features to implement:** Create request, my requests, all requests, request details, update, delete.
4. **Dependencies required:** zod, mongoose.
5. **Testing instructions:** Donor creates request; donor sees own requests; donor cannot edit others' request; admin can view all.
6. **Expected result:** Donation request core works.
7. **Git commit message:** `feat: implement donation request management apis`

### Phase 08 — Donation Status Workflow

1. **Objective:** Enforce safe status transitions.
2. **Files to create or modify:** `donation-request.service.ts`, controller, validation, constants.
3. **Features to implement:** pending→inprogress→done/canceled rules; donor confirmation.
4. **Dependencies required:** existing stack.
5. **Testing instructions:** Accept pending request (becomes inprogress); mark done/canceled; verify invalid transitions are rejected.
6. **Expected result:** Status lifecycle is correct and protected.
7. **Git commit message:** `feat: enforce donation request status workflow`

### Phase 09 — Donor Search & Location Filtering

1. **Objective:** Implement donor search by blood group/district/upazila.
2. **Files to create or modify:** `modules/user/*` or `modules/search/*`, query utils, indexes.
3. **Features to implement:** Search endpoint with filters and pagination.
4. **Dependencies required:** existing stack.
5. **Testing instructions:** Query by blood group only, district+upazila, combined filters; confirm only active donors returned.
6. **Expected result:** Donor search meets assignment filtering requirement.
7. **Git commit message:** `feat: add donor search with district and upazila filters`

### Phase 10 — Funding (SSLcommerz) Backend

1. **Objective:** Implement secure funding payment lifecycle.
2. **Files to create or modify:** `modules/funding/*`, `config/sslcommerz.ts`, routes.
3. **Features to implement:** Init payment, success/fail/cancel/IPN handlers, validation, funding history/summary.
4. **Dependencies required:** SSLcommerz SDK or HTTP client (`axios`/`fetch`), uuid (optional).
5. **Testing instructions:** Use sandbox credentials; initiate payment; simulate success/fail/cancel; confirm DB status updates once and totals are correct.
6. **Expected result:** Funding flow works end-to-end in sandbox.
7. **Git commit message:** `feat: implement sslcommerz funding flow and verification`

### Phase 11 — Stats, Contact, Chatbot APIs

1. **Objective:** Add dashboard stats, contact messages, and chatbot endpoint.
2. **Files to create or modify:** `modules/stats/*`, `modules/contact/*`, `modules/chatbot/*`.
3. **Features to implement:** Overview stats, donor stats, contact CRUD/status, chatbot message endpoint.
4. **Dependencies required:** AI provider SDK/fetch; rate limiter middleware.
5. **Testing instructions:** Fetch stats for admin/donor; submit contact message; send chatbot prompt and verify safe response.
6. **Expected result:** Supporting APIs ready for frontend integration.
7. **Git commit message:** `feat: add stats contact and chatbot apis`

### Phase 12 — Frontend Foundation & Public Pages

1. **Objective:** Build Next.js app shell and public homepage.
2. **Files to create or modify:** `src/app/layout.tsx`, `(public)/*`, shared components, UI setup.
3. **Features to implement:** Responsive navbar/footer, hero, sections, CTA, basic SEO metadata.
4. **Dependencies required:** shadcn/ui, tailwind, framer-motion, lucide-react.
5. **Testing instructions:** Run dev server; check mobile/desktop layout; verify links and no console errors.
6. **Expected result:** Professional public homepage.
7. **Git commit message:** `feat: build public layout and homepage`

### Phase 13 — Frontend Auth (Register/Login) & Session Handling

1. **Objective:** Connect auth UI to backend/Better Auth and persist session.
2. **Files to create or modify:** `(auth)/*`, auth forms, `lib/auth-client.ts`, providers, services.
3. **Features to implement:** Register/login forms, validation, session loading, logout.
4. **Dependencies required:** better-auth client, react-hook-form, zod, @hookform/resolvers.
5. **Testing instructions:** Register/login; refresh page; confirm session persists; logout clears state.
6. **Expected result:** Auth works and survives refresh.
7. **Git commit message:** `feat: implement auth pages and session persistence`

### Phase 14 — Dashboard Shell, Role Guards & Profile

1. **Objective:** Build protected dashboard layout and profile management.
2. **Files to create or modify:** `(dashboard)/layout.tsx`, sidebar/header, profile page, role guard, profile service.
3. **Features to implement:** Role-based nav, protected routes, profile edit, avatar upload to ImageBB.
4. **Dependencies required:** image upload utility, shadcn components.
5. **Testing instructions:** Login as donor/admin; access dashboard; refresh on private route; update profile/avatar.
6. **Expected result:** Private dashboard and profile work correctly.
7. **Git commit message:** `feat: add dashboard layout role guards and profile management`

### Phase 15 — Donation Request UI (Donor/Volunteer/Admin)

1. **Objective:** Implement request creation and management screens.
2. **Files to create or modify:** donor/admin/volunteer request pages, forms, table components, services.
3. **Features to implement:** Create request, my requests, all requests, status updates, delete/edit actions by role.
4. **Dependencies required:** table/dialog components, toast/notification solution.
5. **Testing instructions:** Create request as donor; change status as volunteer/admin; verify UI updates and backend rules enforced.
6. **Expected result:** Donation request management works by role.
7. **Git commit message:** `feat: implement donation request dashboards and status actions`

### Phase 16 — Donor Search, Funding UI & Stats

1. **Objective:** Complete donor search, funding, and dashboard statistics.
2. **Files to create or modify:** search page, funding page, stats components, charts, services.
3. **Features to implement:** District/upazila filters, donor results, funding initiation/history, Recharts stats.
4. **Dependencies required:** recharts, SSLcommerz backend integration.
5. **Testing instructions:** Search donors by filters; run sandbox funding; verify funding list/total; confirm charts render.
6. **Expected result:** Major user-facing features complete.
7. **Git commit message:** `feat: add donor search funding flow and dashboard charts`

### Phase 17 — Chatbot, Polish, and Responsive QA

1. **Objective:** Add chatbot and finalize UX/responsive behavior.
2. **Files to create or modify:** chatbot components, API service, loading/error states, responsive styles.
3. **Features to implement:** Chat widget, safe AI responses, loading/empty/error states, mobile fixes.
4. **Dependencies required:** existing stack; AI API key configured.
5. **Testing instructions:** Test chatbot prompts; test on mobile/tablet widths; verify no broken layouts.
6. **Expected result:** App feels complete and responsive.
7. **Git commit message:** `feat: add ai chatbot and responsive ui polish`

### Phase 18 — Deployment & Production Verification

1. **Objective:** Deploy client/server and verify production config.
2. **Files to create or modify:** deployment configs, env docs, CORS/origin settings, README.
3. **Features to implement:** Vercel frontend deploy, Render backend deploy, MongoDB Atlas connection, production env vars.
4. **Dependencies required:** Vercel/Render accounts, Atlas cluster, SSLcommerz sandbox/live config.
5. **Testing instructions:** Test registration/login, private route refresh, donation CRUD, funding callback, chatbot in production.
6. **Expected result:** Production-ready deployment.
7. **Git commit message:** `chore: configure production deployment and environment settings`

---

## 10. First Practical Development Step

### Stop Point (Phase 01 complete)

Architecture and planning are complete. **No frontend/backend implementation has been started.**

### First practical development step (Phase 02, when you approve)

**Create the two separate project repositories/folders and bootstrap the base TypeScript setups:**

1. Create `pulselink-client` with Next.js (App Router) + TypeScript + Tailwind.
2. Create `pulselink-server` with Node/Express + TypeScript.
3. Add `.gitignore` and `.env.example` to both.
4. Add basic scripts (`dev`, `build`, `start`, `lint/typecheck` where applicable).
5. Run both locally to confirm they start before adding features.

**Why this is first:** It gives us a clean, working foundation. Every next feature (auth, DB, dashboards, payments) depends on a stable project skeleton and environment setup.

### Small decisions to confirm before Phase 02

- Do you want the two repos as **two folders inside this workspace** (`C:\Users\USER X\Documents\Pulselink\pulselink-client` and `...\pulselink-server`) or as separate GitHub repos cloned here?
- For Better Auth + "JWT verification for protected backend APIs": should we use **Better Auth for session/login on frontend and issue/verify JWT for Express APIs** (recommended hybrid), or do you want a pure custom JWT auth backend?
- Should volunteer accounts be **admin-promoted only** (recommended) or self-registerable?

**Reply with:** `Start Phase 02` (and your answers to the 3 questions above), and I will implement only Phase 02.