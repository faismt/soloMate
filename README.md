# SoloMate

**Find your travel buddy, mate or friend.**

SoloMate is a full-stack **MEAN** web application for a travel-buddy community and small-group tour platform. It combines peer-to-peer travel matching, independent traveler trip plans, interest-based communities, real-time messaging, official tour booking inquiries, and a staff/admin dashboard.

---

## Tech Stack

| Layer | Technology | How It Is Used |
| --- | --- | --- |
| **Frontend** | Angular 20 (standalone), TypeScript 5.8, RxJS 7.8 | Single-page web app, responsive UI, in-memory auth state, API client, and custom SVG/CSS branding |
| **Typography** | Google Fonts (`Bricolage Grotesque`, `Instrument Serif`, `Plus Jakarta Sans`) | Display heading, italic editorial accents, and clean UI copy (with system fallbacks) |
| **Backend API** | Node.js (ESM), Express 5.1 | Modular REST API (`/api/v1`), JSON envelope responses, static serving of the built Angular app |
| **Real-Time** | Socket.IO 4.8 (`socket.io` + `socket.io-client`) | JWT-authenticated live delivery of private and group chat messages |
| **Database** | MongoDB + Mongoose 8.16 | Production data store with UUID string IDs, unique indexes, TTL session expiry, and replica-set transactions |
| **Local Demo Storage** | Built-in JSON file adapter (`backend/src/store.js`) | Zero-setup local development store (`backend/data/solomate.json`) implementing the same repository contract as MongoDB |
| **Validation & Security** | Zod 3.25, bcryptjs 3.0, jsonwebtoken 9.0, Helmet 8.1, CORS, express-rate-limit 7.5 | Request schema validation, password hashing, JWT + rotating refresh cookies, CSP headers, origin checks, and rate limiting |
| **Testing** | Node.js test runner (`node --test`), Supertest 7.1 | End-to-end API integration tests using isolated in-memory storage |
| **Tooling** | npm workspaces, `concurrently`, Angular CLI proxy, Docker / Compose | Unified dev workflow (`npm run dev`), proxy routing, and optional local MongoDB replica set |

---

## Architecture Overview

```text
Browser (Angular 20)
   │
   ├── HTTP /api/v1/* (Bearer JWT + HttpOnly refresh cookie)
   └── WebSocket /socket.io (JWT auth)
         │
         ▼
Express 5 Server (backend/src/app.js + server.js)
   ├── auth module      → register, login, refresh rotation, logout, profile
   ├── travel module    → discovery, plans, matching, join requests, connections, blocks, reports
   ├── social module    → communities, posts, conversations, messages, notifications
   └── business module  → tours, departures, bookings, leads, admin operations
         │
         ▼
Repository Adapter (backend/src/store.js)
   ├── MongoDB / Mongoose (replica-set transactions)
   └── Local Demo JSON file (atomic file writes, default when MONGODB_URI is unset)
```

During local development, Angular's dev server (`http://localhost:4200`) proxies `/api` and `/socket.io` to the backend (`http://localhost:4000`) via `frontend/proxy.conf.json`. In built/single-origin mode, Express serves the compiled Angular bundle from `frontend/dist/solomate/browser` directly.

---

## How Key Features Work Technically

### 1. Authentication & Authorization (`backend/src/modules/auth.js`)
- **Passwords:** Hashed with `bcryptjs` (cost factor 12).
- **Access tokens:** Short-lived **15-minute JWT** stored only in Angular service memory (not `localStorage`).
- **Refresh tokens:** 48-byte random token, **hashed in the database**, stored in an **HTTP-only, `SameSite=Strict` cookie**, rotated on every refresh with a 7-day expiry (`Secure` enabled in production HTTPS).
- **Guards:** Every authenticated route verifies the JWT and active user state; staff/admin permissions are enforced server-side. Cross-origin mutations are checked against `FRONTEND_ORIGIN`.
- When logged out on initial page load, `POST /api/v1/auth/refresh` returns `401` by design until the user signs in.

### 2. Storage Adapter (`backend/src/store.js`)
- Both MongoDB (Mongoose) and the local JSON file store expose the same repository interface to API modules.
- If `MONGODB_URI` is not set, the backend automatically seeds fictional demo data into `backend/data/solomate.json` (ignored by Git).
- Local file writes are serialized with atomic rename; MongoDB writes use **replica-set transactions**.

### 3. Travel Buddy Matching (`backend/src/modules/travel.js`, `core.js`)
- **Eligibility:** Both plans must be open, share the same normalized destination, have overlapping dates, belong to active discoverable users, and have no block relationship.
- **Weighted score (0–100):**
  - Destination match: `30`
  - Date overlap ratio: up to `25`
  - Overlapping budget range: `15`
  - Shared interests (Jaccard overlap): up to `15`
  - Same travel style: `10`
  - Common language: `5`
- Independent traveler plans are kept separate from official company tours. Joining a plan requires owner approval, which creates its group chat conversation.

### 4. Communities & Real-Time Messaging (`backend/src/modules/social.js`)
- Community posts are readable and writable only by members; reported posts can be reviewed and hidden by admins.
- Private 1-on-1 conversations are created only after a connection request is accepted. Blocking hides users from discovery and blocks messaging.
- Messages are sent via authorized HTTP `POST` (so persistence, permissions, and validation run in one place) and broadcast via Socket.IO to authenticated user rooms. The client also reloads/polls history for resilience.

### 5. Official Tours, Bookings & Inventory (`backend/src/modules/business.js`)
- Booking totals are **always calculated on the server** from the departure's integer INR price.
- Pending booking requests do **not** charge money or reserve seats.
- Admin confirmation runs inside an **atomic transaction** that checks and deducts available seats (preventing overselling under concurrent requests). Cancelling a confirmed booking returns those seats.

---

## API Overview

Base URL: `/api/v1` · Machine-readable spec: `/api/v1/openapi.json`

All responses use a consistent JSON envelope:
- Success: `{ "success": true, "data": ... }`
- Error: `{ "success": false, "message": "..." }`

| Module | Key Endpoints |
| --- | --- |
| **Health & Auth** | `GET /health`, `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`, `PATCH /profile` |
| **Travel & Social** | `GET /travelers`, `GET/POST /plans`, `PUT/DELETE /plans/:id`, `GET /plans/:id/matches`, `POST /plans/:id/join`, `PATCH /plan-requests/:id`, `GET/POST /connections`, `PATCH /connections/:id`, `POST/DELETE /block/:id`, `POST /reports` |
| **Communities & Chat** | `GET/POST /communities`, `POST/DELETE /communities/:id/join`, `GET/POST /communities/:id/posts`, `DELETE /posts/:id`, `GET /conversations`, `GET/POST /conversations/:id/messages`, `GET /notifications`, `PATCH /notifications/:id` |
| **Tours & Admin** | `GET /tours`, `POST /leads`, `GET/POST /bookings`, `PATCH /bookings/:id/cancel`, `GET /admin/dashboard`, `GET /admin/bookings`, `PATCH /admin/bookings/:id`, `GET/POST /admin/tours`, `PUT /admin/tours/:id`, `POST /admin/departures`, `PATCH /admin/departures/:id`, `GET/PATCH /admin/leads`, `GET/PATCH /admin/users`, `GET/PATCH /admin/reports` |

---

## Project Layout

```text
SoloMate/
  frontend/
    src/app/
      api.ts               # HTTP + auth refresh client
      app.component.ts     # Main standalone component state & Socket.IO client
      app.component.html   # Views, navigation, modals, and nature/explore SVG logo
    src/index.html         # Title & Google Fonts
    src/styles.css         # Responsive styling, theme, animations
    public/assets/         # Destination .webp imagery
    proxy.conf.json        # Dev proxy (/api, /socket.io -> localhost:4000)
  backend/
    src/config.js          # Env config & demo mode toggle
    src/store.js           # Mongoose schemas + local JSON demo adapter
    src/core.js            # Helpers, validators, matching logic
    src/modules/           # auth.js, travel.js, social.js, business.js
    src/app.js             # Express app, Helmet CSP, CORS, rate limits, routes
    src/server.js          # HTTP + Socket.IO server entry point
    src/seed-data.js       # Sample local demo data
    src/create-admin.js    # Initial admin creation script
    src/openapi.json       # OpenAPI route catalog
    test/                  # Backend integration tests
  compose.yaml             # Optional local MongoDB replica set
  Dockerfile               # Container build starter
  package.json             # npm workspaces & scripts
```

---

## Quick Start

Requires **Node.js 20.19.6+** (Node 22/24 supported) and npm.

```bash
npm ci
npm run dev
```

- Web app: `http://localhost:4200`
- API: `http://localhost:4000/api/v1`

*(On Windows PowerShell, if `.ps1` script execution is blocked, run `npm.cmd` instead of `npm`.)*

### Other Scripts

| Command | Action |
| --- | --- |
| `npm test` | Run backend integration tests (`node --test`) |
| `npm run build` | Build Angular production bundle to `frontend/dist/solomate` |
| `npm start` | Start Express serving both API and built frontend on `http://localhost:4000` |

### Local Demo Accounts

Available only when running without `MONGODB_URI` (or with `DEMO_SEED=true` outside production):

| Role | Email | Password |
| --- | --- | --- |
| Traveler | `fais@solomate.demo` | `SoloMateDemo123!` |
| Traveler | `arjun@solomate.demo` | `SoloMateDemo123!` |
| Traveler | `diya@solomate.demo` | `SoloMateDemo123!` |
| Staff / Admin | `admin@solomate.demo` | `SoloMateDemo123!` |

### Connecting MongoDB

Copy `backend/.env.example` to `backend/.env` and provide a **replica-set** URI (required for transactions), e.g. MongoDB Atlas or local Docker (`docker compose up -d mongo`):

```dotenv
MONGODB_URI=mongodb://localhost:27017/solomate?replicaSet=rs0&directConnection=true
JWT_SECRET=<random-64-char-hex-secret>
NODE_ENV=development
DEMO_SEED=false
FRONTEND_ORIGIN=http://localhost:4200
```

For production (`NODE_ENV=production`), `MONGODB_URI`, a strong `JWT_SECRET` (32+ chars), and an HTTPS `FRONTEND_ORIGIN` are required. Create the first admin account via `node backend/src/create-admin.js` with `ADMIN_EMAIL`, `ADMIN_NAME`, and `ADMIN_PASSWORD` set in your shell environment.
