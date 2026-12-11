# Design System and UX Guidelines

## Design direction

Use the refreshed landing page from the current `main` integration as the layout and interaction baseline: a full-screen responsive video hero, floating brand bar, navbar revealed after scrolling, editorial gym typography, dark surfaces, yellow actions, and a welcoming tone for beginners. The owner workspace follows the same palette but keeps a compact, form-first layout. Treat the sample content as temporary official-site content and do not invent additional facts.

Use the sample's remote media URLs for this adaptation. The coach must verify image availability, rights, accuracy, and final production suitability before launch. Do not make the visitor feel that they must already be fit to belong.

## Design tokens and themes

Keep these values in CSS variables so the future mockup can replace them without rewriting components:

```css
[data-theme="dark"] {
  --stitch-bg: #111416;
  --stitch-surface: #1d2022;
  --stitch-low: #191c1e;
  --stitch-high: #272a2c;
  --stitch-highest: #323537;
  --stitch-text: #e1e2e5;
  --stitch-secondary: #c3c7cb;
  --stitch-variant: #ccc7aa;
  --stitch-accent: #f3e700;
  --stitch-accent-text: #f3e700;
  --stitch-accent-border: #f3e700;
  --stitch-on-accent: #353200;
  --stitch-border: #323537;
}

[data-theme="light"] {
  --stitch-bg: #f3f0e9;
  --stitch-surface: #ffffff;
  --stitch-low: #e7e3da;
  --stitch-high: #e1dfd7;
  --stitch-highest: #d1cec4;
  --stitch-text: #111416;
  --stitch-secondary: #526066;
  --stitch-variant: #66625a;
  --stitch-accent: #f3e700;
  --stitch-accent-text: #5d6200;
  --stitch-accent-border: #5d6200;
  --stitch-on-accent: #353200;
  --stitch-border: #b8b5ac;
}

:root {
  --color-danger: #b64238;
  --color-focus: #2859c5;
  --radius-card: 1.25rem;
  --radius-pill: 999px;
  --shadow-card: 0 1.5rem 4rem rgb(17 20 22 / 0.12);
  --content-max: 76rem;
}
```

Dark mode is the default because it reflects the supplied brand reference. Light mode is a complete warm-paper inverse using the same black, white, yellow, slate-gray, and warm-gray family. `--stitch-accent` is reserved for fills, progress, status dots, and decorative treatment; `--stitch-accent-text` and `--stitch-accent-border` must be used for light-theme text and boundaries because bright yellow does not meet contrast on light surfaces. Body text and meaningful controls must meet WCAG AA contrast. Focus styling must remain visible against both themes. Native controls must receive the matching `color-scheme`.

The theme toggle sets `data-theme` on `<html>` and persists the value under the `daily-habit-theme` local-storage key. The server-rendered default is dark; a small pre-paint initialization script applies a saved choice before the page becomes visible. The toggle must expose its state through `aria-pressed` and a useful accessible label.

Approved local brand assets are stored at `public/brand/daily-habit-logo.png` for the full lockup and `public/brand/daily-habit-mark.png` for the kettlebell/lightning mark. Use the exact sample remote images from `lh3.googleusercontent.com` for temporary content and keep their alt text and display roles in the typed content model.

## Page structure

1. **Header** — logo/name, section links, and a high-visibility registration CTA.
2. **Hero** — full-screen responsive video with a floating brand bar and registration CTA. Keep the hero free of visible heading/paragraph overlays; use a screen-reader-only page heading. At 640px, load the matching mobile or desktop video, use desktop as the mobile fallback, and show a poster or bundled photo if playback is unavailable or reduced motion is enabled.
3. **Why Daily Habit** — three to four benefits focused on support, consistency, practical access, and community.
4. **Training environment** — equipment, facilities, coaching, or programs using only confirmed facts.
5. **Media gallery** — approved photos and video with responsive crops and poster images.
6. **Membership or rates** — published prices only when confirmed; otherwise a clear “ask about membership” CTA.
7. **Social proof** — testimonials, member quotes, or approved community evidence.
8. **FAQ** — beginner concerns, what to bring, first visit, schedule, and membership questions.
9. **Visit the gym** — address, hours, phone, map/directions link, and social links.
10. **Registration form** — contact and fitness intent fields with consent and clear expectations.
11. **Footer** — privacy notice link, social links, copyright, and secondary contact CTA.

## Component expectations

- `SiteHeader`: responsive navigation with an accessible menu button on small screens, the supplied mark/full lockup, and a dark/light theme toggle.
- `HeroSection`: responsive, control-free video hero, floating brand bar, poster fallback, and accessible hidden page heading.
- `BenefitGrid`: short, scannable benefit cards with simple icon or text treatment.
- `FacilitySection`: factual content paired with media.
- `MediaGallery`: responsive image grid and optional video card.
- `OfferSection`: rates or membership prompt with an owner-confirmation boundary.
- `TestimonialSection`: quote, name/descriptor, and permission status.
- `FaqSection`: native disclosure behavior where possible.
- `VisitSection`: practical visit details and directions CTA.
- `LeadForm`: labeled fields, inline errors, loading state, success state, and retryable failure state.
- `SiteFooter`: policy and contact links.
- `OpsLayout`: compact owner navigation and restrained use of the existing dark/light tokens.
- `OpsEditor`: visible field labels, saved/error feedback, compact previews, and destructive-action confirmation.

## Owner operations

The private `/ops` area uses the same theme variables, typefaces, focus rings, and accent colors as the public site. Prefer dense, direct forms and readable tables over hero artwork or marketing-sized type. On small screens, navigation collapses to a compact menu and inquiry rows become stacked cards. Always show save progress and errors beside the relevant action. The owner can preview media and save changes immediately; do not add an unpublished draft workflow.

## Responsive behavior

- Design mobile-first for social traffic.
- Keep the primary CTA visible in the first viewport and repeat it after major decision points.
- Use a single-column layout on phones (320–430px), progressively introduce two-column grids on tablets/iPads (768–1180px), and use the full Stitch composition on laptops and large screens (1280–1920px).
- Verify phones at 320×800, 360×800, 390×844, and 430×932; tablets/iPads at 768×1024, 820×1180, 834×1194, and 1024×768; and laptops at 1280×800, 1366×768, 1440×900, 1536×864, and 1920×1080.
- Avoid horizontal scrolling, tiny tap targets, and text over busy imagery.
- Keep form fields full-width on mobile and place related fields side by side only when space permits.
- Ensure hero media has a defined aspect ratio to avoid layout shifts.
- Keep the header compact without hiding the primary CTA behind unnecessary interaction.
- Keep the yellow CTA and dark logo backing visually intentional in light mode without using bright yellow for small text.
- Keep the mobile header controls reachable; collapse the CTA to an icon at narrow phone widths, keep the menu open state within the viewport, and use at least 44px touch targets.
- Keep tablet landscape navigation in the accessible menu until the full navigation fits; show the full navigation and coach status chip only on wide laptop layouts.
- Use two membership columns at tablet landscape widths and three columns only when laptop content remains readable.

## Section layout and scrolling

- Lead with photos and short labels. Long descriptions stay in the content model but are not shown on the landing page; FAQ answers stay behind their disclosures.
- On laptops and desktops (at least 1024px wide and 640px tall), every landing section fills the screen and the page snaps one section at a time (`scroll-snap-type: y mandatory`, `scroll-snap-stop: always`). Each section's content must fit inside the screen at 1280×720 and 1366×768 without being cut off.
- Phones and tablets scroll freely. Rows of photos (training floor, coaches, testimonials, membership tiers on narrow screens) become horizontal swipe rows that show part of the next card.
- Section content fades and rises into place once as it scrolls into view (`ScrollEffects` adds `has-reveal` to `<html>`; elements opt in with `data-reveal`). Content stays visible without JavaScript and with reduced motion.
- Desktop hover interactions are supplementary: training-floor photos expand on hover or focus, and coach quotes appear on hover or focus. Touch screens show that content without hovering.

## Interaction states

Every interactive component must define:

- Default state.
- Hover state where applicable.
- Keyboard focus state.
- Pressed/active state where applicable.
- Disabled state.
- Loading state.
- Error state.
- Success state.

The lead form must preserve entered values after recoverable errors and prevent duplicate clicks while submitting.

## Media requirements

- Preserve the sample's remote assets for the temporary adaptation and keep their source URLs centralized.
- Confirm remote image availability and usage permission before production publication.
- Provide responsive crops or object-position guidance for hero images.
- Provide poster images, gallery captions, and a text alternative for video. The hero has no visible playback controls or overlay copy; respect reduced-motion preferences by displaying the poster.
- Use descriptive alt text for informative images and empty alt text for decorative images.
- Compress images and use modern formats where supported.
- Do not autoplay video with sound.
- Respect reduced-motion preferences for video, carousels, and animated entrances.

## Accessibility

- Use landmarks: `header`, `nav`, `main`, `section`, and `footer`.
- Maintain a logical heading hierarchy with one page-level `h1`.
- Associate every form control with a visible label.
- Announce validation and submission status through accessible live regions.
- Preserve keyboard access to navigation, accordions, media controls, and the form.
- Provide a visible, high-contrast focus indicator.
- Keep touch targets at least 44px where practical.
- Do not rely on color alone to communicate errors or status.
- Ensure the theme toggle is reachable by keyboard and announces its current mode.
- Test at narrow mobile width, large desktop width, zoomed text, and reduced motion.
- Check keyboard flow and automated accessibility findings before launch.

## Content rules

- Prefer plain English and short paragraphs.
- Use encouraging language without promising guaranteed physical results.
- Keep calls to action specific: “Ask about membership”, “Plan your first visit”, or “Register your interest”.
- Preserve the sample's exact content during this adaptation, including any sample placeholders.
- Before production launch, require coach verification of prices, opening hours, address details, coach credentials, testimonials, metrics, amenities, and contact details.

## Final visual/content approval gate

The exact sample adaptation is intentionally visible in the current build, but it is not evidence that the sample facts are true for Daily Habit. Before launch, review the centralized content model against the coach-approved source of truth. Confirm every visible claim, metric, person/name, price or tier placeholder, testimonial and permission, service, amenity, address, hour, contact detail, certification statement, and remote image URL. Replace approved media with local coach-owned assets when available while preserving informative alt text, poster/caption support, and the same responsive composition.

## Owner operations UI

`/ops` and `/ops/login` use the same palette, Lexend headings, numbered eyebrows and rounded photo frames as the public page. Styles live in `app/ops/ops.css`, loaded only by the `/ops` layout.

- **Overview:** a yellow follow-up card with the new-inquiry count, plus photo tiles for each editor, using the current hero poster, first coach, first community photo and first gym photo.
- **Editors:** item cards show a thumbnail and a visible/hidden dot. A sticky save bar shows unsaved changes and holds **Save changes**.
- **Inquiries:** status pills are colour-coded and names get initials avatars. Below 720px each row becomes a card, and the details panel opens as a bottom sheet.
- **Navigation:** a full sidebar above 1100px, an icon rail from 721px to 1100px, and a sticky top bar with scrolling pill tabs on phones.
- **Sign in:** a photo panel sits beside the form, and stacks above it below 900px.
- **Motion:** short fade-and-rise when sections and tiles enter. Reduced-motion settings turn all of it off.
