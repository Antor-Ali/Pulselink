# PulseLink Server

Express + TypeScript API for PulseLink.

## Local development

```bash
npm install
npm run dev
```

The API starts on `http://localhost:5000` by default.

## Endpoints (Phase 02)

- `GET /` - welcome message
- `GET /api/health` - health check (no database required)

## Scripts

- `npm run dev` - start development server with tsx watch
- `npm run build` - compile TypeScript to `dist/`
- `npm run start` - run compiled server
- `npm run lint` - run ESLint

## Environment variables

Copy `.env.example` to `.env` and adjust values for local development.
