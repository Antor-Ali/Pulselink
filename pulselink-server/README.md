# PulseLink Server

Express + TypeScript API for PulseLink.

## Local development

```bash
npm install
npm run dev
```

The API starts on `http://localhost:5000` by default.

## Endpoints (Phase 03)

- `GET /` - API welcome/liveness message
- `GET /api/health` - readiness check (reports MongoDB connection state)

## Scripts

- `npm run dev` - start development server with tsx watch
- `npm run build` - compile TypeScript to `dist/`
- `npm run start` - run compiled server
- `npm run lint` - run ESLint

## Environment variables

Copy `.env.example` to `.env` and configure local values.

Required for Phase 03:

- `MONGODB_URI` - MongoDB connection string
- `DB_NAME` - database name
- `PORT` - API port
- `CLIENT_URL` - frontend origin for CORS
- `ALLOWED_ORIGINS` (optional) - comma-separated extra allowed origins

The server will validate environment variables at startup and will only start listening after a successful MongoDB connection.
