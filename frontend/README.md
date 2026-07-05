# ATS Resume Management Frontend

A Next.js + React frontend for an ATS/resume bidding platform with user and admin dashboards.

## 🚀 Project Overview

- Next.js 14.1 (App Router)
- TypeScript
- Tailwind CSS
- Axios for API calls
- Cookie-based auth token (JWT in cookie `token`)
- Admin and user flows

## 📦 Key Features

- Email/password login + role-based redirect
- `Dashboard` with user bid listing and filters
- `New Bid` flow for creating bids
- `Admin` dashboard with stats & date filters
- `Admin` user and bid management pages
- `Report`, `Settings`, `Users` pages
- API interceptor that auto-retries auth and routes 401 to `/login`
- File download support for resume files (`/files/download`)

## 🧩 Important Routes

- `/login` : login page
- `/dashboard` : user dashboard
- `/bids` : bid list
- `/bids/new` : create new bid
- `/report` : reporting
- `/settings` : user settings
- `/admin` : admin landing/stats
- `/admin/bids`, `/admin/users`, `/admin/reports` : admin tools

## 🛠️ Prerequisites

- Node.js 18+ (recommended)
- npm
- Backend API running (default `http://localhost:3001`)

## ⚙️ Local Setup

1. Clone repository

```bash
git clone <repo-url>
cd ats-resume-management-frontend
```

2. Install dependencies

```bash
npm install
```

3. Create `.env.local` (optional)

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

4. Run development server

```bash
npm run dev
```

5. Open

- `http://localhost:3000`

## 📦 Build & Production

```bash
npm run build
npm start
```

Default production port from `start` script is `80` (adjust as needed):

```bash
npm run start -- -p 3000
```

## 🧹 Lint

```bash
npm run lint
```

## 🧠 Authentication

Uses `/lib/auth.ts` and `/lib/api.ts`:

- Login: `POST /auth/login` stores access token in `token` cookie
- Auth guard: `api` interceptor sets `Authorization: Bearer` header
- 401 handler redirects to `/login` and clears `token`

## 🌍 API Endpoint Usage

- `GET /bids` with query params (`page`, `limit`, `role`, `company`, `country`, `jobTitle`, `jobDescription`, `user`, `dateFrom`, `dateTo`, `inProgress`)
- `DELETE /bids/:id`
- `GET /users/settings`
- `GET /admin/stats` with date filters
- `GET /files/download?path=` for resume document download

## 📝 Notes

- The client uses timezone-aware date filtering transform from local date to UTC.
- Admin routes are not protected purely client-side; backend must enforce role-based auth as well.
- 401 redirect includes malformed URL guard (prevents duplicate host path loops).

## 🛡️ Recommended improvements


- Add centralized error notifications (toast)
- Add `samesite=Strict` and `secure=true` when deploying HTTPS
- Add tests for key components and hooks

---

Built by Monte1s team. 📌
