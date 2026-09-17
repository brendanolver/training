# Training Tracker

A mobile-first personal training tracker. It answers three questions well:

1. **What training session do I need to do today?**
2. **What did I actually complete?**
3. **Am I progressing toward my event or goal?**

Built for a single owner today, with a data model that already supports multiple users. The first
program loaded is **Melbourne Half Marathon 2026** — an 8-week build to the Nike Melbourne Half
Marathon on 11 October 2026, goal sub-2:00:00 at an even 5:38–5:42/km.

## Product overview

- **Today** — the primary screen. Today's session (or the next one), warm-up/work/recovery/cool-down
  steps, target pace, Complete/Skip/Reschedule, a compact weekly completion strip, and the next three
  sessions.
- **Plan** — list or calendar view, week or full-program scope. Reschedule without losing history,
  mark sessions skipped with a reason, add unplanned sessions, edit or delete future sessions.
- **Progress** — this week's planned vs. completed, weekly running distance (planned vs. actual),
  longest run, recent average pace/RPE/heart rate, goal-pace results, a manually-set program status
  (On track / Possible / Needs reassessment / Completed), and recent workout history.
- **Programs** — Active / Upcoming / Completed / Archived / Templates. Create a program (wizard: type →
  goal/event → preferences → starting point), set a program primary, duplicate a completed program,
  archive, mark complete, or save any program back as a reusable template.
- **Settings** — profile, time zone, units, pace format, default treadmill incline, preferred
  training/rest days, equipment, PIN change, a Strava "coming later" placeholder, JSON/CSV data
  export, and account deletion with strong confirmation.

Logging a workout is a single short form (distance, duration, effort, optional heart rate/incline/pain
notes) that never overwrites the plan — planned and actual data are always separately available for
comparison.

## Architecture

- **Next.js 16** (App Router, Turbopack), **React 19**, **TypeScript strict**
- **Tailwind CSS v4** — light, clean athletic design system (`src/app/globals.css`)
- **Drizzle ORM** + **Drizzle Kit** — version-controlled SQL migrations in `drizzle/migrations`
- **Postgres** — Railway Postgres in production. Locally, if you don't have Postgres installed, the
  app falls back to an embedded, file-backed engine ([PGlite](https://pglite.dev)) so it runs out of
  the box — see [Database setup](#database-setup).
- **better-auth** — a 4-digit PIN login (not a full password — see
  [PIN login, and the trade-off it makes](#pin-login-and-the-trade-off-it-makes)), secure HTTP-only
  cookie sessions, aggressively rate-limited sign-in. No public sign-up; the only user is created via
  `npm run create-admin`.
- **Zod** — validation on every server action and form boundary
- **Server Actions** for all mutations — there is no public data API. The only public HTTP routes are
  `/api/health` (no data) and the better-auth handler; `/api/export` requires a valid session.
- **PWA** — installable, offline app-shell fallback, safe-area-aware layout for notched iPhones
- **Vitest** (unit) + **Playwright** (e2e)

### Data model

See `src/db/schema/` for the full definitions. Key tables:

`user` / `session` / `account` / `verification` (better-auth's own schema — `user` is the canonical
users table every app row is owned by) · `user_preferences` · `events_goals` · `plan_templates` ·
`template_sessions` · `template_session_steps` · `training_programs` · `planned_sessions` ·
`session_steps` · `workout_logs` · `plan_adjustments` · `integration_connections`.

Rules the schema enforces:

- Every user-owned row has a `user_id` foreign key with `ON DELETE CASCADE`.
- **Templates are never mutated by a program.** Creating a program from a template *copies*
  `template_sessions`/`template_session_steps` into `planned_sessions`/`session_steps`; from then on the
  program's sessions are independent rows.
- **Only one program can be primary per user**, enforced by a partial unique index
  (`training_programs_one_primary_per_user`) — not just application logic.
- **Distances are stored in metres, durations in seconds, paces in seconds/km.** Average pace is
  never stored — it's derived from duration/distance (`src/lib/units.ts`) and formatted for display.
- **Rescheduling preserves history.** `planned_sessions.original_scheduled_date` never changes;
  `scheduled_date` is the current date. Every reschedule/skip/edit is also logged to
  `plan_adjustments`.
- Timestamps are stored in UTC (`timestamptz`) and formatted for display in the user's timezone —
  see the [timezone-correctness note](#a-real-bug-we-caught-worth-knowing-about) below.

### Extension points for later

- **Strava**: `integration_connections` already models `provider`/`status`/tokens per user. Settings
  shows a disabled "coming later" card. No OAuth flow exists yet — wiring it in later means adding a
  callback route and a background import job, not a schema change.
- **Apple Health / native apps**: out of scope by design; the workout-logging server action
  (`createWorkoutLogAction`) is the natural landing point for any future automated import, since it
  already separates "planned" from "actual".

## Local development

### Prerequisites

- Node.js 20.9+ (Next.js 16's minimum)
- npm
- A Postgres database — **optional locally** (see below), **required for Railway**

### Install

```bash
npm install
```

### Environment variables

Copy `.env.example` to `.env` and fill it in:

```bash
cp .env.example .env
```

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string. **Omit it, or leave it unset, to use the embedded local database** (`pglite://./.data/local.db`) — no Postgres install required. Set it to a real `postgresql://…` URL (local Postgres or Railway) to use that instead. |
| `BETTER_AUTH_SECRET` | Random 32-byte secret. Generate with `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | The base URL the app is served from, e.g. `http://localhost:3000`. |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PIN` | Used by `npm run create-admin` to bootstrap the single owner account (or reset their PIN — see below). `ADMIN_PIN` is exactly 4 digits. Not read at request time. |

Never commit `.env` — it's already in `.gitignore`.

### Database setup

Generate and apply migrations, then seed:

```bash
npm run db:generate   # regenerate SQL migrations after a schema change (not needed on first run)
npm run db:migrate    # apply drizzle/migrations to DATABASE_URL (or the embedded local DB)
npm run create-admin  # one-time: create the single owner account from ADMIN_* env vars
npm run db:seed       # load the Melbourne Half Marathon template, program, and sample workout logs
```

`npm run db:seed` is idempotent — it checks whether the Melbourne template already exists and skips if
so, so it's safe to re-run.

### Run

```bash
npm run dev
```

Open <http://localhost:3000>, sign in with the `ADMIN_PIN` you set (no email needed at the login
screen — see below), and you should land on **Today** with the seeded Melbourne program.

### PIN login, and the trade-off it makes

Login is a 4-digit PIN, not an email+password form — a deliberate choice for a faster sign-in on an
app with exactly one trusted user. Mechanically it's the same hashed-credential system better-auth
uses for a real password (`account.password`, verified via `better-auth/crypto`'s `hashPassword`/
`verifyPassword`) — only the length differs, and the login screen doesn't ask for an email because
there's only ever one account to match against.

**This is a real reduction in security, accepted deliberately.** A 4-digit PIN has only 10,000
possible values. `src/lib/auth.ts` rate-limits `/sign-in/email` to 5 attempts per 5 minutes specifically
to offset that (see the comment there for the math), but rate-limiting alone doesn't make a 4-digit
PIN as strong as a real password. Don't reuse this pattern for an app with more than one trusted user,
or with data more sensitive than personal fitness logs.

### Admin-user setup (exact steps)

There is no sign-up page — this is the only way to create a user:

1. Set `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PIN` (4 digits) in `.env`.
2. Run `npm run create-admin`.
3. Log in with just the PIN at `/login`.

**To reset the PIN later** (there's no in-app "forgot PIN" flow), change `ADMIN_PIN` in `.env` and
re-run `npm run create-admin` — it detects the existing `ADMIN_EMAIL` and resets that account's PIN
instead of creating a second user. You can also change it while logged in via Settings → Security →
Change PIN (which also revokes other active sessions).

## Running tests

```bash
npm run test        # unit tests (Vitest) — pace/distance/duration math, template copying,
                     # primary-program enforcement, rescheduling, workout logging
npm run test:e2e     # Playwright end-to-end happy path: log in → view today → log a workout →
                     # see updated progress. Starts its own `next dev` server on :3000.
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run build        # production build
```

The unit tests spin up a fresh **in-memory** PGlite database per test file (migrated from
`drizzle/migrations`), so they need no external database and don't touch your local `.data/local.db`.

## Deployment (Railway)

1. **Push this repository to GitHub.**
   ```bash
   git remote add origin <your-repo-url>
   git push -u origin main
   ```
2. **Create a Railway project** and choose "Deploy from GitHub repo", selecting this repository.
3. **Add a PostgreSQL service** to the project (Railway → New → Database → PostgreSQL). Railway
   provisions it and exposes a `DATABASE_URL`.
4. **Connect `DATABASE_URL` to the web service.** This step doesn't happen automatically — go to the
   web service's **Variables** tab and add it explicitly. Either use Railway's variable-reference
   picker (a chain-link/"Add Reference" affordance, sometimes on the *Postgres* service's Variables
   tab instead of the web service's) and point it at the Postgres service's `DATABASE_URL`, or just
   type the value `${{Postgres.DATABASE_URL}}` directly — both resolve the same way. Double-check it
   actually has a value afterward; an added-but-empty variable looks identical to a correctly-set one
   at a glance.
5. **Set the remaining environment variables** on the web service (also not automatic — add each one):
   - `BETTER_AUTH_SECRET` — a random 32-byte secret (`openssl rand -base64 32`), different from any
     local value.
   - `BETTER_AUTH_URL` — set this **after** step 6, once you know the public domain (e.g.
     `https://training-tracker-production.up.railway.app`). No trailing slash.
   - `NODE_ENV=production`
6. **Generate a public domain** for the web service (the web service, not Postgres — its own
   **Settings** tab → **Networking** section → **Generate Domain**; this is a different page from the
   project-level Settings gear icon).
7. **Run migrations against the Railway database once**, from your machine. The web service's
   `DATABASE_URL` above uses Postgres's *internal* hostname (`postgres.railway.internal`), which only
   resolves inside Railway's network — for a one-off run from your own machine you need the *public*
   one instead:
   - On the **Postgres** service's own Settings → Networking, enable **Public Networking / TCP Proxy**
     (warns that the database becomes reachable from the internet, password-protected — fine
     temporarily, and you can disable it again once migrations are done).
   - Its Variables tab now has a `DATABASE_PUBLIC_URL` — reveal it (eye icon) to get the real
     connection string (not the unresolved `${{...}}` template text shown by default).
   - Run:
     ```bash
     DATABASE_URL="<database-public-url>" npm run db:migrate
     DATABASE_URL="<database-public-url>" ADMIN_NAME="…" ADMIN_EMAIL="…" ADMIN_PIN="1234" npm run create-admin
     DATABASE_URL="<database-public-url>" ADMIN_EMAIL="…" npm run db:seed
     ```
   - Turn Public Networking back off on the Postgres service once these three commands succeed.
   (Railway also exposes a one-off shell via `railway connect Postgres` if you install and log into the
   Railway CLI, which tunnels to the private connection without exposing the database publicly at all
   — the better long-term option if you'll need to run one-off commands like this again.)
8. **Redeploy** (or it will auto-deploy from your GitHub push). Every subsequent push to the connected
   branch redeploys automatically.
9. **Verify**: `curl https://<your-domain>/api/health` should return `{"status":"ok","db":"reachable"}`,
   and `/login` should return `200` (a `500` there almost always means `DATABASE_URL` on the web
   service is missing/empty — recheck step 4).

### Deployment checklist

- [ ] `DATABASE_URL` on the web service points at the Railway Postgres service (not the embedded
      local DB — that's dev-only)
- [ ] `BETTER_AUTH_SECRET` is set and is **not** the same value used locally
- [ ] `BETTER_AUTH_URL` matches the generated public domain exactly (no trailing slash)
- [ ] Migrations have been applied to the Railway database (`npm run db:migrate` against its URL)
- [ ] The admin account exists (`npm run create-admin` run once against the Railway URL)
- [ ] `/api/health` returns `{"status":"ok","db":"reachable"}` on the deployed domain
- [ ] No `.env` file or secret is committed (`git status` should never show one)
- [ ] PWA installs correctly on iPhone (see below) from the deployed domain (PWA install requires
      HTTPS, which Railway's generated domain provides)

### One web service, one Postgres service

This app is designed to run as exactly **one Railway web service** (the Next.js app) plus **one
Railway PostgreSQL service** — no other infrastructure is required.

## PWA installation on iPhone

1. Open the deployed site in Safari.
2. Tap the Share icon → **Add to Home Screen**.
3. Launch it from the home screen icon — it opens in standalone mode (no browser chrome), respects
   the iPhone's safe areas (notch/home indicator), and shows a graceful offline message if the
   network drops rather than a broken page.

Icons in `public/icons/` are simple placeholder marks (a stopwatch/progress-ring glyph on the app's
dark/accent palette) — swap them for real branding whenever you have it; regenerate with
`node scripts/generate-icons.mjs` after editing the SVG in that script if you want to iterate on the
placeholder itself.

## Backup and data export

- Settings → Data export downloads everything (programs, sessions, workout logs, preferences, goals)
  as JSON, or workout logs alone as CSV, straight from the browser (`GET /api/export`, session-gated).
- For a full database backup, use Railway's Postgres backup/snapshot features, or `pg_dump` against
  the Railway `DATABASE_URL` directly — this app doesn't need its own backup tooling since it stores
  nothing outside Postgres.

## Backing up Railway Postgres before a data-mutation script

Any one-off script that writes to the live database (like `update-melbourne-schedule.ts` below) can
irreversibly change real data if something goes wrong. Take a backup first:

1. **Fastest — Railway's built-in backup**: open the Postgres service → **Backups** tab → **Create
   Backup**. Railway keeps it as a restorable snapshot; use **Restore** on that same tab to roll back if
   needed. This is the recommended option — no local tooling required.
2. **Manual — `pg_dump`**: with `psql`/`pg_dump` installed locally,
   ```bash
   pg_dump "$RAILWAY_DATABASE_URL" -Fc -f "backup-$(date +%Y%m%d-%H%M%S).dump"
   ```
   using the Postgres service's connection string (see below for where to find it). Restore with
   `pg_restore -d "$RAILWAY_DATABASE_URL" backup-....dump` if needed.
3. **App-level export**: Settings → Data export (JSON) is a readable fallback of the affected user's
   data, but it isn't a substitute for a real database backup — it can't restore foreign-key
   relationships or other users' data.

Do this before running any script with `--apply` against Railway's `DATABASE_URL`, not just the one
below.

## Applying the September 2026 schedule revision

`scripts/update-melbourne-schedule.ts` applies the 18 Sep – 10 Oct return-to-training schedule revision
(reduced long-run distances, a revised weekly cadence, illness recovery) to the owner's existing
**Melbourne Half Marathon 2026** program, and separately syncs the reusable system template so a fresh
database seeds the same revision. Full details are in the script's own header comment; the short version:

- It matches the program by owner + program name + linked event (name and date) — never a hardcoded row
  id — and refuses to run if that match is ambiguous.
- It only ever writes to `planned_sessions` rows still in `status = 'planned'`. Anything already
  completed, skipped, or rescheduled (the entire 12–17 Sep illness period, and the 17 Sep completed
  workout) is read and reported on, never written to.
- It's idempotent: a session whose fields already match the revision is left alone, so running it twice
  is a no-op the second time — safe to re-run if you're unsure whether it already applied.
- It **defaults to a dry run** that only prints the before/after diff. Nothing is written without
  `--apply`.

```bash
# 1. Dry run against local dev (safe, no --apply, no credentials needed beyond your local .env)
npm run update-melbourne-schedule

# 2. Once you're satisfied with the diff, apply it locally
npm run update-melbourne-schedule -- --apply

# 3. Against Railway: back up first (see above), then temporarily point DATABASE_URL at the
#    Postgres service's *public* connection string (Settings → Networking → enable the TCP
#    proxy on the Postgres service, as in the deployment steps above), and dry-run first:
DATABASE_URL="<railway-postgres-public-url>" ADMIN_EMAIL="you@example.com" \
  npx tsx scripts/update-melbourne-schedule.ts

# 4. Only after reviewing that diff, apply it:
DATABASE_URL="<railway-postgres-public-url>" ADMIN_EMAIL="you@example.com" \
  npx tsx scripts/update-melbourne-schedule.ts --apply

# 5. Turn the Postgres TCP proxy back off (Settings → Networking) once you're done —
#    the app itself only ever needs the internal DATABASE_URL.
```

## Future Strava integration (design, not implemented)

`integration_connections` already has the shape a real integration needs: `provider` (currently only
`strava` in the enum), `status` (`not_connected` / `connected` / `error`), `access_token` /
`refresh_token`, `external_athlete_id`, `connected_at`. When it's time to build it:

1. Add an OAuth callback route (`/api/integrations/strava/callback`) that exchanges the code for
   tokens and upserts an `integration_connections` row.
2. Add an import job that creates `workout_logs` rows from Strava activities — reuse the existing
   workout-logging path (`createWorkoutLogAction`'s underlying insert), just sourced from Strava's API
   instead of a form, and leave `planned_session_id` null unless a sensible match to a planned session
   exists.
3. Settings' "coming later" card becomes a real connect/disconnect control reading `status`.

No schema changes should be needed — this was designed in from the start.

## A real bug we caught, worth knowing about

While QA-ing the seeded 24 Aug long run against the Progress screen, "this week's running distance"
showed 0 km despite a completed 8.36 km run that same day. The cause: `workout_logs.performed_at` is
stored as a UTC instant, and a 6:15am **Melbourne** run is 8:15pm UTC the **previous day** — naively
doing `date.toISOString().slice(0, 10)` to compare it against a local calendar date silently shifted it
a day early. Fixed by converting every such comparison through the user's actual timezone
(`dateInTimezone` in `src/lib/units.ts`), and by writing `performedAt` itself via `date-fns-tz`'s
`fromZonedTime` (so the date+time submitted in the log form is interpreted as Melbourne wall-clock
time, not the server process's local timezone — which is UTC on Railway by default). Both are covered
by regression tests in `tests/unit/units.test.ts` and `tests/unit/actions.test.ts`.

## Known limitations / documented assumptions

- **Local embedded database**: without Docker/Homebrew available in the environment this was built
  in, local verification ran against [PGlite](https://pglite.dev) (an embedded, WASM Postgres) rather
  than a system Postgres install. The exact same migrations and Drizzle queries run unmodified against
  real Postgres — the driver is chosen automatically by `DATABASE_URL`'s scheme
  (`src/db/index.ts`) — but if you point `DATABASE_URL` at a real local Postgres instead, that's the
  more representative local setup and works identically.
- Next.js 16 renamed `middleware.ts` → `proxy.ts` (function `proxy`, not `middleware`) — this repo
  already uses the new convention.
- `@electric-sql/pglite` is registered in `next.config.ts`'s `serverExternalPackages` — it loads its
  own WASM/data assets via `import.meta.url` at runtime, which breaks under both Turbopack's and
  Webpack's default bundling. This only matters for the local embedded-DB fallback; it has no effect
  when `DATABASE_URL` points at real Postgres.
- `src/db/index.ts` caches the database client on `globalThis` in development. Without it, every hot
  reload re-evaluates the module and spins up a *new* PGlite WASM instance while the old one lingers
  in the same Node process — which reliably crashes PGlite's WASM heap (`RuntimeError: Aborted()`)
  after enough reloads. This is the same well-known class of bug as "Prisma Client creates too many
  connections under Next.js hot reload," just for an embedded WASM database instead of a connection
  pool. It's a no-op in production (`NODE_ENV=production`, and Postgres via `postgres.js` doesn't have
  this failure mode anyway).
- Related to the above: don't point **two separate `next dev` processes** (e.g. one started manually
  and one started by `npm run test:e2e`'s `webServer`, or the app open in two terminals) at the same
  `.data/local.db` file at once. The `globalThis` fix above only dedupes instances *within* one
  process — two different OS processes opening the same PGlite file store back-to-back can still hit
  the same WASM abort, because PGlite's file-based persistence isn't designed for that. Stick to one
  running `next dev` at a time locally; this has no bearing on Postgres, which handles concurrent
  connections natively.
- PWA icons are placeholders (see above) — clearly documented, not final branding.
