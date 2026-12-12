# ResolveDesk

**Every request tracked, from raised to resolved.**

ResolveDesk is an internal helpdesk and service-request tracker built with the MERN stack (MongoDB, Express, React, Node.js). It replaces ad-hoc chat and email requests with a server-enforced ticket lifecycle, automatic SLA due dates, role-based access control, internal staff notes, and an immutable activity timeline.

## Features

- **Requester**: Register, sign in, raise tickets with category and priority, view own tickets, reply, close resolved tickets, or reopen with a reason.
- **Agent**: View all tickets, claim unassigned tickets, unassign self, transition ticket status (`in_progress`, `on_hold`, `resolved`), add internal notes (hidden from requesters) and public replies.
- **Admin**: Manage users (create, change role, activate/deactivate with last-admin guard), manage categories, assign tickets to any active staff member, delete tickets (cascades comments and logs), and view team dashboard including 30-day average resolution time.

## Architecture

- **Backend** (`backend/`): Express 4 REST API under `/api/v1` with Helmet, CORS allowlist, `express-mongo-sanitize`, `express-rate-limit` on auth, Zod validation, service-layer business rules, and Mongoose models (`User`, `Category`, `Counter`, `Ticket`, `Comment`, `ActivityLog`).
- **Frontend** (`frontend/`): React 18 + Vite SPA with `react-router-dom`, `AuthContext`, Axios interceptors, `react-hook-form` + Zod, `lucide-react` icons, and `react-hot-toast`.

## Installation & Running Locally

```bash
# 1. Backend
cd backend
cp .env.example .env   # Fill in MONGODB_URI, JWT_SECRET, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD
npm install
npm run seed
npm run dev            # http://localhost:5000

# 2. Frontend (in a new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev            # http://localhost:5173
```

Generate a `JWT_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Testing

```bash
# Backend unit & integration tests (uses mongodb-memory-server)
cd backend && npm test

# Frontend component & guard tests (Vitest + React Testing Library)
cd frontend && npm test
```

## Known Limitations

- JWT is stored in `localStorage` (no refresh tokens or server-side revocation).
- SLA uses calendar hours; no pause on `on_hold` and no business-hours calendar.
- Search uses escaped regex on ticket titles rather than a full-text index.
- Ticket delete is not wrapped in a multi-document transaction.
