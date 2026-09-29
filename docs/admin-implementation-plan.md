# Owner operations at `/ops`

## Stack

- Keep the existing Next.js App Router application for the site, admin UI, and server endpoints.
- Use Neon Postgres with Drizzle migrations for editable website content and authentication records.
- Use Better Auth for the owner email/password session, with registration disabled and the owner provisioned by a developer-only command.
- Use Cloudinary for signed, direct uploads and optimized image/video delivery.
- Keep Google Sheets as the authoritative inquiry store. The admin reads and updates the existing lead rows; Neon does not duplicate them.
- Keep existing Resend email and Vercel deployment.

## Owner workflow

`/ops` provides an overview, direct links to the website, Hero, Coaches, Community, Pricing & Offerings, Inquiries, and Website Settings. The compact interface reuses the site's charcoal, yellow, typography, and theme tokens. It uses labeled inputs, clear save/error states, previews, deletion confirmations, and a compact mobile navigation. Content readiness is shown per section; missing or invalid content does not block usable editors or inquiry management.

The owner can immediately save responsive hero videos/posters, coach profiles and portraits, community photos/captions, published offerings and prices, FAQs, gym experience copy/photos, and practical contact/location/hours/social links and nearby landmarks. The refreshed hero intentionally has no visible heading, paragraph, or playback controls; stored legacy hero copy remains for compatibility and is omitted from presentation and the browser payload. Content has stable IDs, visibility and ordering. Prices use integer minor units and currency/billing labels; “Contact us” remains available. Seed the current rendered site, including its curated community-photo manifest and both bundled hero videos.

Authentication protects every admin read, write, and upload-signature request. Only the provisioned owner identity is allowed. Public signup is disabled, sessions are secure, login is throttled, and private admin output is not indexed or shared-cacheable.

Cloudinary uploads are owner-authorized and signed server-side. Track processing state, keep the current public asset until a replacement is ready and saved, and clean up remote assets only when unreferenced. Start with configurable 10 MB image, 100 MB video, and 60-second video limits. The hero selects one responsive source at the 640px breakpoint, falls back from mobile to desktop video, and uses a poster or bundled community image when playback is unavailable. It respects reduced-motion preferences and stays control-free to match the refreshed landing page.

The inquiry screen searches, filters, paginates, and opens existing Sheet rows. It can change only staff status and notes, resolves writes by `lead_id`, detects stale staff edits, displays timestamps in Asia/Manila, and links to the Sheet. Raw cell writes protect text beginning with spreadsheet formula characters. Preserve all current public lead submission, confirmation, and digest behavior.

## Interfaces and rollout

Keep `POST /api/leads` compatible. Add Better Auth routes, server-protected content actions, owner inquiry read/update endpoints, signed-upload endpoint, and verified Cloudinary processing callback. Provider credentials and database access stay server-side. Use a feature flag to switch from seeded static content to database content; once enabled, database errors surface clearly instead of silently displaying stale pricing.

Develop against isolated Neon/media environments and a test Sheet/email recipient. Apply migrations, seed content, provision the owner, verify preview behavior, and then enable database-driven public content in production. Production provider credentials, owner email, and account-specific upload limits are deployment inputs.

## Grouped commits

1. `docs: define owner operations implementation plan` — this plan plus architecture, scope, and design updates.
2. `feat(db): add Neon content schema and seed tooling` — migrations, content model, environment checks, and idempotent current-content seed.
3. `feat(auth): secure operations access for the owner` — login, reset, owner provisioning, disabled signup, and server authorization.
4. `feat(ops): add responsive operations dashboard` — admin shell, navigation, overview, and shared form states.
5. `feat(media): add optimized Cloudinary uploads` — signed uploads, processing verification, previews, and safe asset cleanup.
6. `feat(ops): manage hero media and website content` — section editing and public landing-page data integration.
7. `feat(ops): add Google Sheets inquiry management` — list/details, search, staff updates, formula-safe writes.
8. `test(ops): cover owner workflows and release readiness` — owner workflows, access failures, media behavior, inquiry regression, accessibility, and build checks.
9. `docs: add operations setup and owner guide` — deployment/recovery and a short owner guide.

## Acceptance checks

- Owner login, logout, reset, signup rejection, expired-session handling, and unauthorized direct requests behave safely.
- Content CRUD, ordering, visibility, stale writes, and successful saves reflect publicly; seed reruns safely.
- Desktop/mobile hero choice, poster/photo fallback, reduced motion, and upload failures preserve usable public media.
- Existing Sheet rows, direct Sheet edits, provider failures, stale updates, and formula-like inquiry text are handled safely.
- Existing lead submission and digest behavior remains compatible.
- Run lint, typecheck, unit/integration tests, production build, and mobile/desktop E2E/accessibility checks.

## Scope defaults

One owner account; immediate saves; Sheets stays authoritative for inquiries; Neon stores website content/auth; Cloudinary handles uploaded media. No member accounts, payment flows, attendance, testimonials editor, analytics dashboard, or staff permissions in this release.
