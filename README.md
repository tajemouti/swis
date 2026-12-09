<p align="center">
  <a href="https://ajrass.vercel.app" target="_blank" rel="noopener noreferrer">
    <img src="./docs/assets/ajrass-logo-3d.svg" alt="Ajrass Tajemouti" width="120" height="120" />
  </a>
</p>

# SWIS — Smart Waste Information System

Enterprise operational platform for municipal solid waste collection monitoring, live GPS fleet telemetry, PostGIS spatial queries, and RBAC-enforced dispatch workflows (Casablanca, Morocco).

## Monorepo Architecture

Two independent projects with no shared root `package.json`:

| Project | Stack | Status |
| :--- | :--- | :--- |
| **`swis-backend/`** | Node.js, Express, TypeScript, Prisma, PostgreSQL/PostGIS, Redis, Socket.io, Zod, Jest | Sprints 1–6 complete (25 unit tests + Casablanca seed) |
| **`swis-frontend/`** | React 18, Vite, TypeScript (strict), Redux Toolkit, Leaflet, Tailwind CSS, Recharts, Vitest, PWA | Sprint 6 complete (Dual Live API + Interactive Demo Mode) |

## Key Capabilities

- **Dual-Mode Frontend Architecture (`Live API` + `Interactive Demo`):**
  - Automatically connects to `swis-backend` (JWT access + refresh cookie rotation, `/api/v1/*`, Socket.io `vehicle:position`) when `VITE_API_URL` is configured and reachable.
  - Seamlessly runs in **Interactive Demo Mode — Casablanca Telemetry** when deployed statically (e.g. Netlify) or offline, emulating the exact `{ success, data, meta }` REST contract, 3-second Casablanca GPS random-walk simulation, Haversine spatial radius queries, and `Route`/`Maintenance` state machines with `localStorage` persistence and one-click **Reset Demo Data**.
- **RBAC Role Switcher (6 Municipal Roles):**
  - `ADMINISTRATOR`, `OPERATIONS_MANAGER`, `FLEET_SUPERVISOR`, `MAINTENANCE_SUPERVISOR`, `FIELD_CONTROLLER`, `DISPATCHER` — enforcing `module.action` AND-semantics permissions in both backend middleware and frontend UI controls.
- **Live GPS Telemetry & PostGIS Spatial Map (`/tracking`):**
  - Interactive Leaflet map centered on Casablanca (`33.5731, -7.5898`) with real-time animated vehicle markers, breadcrumb trails, fill-level coded smart containers (`<50%`, `50–79%`, `≥80%`), and an interactive **Spatial Radius Tool** (`200m → 3000m`).
- **State-Machine Operations (`/routes` & `/maintenance`):**
  - **Routes & Stops:** Transactional route builder with strict `PLANNED → IN_PROGRESS → COMPLETED` (`CANCELLED` only from `PLANNED`/`IN_PROGRESS`) and single-pass stop marking while `IN_PROGRESS`.
  - **Maintenance Scheduler:** Strict `SCHEDULED → IN_PROGRESS → COMPLETED` workflow enforcing mandatory final `cost` validation before closing an order.
- **AI Operations & Dispatch Advisor:**
  - Analyzes critical container fill clusters, active fleet headroom, and overdue maintenance. Calls a server-side Netlify Function (`/.netlify/functions/ai-advisor`) backed by server-only `GEMINI_API_KEY` / `GEMINI_MODEL` environment variables, with an instant **SWIS Deterministic Heuristic Engine** fallback requiring zero API keys.
- **Bilingual (`EN` / `FR`), Dark/Light Control-Room Theme & Full PWA:**
  - Installable standalone web app (`manifest.webmanifest` + safe `sw.js` bypassing `/api/*` and `/socket.io/*`) with a footer **Install App / Installer l'app** control.

## Quick Start

### 1. Frontend (`swis-frontend/`)

```bash
cd swis-frontend
cp .env.example .env
npm install
npm run dev       # http://localhost:5173 (runs in Interactive Demo Mode by default)
```

Verification:
```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
```

### 2. Backend (`swis-backend/`)

```bash
cd swis-backend
cp .env.example .env
docker compose -f docker/docker-compose.dev.yml up -d
npm ci
npx prisma migrate deploy
docker exec -i swis-postgres psql -U swis_user -d swis_db < prisma/manual-sql/sprint-5-postgis-sync.sql
npm run prisma:seed
npm run dev       # http://localhost:4000
```

Verification:
```bash
npm run lint
npm test
npm run build
```

## Deployment (Netlify)

The root [`netlify.toml`](./netlify.toml) is pre-configured to build and publish `swis-frontend/dist` with serverless functions (`netlify/functions`), SPA fallback redirects (`force = false`), and `SECRETS_SCAN_OMIT_KEYS = "GEMINI_MODEL"`. To enable Gemini-powered summaries in production, set `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) as server-side Netlify environment variables — never expose them with a `VITE_` prefix.

---

Designed & Built by [Ajrass Tajemouti](https://ajrass.vercel.app) · [GitHub](https://github.com/tajemouti)
