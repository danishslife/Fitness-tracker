# Fitness Tracker

A full-stack web app for logging gym workouts by date. Create an account, pick a day on the calendar, log sets (exercise, weight, reps), and review your history grouped by exercise. Manage your profile from a dedicated account page.

**Live demo:** [fitness-tracker-delta-mauve.vercel.app](https://fitness-tracker-delta-mauve.vercel.app/)

## Features

### Workouts

- **Date-based view** — browse and log workouts for any day via an interactive calendar
- **Exercise catalog** — 65+ pre-seeded exercises by muscle group plus user-created custom exercises
- **Set logging** — create, edit, and delete sets with weight and rep tracking
- **Grouped display** — sets grouped by exercise in expandable MUI accordions

### Workout templates

- **My Templates** (`/templates`) — create, edit, and delete reusable workout templates (name + ordered sets)
- **Use template** — apply a template to the selected day with **merge** (keep existing sets, add template sets) or **replace** (clear the day, then apply)
- **Save as template** — snapshot a logged workout day into a new template or overwrite an existing one; offered when the day’s sets differ from the last applied template snapshot
- **Per-day metadata** — tracks which template was applied and a sets snapshot so re-apply and save-as-template flows stay consistent

### Accounts and auth

- **Register / log in** — email, password (min 8 characters), first and last name
- **JWT auth** — token issued on register/login; stored in the browser and sent as `Bearer` on protected API calls
- **Protected routes** — React Router guards `/` and `/account`; unauthenticated users are sent to `/login`
- **Account settings** (`/account`) — update first name, last name, and password (current password required for password changes)
- **Delete account** — password-confirmed deletion; removes the user and cascades to their workout sets and custom exercises
- **Shared user state** — `UserProvider` keeps the navbar greeting and account page in sync after profile updates
- **Light / dark mode** — toggle from the navbar menu (preference stored in `localStorage`)
- **Weight units** — account preference for **lb** or **kg**; weights are stored as pounds in the database and converted for display and input

### Quality and validation

- **Client** — React Hook Form + Zod on login, register, account dialogs, and workout forms
- **Server** — Zod validation on auth and workout payloads; TypeORM with PostgreSQL

## Tech stack

| Layer    | Technologies |
| -------- | ------------ |
| Frontend | React 19, TypeScript, Vite 8, MUI 9, React Router 7, React Hook Form, Zod, Day.js |
| Backend  | Node.js, Express 5, TypeScript, TypeORM, PostgreSQL, JWT, bcrypt, Zod |
| Deploy   | Vercel (frontend), Railway (backend + Postgres) |

## Project structure

```
Fitness-tracker/
├── frontend/                 # React SPA
│   └── src/
│       ├── api/              # AuthService, ExerciseService, WorkoutSetService, authFetch
│       ├── auth/             # UserProvider, useUser (shared session user)
│       ├── components/       # Navbar, WorkoutCard, template dialogs, account/* dialogs
│       ├── layouts/          # AppLayout (navbar + outlet + UserProvider)
│       ├── pages/            # HomePage, MyTemplatesPage, LoginPage, AccountPage
│       ├── routes/           # RequireAuth route guard
│       ├── theme/            # Light/dark MUI themes
│       └── types/
└── backend/                  # Express API
    └── src/
        ├── entities/         # User, Exercise, WorkoutSet, WorkoutTemplate, WorkoutMetaData
        ├── middlewares/      # requireAuth, schemaValidator
        ├── routes/           # /api/auth, /api/exercise, /api/workoutSet, /api/workoutTemplate, /api/workoutMetaData
        ├── services/         # Template apply/save and workout-day metadata
        ├── migrations/       # TypeORM migrations (template tables, indexes)
        ├── data-source.ts    # TypeORM Postgres connection (synchronize: false)
        └── scripts/          # seedExerciseCatalog, smokeWorkoutTemplateFlow, migration helpers
```

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+
- PostgreSQL (local, Docker, or hosted e.g. Neon / Supabase / Railway)

### 1. Clone

```bash
git clone https://github.com/danishslife/Fitness-tracker.git
cd Fitness-tracker
```

### 2. Backend

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
DATABASE_URL=postgresql://<user>:<password>@localhost:5432/<dbname>
PORT=3000
JWT_SECRET=<long random string>
```

`DATABASE_URL` and `JWT_SECRET` are required. Optional: `TYPEORM_LOGGING=true` for SQL logs.

Generate a secret locally (PowerShell example):

```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

Do not commit `.env`.

TypeORM `synchronize` is **off**. Apply migrations, then seed the exercise catalog:

```bash
npm run migration:run
npm run seed:catalog
```

Start the API:

```bash
npm run dev
```

Default URL: `http://localhost:3000`.

### 3. Frontend

In another terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:3000
```

```bash
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). Register or log in, use **Home** for workouts, **My Templates** to manage templates, and **Account** for profile settings.

## Frontend routes

| Path       | Access        | Description |
| ---------- | ------------- | ----------- |
| `/login`   | Public        | Login / register |
| `/`          | Authenticated | Workout calendar and sets |
| `/templates` | Authenticated | Create and manage workout templates |
| `/account`   | Authenticated | Profile, password, delete account |

## API reference

Protected routes expect:

```http
Authorization: Bearer <token>
```

### Auth — `/api/auth`

| Method | Route        | Auth   | Description |
| ------ | ------------ | ------ | ----------- |
| POST   | `/register`  | No     | `firstName`, `lastName`, `email`, `password` (min 8). Returns `{ token, user }`. |
| POST   | `/login`     | No     | `email`, `password`. Returns `{ token, user }`. |
| GET    | `/me`        | Bearer | Current user (`id`, `email`, `firstName`, `lastName`). |
| PATCH  | `/me`        | Bearer | Partial update: `firstName`, `lastName`, `weightUnit` (`lb` \| `kg`), and/or `oldPassword` + `newPassword` together. |
| DELETE | `/me`        | Bearer | Delete account. JSON body: `{ "password": "..." }` (current password). |

### Exercise catalog — `/api/exercise`

Requires Bearer token. Returns shared seed exercises plus the user’s custom entries.

| Method | Route | Description |
| ------ | ----- | ----------- |
| GET    | `/`   | List exercises for the logged-in user |
| POST   | `/`   | Create custom exercise (`name`, `targetMuscleGroup`) |

### Workout sets — `/api/workoutSet`

Requires Bearer token. All sets are scoped to the logged-in user.

| Method | Route  | Description |
| ------ | ------ | ----------- |
| GET    | `/`    | List sets in range (`startDate`, `endDate` ISO query params) |
| GET    | `/:id` | Single set (403/404 if not owned by user) |
| POST   | `/`    | Create (`exercise` catalog id, `weight`, `reps`, `performedAt`) |
| PATCH  | `/:id` | Update `weight` and/or `reps` |
| DELETE | `/:id` | Remove set |

### Workout templates — `/api/workoutTemplate`

Requires Bearer token. Template names are unique per user (case-insensitive).

| Method | Route | Description |
| ------ | ----- | ----------- |
| GET | `/` | List the user’s templates |
| GET | `/:id` | Template with ordered sets and exercises |
| POST | `/` | Create template (`name`, `sets[]` with `exercise`, `weight`, `reps`, `sortOrder`) |
| PUT | `/:id` | Replace template name and sets |
| DELETE | `/:id` | Delete template |
| POST | `/from-workout-day` | Save a day’s sets as a template (`action`: `create` + `name`, or `overwrite` + `templateId`; include `workoutDate`, `startDate`, `endDate`) |
| POST | `/:id/apply` | Apply template to a day (`performedAt`, date range, `workoutDate`, `mode`: `merge` \| `replace`, optional `forceReapply`) |

### Workout day metadata — `/api/workoutMetaData`

Requires Bearer token.

| Method | Route | Description |
| ------ | ----- | ----------- |
| GET | `/?workoutDate=YYYY-MM-DD` | Metadata for that day (applied template, sets snapshot), or `null` |

## Deployment

Split deployment:

- **Frontend (Vercel)** — root directory `frontend`, build `npm run build`, output `dist`. Set `VITE_API_URL` to the public backend URL. Do not put secrets on Vercel.
- **Backend (Railway)** — root directory `backend`, build `npm run build`, start `npm start`. Set `DATABASE_URL`, `JWT_SECRET`; let Railway set `PORT`.
- **Database** — PostgreSQL on Railway or similar. After first deploy, run `npm run migration:run` and `npm run seed:catalog` once against production (one-off shell or CI job with `DATABASE_URL`).

## NPM scripts

### Backend (`backend/`)

| Command | Description |
| ------- | ----------- |
| `npm run dev` | Dev server with `tsx watch` |
| `npm run build` | Compile to `dist/` |
| `npm start` | Run production build |
| `npm run seed:catalog` | Seed or upsert global exercise catalog |
| `npm run migration:run` | Apply pending TypeORM migrations |
| `npm run migration:revert` | Revert the last migration |
| `npm run migration:show` | List migration status |
| `npm run migrate:catalog-user-scope` | One-off migration helper for catalog user scoping (see script header) |
| `npm run smoke:templates` | Local smoke test for template save/apply flow |

### Frontend (`frontend/`)

| Command | Description |
| ------- | ----------- |
| `npm run dev` | Vite dev server |
| `npm run build` | Type-check + production bundle |
| `npm run preview` | Serve production build locally |
| `npm run lint` | ESLint |

## License

MIT