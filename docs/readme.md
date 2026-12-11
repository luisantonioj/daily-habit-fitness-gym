# Daily Habit Fitness Gym

Daily Habit Fitness Gym is a mobile-first lead-generation website for a local gym. It is designed to make the gym approachable for beginners and people restarting their fitness journey, then turn interest into a qualified inquiry that the coach can follow up on.

## Product scope

The first release includes:

- A polished single-page landing experience.
- Stitch sample information about services, facilities, membership options, location, hours, coaches, and testimonials as temporary content.
- Remote Stitch sample photos and videos as temporary media references.
- A registration form for interested visitors.
- Server-side persistence to a dedicated Google Sheet.
- An on-site success state and an automated confirmation email to the lead.
- A daily email digest for the coach.
- A private `/ops` owner workspace for public website content and the existing inquiry Sheet.

The owner workspace does not include member accounts, payments, attendance, analytics, or medical/health intake.

## Technology stack

- Next.js App Router with TypeScript.
- React for UI composition.
- Tailwind CSS plus project CSS variables for responsive styling, Stitch-inspired layout tokens, and dark/light themes.
- Zod for shared request validation.
- Google Sheets API for the `Leads` worksheet.
- Neon Postgres with Drizzle ORM for editable site content and owner authentication records.
- Better Auth for the provisioned owner's email/password login.
- Cloudinary for signed photo and video uploads with optimized delivery.
- Resend for transactional emails.
- Vercel for hosting and the daily cron trigger.
- Vitest and React Testing Library for unit and component tests.
- Playwright for browser-level lead-form coverage.

The Next.js server layer uses App Router Route Handlers under `app/api`. Keep Google and email credentials on the server; the browser must never receive them.

## Prerequisites

- Node.js LTS.
- npm.
- A Google Cloud project with the Sheets API enabled.
- A service account that has access to the dedicated Google Sheet.
- A Resend account and verified sending domain for production email.
- A Vercel project for production deployment.
- A Neon database and Cloudinary account for owner content management.

## Local setup

```bash
npm install
cp .env.example .env.local
# Add the required values to .env.local before running the database commands.
npm run db:migrate
npm run ops:seed
# Run this once for a new owner account; do not repeat for an existing owner.
npm run ops:create-owner
npm run dev
```

The seed uses the current rendered site content, the ordered `content/community-photos.ts` manifest, and the bundled hero videos. It is safe to rerun: it creates missing sections, upgrades older payloads additively, and preserves owner edits. Keep `ADMIN_CONTENT_ENABLED=false` until the seed reports no invalid sections and the public page has been checked; then set it to `true` and restart the app. `/ops` also shows missing, invalid, provider, and publishing-disabled states separately.

Open `http://localhost:3000` in a browser. Use the test and build commands below before creating a commit.

## Environment variables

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

Never commit `.env.local`, service-account JSON, private keys, or live lead data.

Provision the owner once after the database migration: set `OWNER_EMAIL` and a strong `OWNER_PROVISION_PASSWORD`, run `npm run ops:create-owner`, then remove the one-time password from the environment. Add `DATABASE_URL`, `BETTER_AUTH_SECRET`, `OWNER_EMAIL`, and Cloudinary credentials to the private deployment environment. See `docs/runbook.md` and `docs/ops-owner-guide.md` for deployment and owner steps.

## Google Sheet setup

1. Create a private spreadsheet with a tab named `Leads`.
2. Add the exact header row defined in `docs/architecture.md`.
3. Share the spreadsheet with the Google service account as an editor.
4. Add the spreadsheet ID and range to the deployment environment.
5. Keep staff-managed follow-up fields available to the coach without changing the application-owned headers.

## Resend and Vercel setup

1. Verify the sending domain in Resend.
2. Create the required API key and configure the sender address.
3. Add all environment variables to local development and Vercel environments.
4. Configure the daily cron path in `vercel.json`.
5. Confirm the production cron request contains the expected `CRON_SECRET` authorization header.

The default daily digest is scheduled for 00:00 UTC, which corresponds to 08:00 in Asia/Manila. Vercel cron timing and plan limits must be checked during deployment.

For a UI-only Preview, set `LEADS_ENABLED=false`. The form remains visible for review but does not submit, and direct lead API calls return a generic `503`. Enable lead capture only in a Preview with test services first, then in Production after the Sheet, Resend, and cron smoke tests pass.

## Project structure

```text
app/                    Next.js routes, layout, page, admin, and API handlers
components/landing/     Landing sections and responsive site header
components/ops/         Private owner operations screens
components/theme/       Persisted dark/light theme toggle
components/lead-form/   Lead form and submission states
content/                Typed Stitch sample content and remote media metadata
lib/                    Validation, Neon, auth, content, Sheets, email, and shared utilities
drizzle/                Versioned Neon/Postgres migrations
public/brand/           Supplied Daily Habit logo lockup and mark
public/media/           Approved coach-provided photos and videos
tests/                  Unit, integration, accessibility, and browser tests
docs/                   Product, engineering, architecture, design, and skill context
skills/grill-me/        Installable requirements-interview skill package
```

## Useful commands

```bash
npm run dev
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
```

## Content ownership

The current adaptation intentionally uses the supplied Stitch sample claims, prices/placeholders, hours, address, coaches, testimonials, metrics, amenities, social links, and remote media. The coach must verify all of them before public release; do not add new unverified content beyond the sample.

## Theme and brand handoff

Dark mode is the default. Visitors can switch to light mode from the header; the selection is stored locally under `daily-habit-theme` and is not submitted with lead data. Both modes use the same `#111416` black, `#FFF200` electric yellow, white, and slate-gray brand family. Keep the supplied files in `public/brand/` unchanged and use only coach-approved media in `public/media/`. Before replacing a placeholder, record the approved filename, usage rights, alt text, crop, caption, and video poster/transcript in the content handoff.

See the remaining documentation for the product context, engineering rules, architecture, design system, `grill-me` workflow, and the [content handoff and deployment runbook](runbook.md).
