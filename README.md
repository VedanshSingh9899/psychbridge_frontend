# web — Next.js UI for psycBridge

## Application Routes & Workflows

- `/` — **Session-Aware App Entry & Portal Gateway**:
  - Automatically redirects signed-in single-session users directly to their workspace (`/professional/dashboard`, `/admin/dashboard`, or `/listener/dashboard`), unless `?portal=1` is passed.
  - Displays a multi-session workspace switcher when multiple role sessions are active simultaneously.
  - Shows a clean role portal & onboarding workflow overview for unauthenticated visitors.
- `/login` — **Unified Workspace Sign-In Hub**:
  - **Practitioner** (live OTP via `POST /api/v1/professionals/login/send-otp` & `verify-otp` → `/professional/dashboard`)
  - **Admin / Reviewer** (live bcrypt auth via `POST /api/v1/admin/login` → `/admin/dashboard`)
  - **Listener** (Phase 1 pilot shift verification → `/listener/dashboard`)
  - Supports `?role=practitioner|admin|listener` and safe `?next=` return routing.
- `/seeker` (and `/seeker/dashboard` → redirects to `/seeker`) — Anonymous Talk Now portal (no account required).
- `/professional` — Smart router to `/professional/dashboard` (signed in), `/professional/register` (active draft), or `/professional/login`.
- `/professional/register` — 5-step Practitioner Registration wizard with server draft hydration, `changes_requested` resubmission, mandatory email OTP/link, KYC document vault upload, and automatic session creation on submit.
- `/professional/login` — Dedicated Practitioner OTP sign-in (auto-redirects if already signed in).
- `/professional/dashboard` — Auth-gated Clinician Workspace with live verification stepper, document re-upload, and persisted availability (`PATCH /api/v1/professionals/me/availability`).
- `/admin` & `/admin/dashboard` — Canonical Admin & Clinical Quality Board console (auto-routes `/admin` ↔ `/admin/dashboard` based on HttpOnly admin session).
- `/listener` & `/listener/dashboard` — Auth-gated Supervised Listener Desk connected to live `/api/v1/availability`, `/api/v1/coordinator/queue`, `/api/v1/talk-now/accept`, and AES-256-GCM encrypted session chat.

## Run Locally

```powershell
cd web
copy .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1 (or omit to use Next.js /api/v1 rewrite)
npx -y pnpm@12.3.4 install
npx -y pnpm@12.3.4 dev -- -p 3001
```

Backend API runs on `http://localhost:3000` (see `backend/README.md`).
`NEXT_PUBLIC_*` is baked at build time; omitting `NEXT_PUBLIC_API_URL` uses the built-in `/api/v1/*` proxy rewrite in `next.config.mjs`.
