# Daily Habit Fitness Gym

A mobile-first lead-generation website for a local gym. It makes the gym approachable for beginners and people restarting their fitness journey, then turns interest into a qualified inquiry the coach can follow up on.

**Live site:** https://daily-habit-fitness-gym.vercel.app

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Available scripts](#available-scripts)
- [Project structure](#project-structure)
- [Deployment](#deployment)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)

## Features

- Single-page landing experience with services, facilities, membership options, location, hours, coaches, and testimonials.
- Registration form with shared client and server validation.
- Leads stored server-side in a dedicated Google Sheet.
- On-site success state and an automated confirmation email to each lead.
- Daily email digest of new leads for the coach.
- Private `/ops` owner workspace for editing website content, uploading media, and reviewing inquiries.
- Dark and light themes, with dark as the default.

Out of scope: member accounts, payments, attendance, analytics, and medical or health intake.

## Tech stack

| Area | Tools |
| --- | --- |
| Framework | Next.js (App Router), React, TypeScript |
| Styling | Tailwind CSS with project CSS variables |
| Validation | Zod |
| Data | Google Sheets API (leads), Neon Postgres with Drizzle ORM (site content and auth) |
| Auth | Better Auth (single provisioned owner) |
| Media | Cloudinary (signed uploads and optimized delivery) |
| Email | Resend |
| Hosting | Vercel, including the daily cron job |
| Testing | Vitest, React Testing Library, Playwright, axe-core |

## Getting started

### Prerequisites

- Node.js LTS and npm
- A Google Cloud project with the Sheets API enabled, and a service account with editor access to the lead spreadsheet
- A Resend account with a verified sending domain
- A Neon database and a Cloudinary account (for the owner workspace)
- A Vercel project (for deployment)

### Installation

```bash
git clone https://github.com/luisantonioj/daily-habit-fitness-gym.git
cd daily-habit-fitness-gym
npm install
cp .env.example .env.local   # then fill in the values
```

### Database and owner setup

```bash
npm run db:migrate
npm run ops:seed
npm run ops:create-owner     # run once for a new owner account
```

The seed is safe to rerun: it creates missing sections, upgrades older payloads additively, and preserves owner edits. Keep `ADMIN_CONTENT_ENABLED=false` until the seed reports no invalid sections and the public page has been checked, then set it to `true` and restart the app.

After provisioning the owner, remove `OWNER_PROVISION_PASSWORD` from the environment. If the owner loses access, run `npm run ops:reset-owner-password`.

### Run locally

```bash
npm run dev
```

Open http://localhost:3000.

### Google Sheet setup

1. Create a private spreadsheet with a tab named `Leads`.
2. Add the exact header row defined in [`docs/architecture.md`](docs/architecture.md).
3. Share the spreadsheet with the service account as an editor.
4. Set `GOOGLE_SHEETS_SPREADSHEET_ID` and `GOOGLE_SHEETS_LEADS_RANGE`.

## Environment variables

Copy `.env.example` to `.env.local` and set the following:

| Variable | Purpose |
| --- | --- |
| `GOOGLE_SHEETS_SPREADSHEET_ID` | ID of the dedicated lead spreadsheet. |
| `GOOGLE_SHEETS_LEADS_RANGE` | A1 range for the `Leads` table, for example `Leads!A:S`. |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Server-side Google service account email. |
| `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` | Server-side service account private key, with escaped newlines if required by the host. |
| `RESEND_API_KEY` | Resend API key. |
| `EMAIL_FROM` | Verified sender, for example `Daily Habit Fitness Gym <hello@example.com>`. |
| `COACH_EMAIL` | Destination for the daily lead digest. |
| `CRON_SECRET` | Secret used to protect the scheduled digest route. |
| `LEADS_ENABLED` | Server-side gate for lead capture; use `false` for UI-only Preview deployments and `true` only after storage and notification services are ready. |
| `NEXT_PUBLIC_SITE_URL` | Canonical public site URL for email links and metadata. |
| `LEADS_TIME_ZONE` | Display timezone; default is `Asia/Manila`. |
| `DATABASE_URL` | Neon Postgres connection URL for content and Better Auth. |
| `BETTER_AUTH_SECRET` | Random application secret used to sign owner sessions. |
| `OWNER_EMAIL` | The only email allowed to use `/ops`. |
| `OWNER_PROVISION_PASSWORD` | One-time password used only with `npm run ops:create-owner`. |
| `OWNER_PROVISIONING` | Internal one-time gate set by the provisioning script; do not add to a deployed app. |
| `ADMIN_CONTENT_ENABLED` | Use `false` until migration and seed are complete; then set `true` to publish Neon content. |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary account name. |
| `CLOUDINARY_API_KEY` | Server-side Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Server-side Cloudinary secret; never expose it to the browser. |
| `CLOUDINARY_NOTIFICATION_URL` | Optional public HTTPS URL for `/api/webhooks/cloudinary`; defaults to the configured site URL. |
| `GOOGLE_SHEETS_URL` | Optional link to the owner's private inquiry spreadsheet. |

Never commit `.env.local`, service-account JSON, private keys, or live lead data. Google, email, database, and Cloudinary credentials must stay on the server.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Create a production build. |
| `npm run start` | Serve the production build. |
| `npm run lint` | Run ESLint. |
| `npm run typecheck` | Run the TypeScript compiler without emitting. |
| `npm run test` | Run unit and component tests with Vitest. |
| `npm run test:e2e` | Run browser tests with Playwright. |
| `npm run db:generate` | Generate Drizzle migrations from the schema. |
| `npm run db:migrate` | Apply database migrations. |
| `npm run ops:seed` | Seed editable site content into Neon. |
| `npm run ops:create-owner` | Provision the single owner account. |
| `npm run ops:reset-owner-password` | Reset the owner password without email. |

Run `lint`, `typecheck`, `test`, and `build` before opening a pull request.

## Project structure

```text
app/                    Next.js routes, layout, owner workspace, and API route handlers
components/landing/     Landing page sections and site header
components/lead-form/   Lead form and submission states
components/legal/       Shared layout for privacy, terms, and accessibility pages
components/ops/         Private owner workspace screens
components/theme/       Persisted dark/light theme toggle
content/                Typed site content and media metadata
lib/                    Validation, database, auth, content, Sheets, and email logic
drizzle/                Versioned Postgres migrations
public/                 Brand assets, photos, and videos
scripts/                Seed and owner provisioning scripts
tests/                  Unit, integration, accessibility, and browser tests
docs/                   Product, architecture, design, and operations docs
skills/grill-me/        Installable requirements-interview skill
```

## Deployment

The app is deployed on Vercel.

1. Add all required environment variables to the Vercel project.
2. Verify the sending domain in Resend and configure `EMAIL_FROM`.
3. The daily digest cron is defined in `vercel.json` and runs at 00:00 UTC (08:00 Asia/Manila). Confirm requests carry the expected `CRON_SECRET` authorization header.
4. For a UI-only preview, set `LEADS_ENABLED=false`. The form stays visible but does not submit, and the lead API returns `503`. Enable lead capture only after the Sheet, Resend, and cron smoke tests pass.

See the [deployment runbook](docs/runbook.md) for the full checklist.

## Documentation

- [Project context](docs/context.md): vision, audience, and user flows
- [Architecture](docs/architecture.md): system design and data model
- [Design](docs/design.md): design system, theme, and brand rules
- [Runbook](docs/runbook.md): content handoff and deployment
- [Owner guide](docs/ops-owner-guide.md): using the `/ops` workspace
- [Agents](docs/agents.md): engineering rules for contributors and AI agents

## Contributing

1. Create a branch from `main` (for example `feat/...`, `fix/...`, or `docs/...`).
2. Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages.
3. Make sure lint, type checks, tests, and the build pass.
4. Open a pull request with a short description of the change.

Site content, prices, hours, coaches, testimonials, and media must be verified by the coach before public release.

## License

Distributed under the MIT License. See [`LICENSE`](LICENSE) for details.
