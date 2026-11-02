si# SmartBelaku

Smart Street Light Maintenance Management System — a web app for reporting, assigning, repairing, and auditing street lights across a municipality.

Citizens report faults, an admin triages and assigns them to repair crews, crews fix them and log their work, and field surveyors conduct structured infrastructure surveys of street light poles — all in one system.

## Tech Stack

**Client**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Axios, React Hook Form + Zod

**Server**: Express 5, TypeScript, JWT authentication, bcrypt, Multer (file uploads)

**Database & Storage**: Supabase (PostgreSQL + Storage buckets)

## Roles & Features

The app has one login screen and four kinds of users:

- **Citizen** *(no login required)*
  - File a street light complaint with photos
  - Track a complaint's status using its complaint number

- **Admin**
  - Dashboard with live stats and breakdowns (by fault type, source, ward, status)
  - View, filter, and assign complaints to a repair crew
  - Create and manage MSLVL (repair crew) accounts
  - Create and manage Surveyor accounts
  - View, filter, edit, and export all submitted surveys; verify and close completed repair jobs

- **MSLVL** *(field repair crew)*
  - Log today's crew before starting work
  - View assigned jobs, start work, and mark them completed with repair notes
  - Log a new complaint found while out in the field

- **Surveyor**
  - Submit street light infrastructure surveys: Ward, RR Number, meter serial numbers + meter photo, and any number of poles
  - Each pole records its own photo (camera capture only), GPS location, pole number/type, number of lights, per-light LED Make + Wattage, cable condition, and dedicated line status
  - SL No and each pole's number are auto-generated, but remain editable
  - **Save** persists progress to the server immediately (visible to Admin right away); **Submit** finalizes and closes the form
  - Delete a submitted survey (soft delete — still visible to Admin, tagged accordingly)
  - Export submitted surveys to CSV

## Project Structure

```
SmartBelaku/
├── client/                 # React + Vite frontend
│   └── src/
│       ├── features/       # One folder per domain: auth, citizen, complaints,
│       │                   # dashboard, admin, mslvl, survey
│       ├── components/     # Shared UI (layout, modals)
│       ├── layouts/        # Page shells (e.g. dashboard layout)
│       ├── routes/         # Route definitions & role-based route guarding
│       └── services/       # Axios instance, Supabase client
├── server/                 # Express + TypeScript backend
│   └── src/
│       ├── routes/         # Express routers, one per domain
│       ├── controllers/    # Request handling & validation
│       ├── services/       # Supabase queries / business logic
│       ├── middleware/     # JWT auth, role checks, file uploads
│       └── config/         # Supabase client setup
├── database/                # Schema/seed notes (schema lives in Supabase)
└── docs/                    # Project documents
```

## Getting Started

### Prerequisites

- Node.js (v18+) and npm
- A [Supabase](https://supabase.com) project (PostgreSQL database + Storage)

### 1. Clone & install

```bash
git clone <repo-url>
cd SmartBelaku
npm run install-all
```

This installs dependencies for the root, `client/`, and `server/` in one go.

### 2. Configure environment variables

Copy the example env files and fill in your Supabase project's credentials:

```bash
cp client/.env.example client/.env
cp server/.env.example server/.env
```

**`client/.env`**
```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_API_URL=http://localhost:5000/api
```

**`server/.env`**
```
PORT=5000
SUPABASE_URL=
SUPABASE_ANON_KEY=
JWT_SECRET=
```

### 3. Set up the database

This project's schema currently lives directly in the Supabase project (SQL editor), not as tracked migration files. At minimum you'll need:

- A `users` table with a `role` column (`ADMIN`, `CITIZEN`, `MSLVL`, `SURVEYOR`)
- Tables for `complaints`, `notifications`, `crew_logs`, `street_lights`, and `surveys`
- Two public Storage buckets: `survey-photos` and `meter-photos`

Ask the project maintainer for the current schema, or check the Supabase dashboard directly.

### 4. Run it locally

From the project root:

```bash
npm run dev
```

This starts the client (`http://localhost:5173`) and server (`http://localhost:5000`) together. To run them separately: `npm run client` or `npm run server`.

### 5. Build for production

```bash
npm run install-all       # if not already done
npm run build --prefix client
npm run build --prefix server
```

## Deployment

- **Client**: deployed on Vercel (`client/vercel.json` handles SPA routing)
- **Server**: deployed on Render

Both point at the same Supabase project for data and file storage.
