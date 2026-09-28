import Image from "next/image";
import { HeroSection, type HeroMediaContent } from "@/components/landing/hero-section";
import { SiteHeader } from "@/components/landing/site-header";
import { LeadForm } from "@/components/lead-form/lead-form";
import { stitchContent, type MediaAsset } from "@/content/site";
import { getPublicContentOverrides } from "@/lib/ops/public-content";

type ManagedCoach = { id: string; name: string; role: string; biography: string; quote: string; note: string; media: MediaAsset; visible: boolean };
type ManagedOffering = { id: string; name: string; description: string; badge: string; priceMinor: number | null; priceLabel: string; currency: string; priceNote: string; features: string[]; exclusions: string[]; featured: boolean; visible: boolean };
type ManagedPhoto = { id: string; media: MediaAsset; caption: string; visible: boolean };
type ManagedExperiencePhoto = { id: string; title: string; description: string; media: MediaAsset; visible: boolean };

function Icon({ name, className = "" }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`} aria-hidden="true">{name}</span>;
}

function ArrowForward() {
  return <Icon name="arrow_forward" />;
}

function SectionHeader({ eyebrow, title, description, id, centered = false }: { eyebrow: string; title: string; description?: string; id: string; centered?: boolean }) {
  return (
    <div className={`stitch-section-header${centered ? " is-centered" : ""}`}>
      <span className="stitch-eyebrow">{eyebrow}</span>
      <h2 id={id}>{title}</h2>
      {description ? <p>{description}</p> : null}
    </div>
  );
}

function MediaImage({ media, className = "" }: { media: MediaAsset; className?: string }) {
  return <Image className={className} src={media.src} alt={media.alt} fill sizes="(max-width: 900px) 100vw, 50vw" />;
}

export async function LandingPage() {
  const { benefits, experience, coaching, tour, memberships, community, faq, location, form, footer } = stitchContent;
  const leadsEnabled = process.env.LEADS_ENABLED === "true";
  const managed = await getPublicContentOverrides();
  const heroContent = managed.hero as HeroMediaContent | undefined;
  const managedCoaches = (managed.coaches as { items?: ManagedCoach[] } | undefined)?.items;
  const coachCards = managedCoaches
    ? managedCoaches.filter((coach) => coach.visible).map(({ name, role, biography, quote, note, media }) => ({ name, role, biography, quote, note, label: role, media }))
    : coaching.coaches;
  const managedCommunity = (managed.community as { items?: ManagedPhoto[] } | undefined)?.items?.filter((photo) => photo.visible) ?? [];
  const managedOfferings = (managed.offerings as { title: string; description: string; note: string; items: ManagedOffering[] } | undefined);
  const displayedMemberships = managedOfferings ? {
    ...memberships,
    title: managedOfferings.title,
    description: managedOfferings.description,
    note: managedOfferings.note,
    tiers: managedOfferings.items.filter((item) => item.visible).map((item) => ({
      ...item,
      price: item.priceMinor === null ? item.priceLabel || "Contact us" : new Intl.NumberFormat("en-PH", { style: "currency", currency: item.currency }).format(item.priceMinor / 100),
    })),
  } : memberships;
  const managedSettings = managed.settings as { address: string; addressCopy?: string; hours: string; phone: string; email: string; facebook: string; instagram?: string; mapDirectionsUrl?: string; experienceTitle: string; experienceDescription: string; experiencePhotos: ManagedExperiencePhoto[]; faq: { id: string; question: string; answer: string }[] } | undefined;
  const experienceCards = managedSettings ? managedSettings.experiencePhotos.filter((photo) => photo.visible).map((photo, index) => ({
    ...(experience.cards[index] ?? { label: "Gym Experience", corner: "", chips: [] as string[] }),
    title: photo.title, copy: photo.description, media: photo.media,
  })) : experience.cards;
  const displayLocation = managedSettings ? {
    ...location, address: managedSettings.address, addressCopy: managedSettings.addressCopy || location.addressCopy, hours: managedSettings.hours, hoursRows: [] as [string, string][],
    phone: managedSettings.phone, email: managedSettings.email, facebook: managedSettings.facebook, instagram: managedSettings.instagram || "",
  } : location;
  const faqItems = managedSettings?.faq ?? faq.items;
  const mapEmbedUrl = managedSettings ? `https://maps.google.com/maps?q=${encodeURIComponent(displayLocation.address)}&t=&z=16&ie=UTF8&iwloc=&output=embed` : location.mapEmbedUrl;
  const mapDirectionsUrl = managedSettings?.mapDirectionsUrl || (managedSettings ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(displayLocation.address)}` : location.mapDirectionsUrl);

  return (
    <div className="site-frame">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SiteHeader />

      <main id="main-content" className="stitch-page">
        <HeroSection content={heroContent} fallbackImages={managedCommunity.map((photo) => photo.media.src)} />

        <section className="stitch-section stitch-benefits" id="benefits" aria-labelledby="benefits-title">
          <div className="site-shell">
            <div className="stitch-section-header-row"><SectionHeader id="benefits-title" eyebrow={benefits.eyebrow} title={benefits.title} description={benefits.description} /><span className="stitch-section-index">01 / 04</span></div>
            <div className="stitch-benefit-grid">
              {benefits.cards.map((card) => <article className="stitch-benefit-card" key={card.title}><div className="stitch-card-icon"><Icon name={card.icon} /></div><div className="stitch-card-copy"><h3>{card.title}</h3><p>{card.copy}</p></div><div className="stitch-card-tag">{card.tag}<Icon name="check_circle" /></div></article>)}
            </div>
          </div>
        </section>

        <section className="stitch-section stitch-experience" id="experience-services" aria-labelledby="experience-title">
          <div className="site-shell">
            <SectionHeader id="experience-title" eyebrow={experience.eyebrow} title={managedSettings?.experienceTitle ?? experience.title} description={managedSettings?.experienceDescription ?? experience.description} centered />
            <div className="stitch-service-grid">
              {experienceCards.map((card) => (
                <article className="stitch-service-card" key={card.title}>
                  <div className="stitch-service-media">
                    <MediaImage media={card.media} />
                    <div className="stitch-service-shade" aria-hidden="true" />
                    <span className="stitch-service-label"><Icon name="fiber_manual_record" />{card.label}</span>
                    <span className="stitch-service-corner">{card.corner}</span>
                  </div>
                  <div className="stitch-service-body">
                    <h3>{card.title}</h3>
                    <p>{card.copy}</p>
                    <ul>
                      {card.chips.map((chip) => (
                        <li className={chip === card.chips[card.chips.length - 1] ? "is-accent" : ""} key={chip}>
                          {chip}
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="stitch-section stitch-coaching" id="coaching-media" aria-labelledby="coaching-title">
          <div className="site-shell">
            <div className="stitch-section-header-row">
              <SectionHeader id="coaching-title" eyebrow={coaching.eyebrow} title={coaching.title} />
              <span className="stitch-section-index">02 / 04</span>
            </div>
            <div className="stitch-coach-grid">
              {coachCards.map((coach) => (
                <article className="stitch-coach-profile" key={coach.name}>
                  <div className="stitch-coach-photo">
                    <MediaImage media={coach.media} />
                    <span className="stitch-coach-label">{coach.label}</span>
                  </div>
                  <div className="stitch-coach-profile-body">
                    <div>
                      <span className="stitch-coach-role">{coach.role}</span>
                      <h3>{coach.name}</h3>
                    </div>
                    {"biography" in coach && coach.biography ? <p>{coach.biography}</p> : null}
                    {coach.quote ? <p>“{coach.quote}”</p> : null}
                    <span className="stitch-coach-note"><Icon name="verified" />{coach.note}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="stitch-section stitch-tour" aria-labelledby="tour-title">
          <div className="site-shell stitch-tour-grid"><div className="stitch-tour-copy"><SectionHeader id="tour-title" eyebrow={tour.eyebrow} title={tour.title} description={tour.description} /><a className="stitch-button stitch-button-secondary" href="#location-contact">{tour.cta}<ArrowForward /></a><div className="stitch-tour-features">{tour.features.map((feature) => <span key={feature}><Icon name={feature.includes("Sanitization") ? "sanitizer" : "lock_clock"} />{feature}</span>)}</div></div><div className="stitch-tour-media"><MediaImage media={tour.media} /><div className="stitch-tour-overlay" aria-hidden="true" /><span className="stitch-tour-play"><Icon name="play_arrow" /></span><span className="stitch-tour-duration">{tour.duration}</span></div></div>
        </section>

        <section className="stitch-section stitch-memberships" id="memberships" aria-labelledby="memberships-title">
          <div className="site-shell"><SectionHeader id="memberships-title" eyebrow={displayedMemberships.eyebrow} title={displayedMemberships.title} description={displayedMemberships.description} centered /><div className="stitch-membership-grid">{displayedMemberships.tiers.map((tier) => <article className={`stitch-membership-card${tier.featured ? " is-featured" : ""}`} key={tier.name}><span className="stitch-tier-badge">{tier.badge}</span><h3>{tier.name}</h3><p>{tier.description}</p><div className="stitch-tier-price"><strong>{tier.price}</strong>{tier.priceNote ? <span>{tier.priceNote}</span> : null}</div><ul>{tier.features.map((feature) => <li key={feature}><Icon name="check" />{feature}</li>)}{tier.exclusions.map((feature) => <li className="is-excluded" key={feature}><Icon name="remove" />{feature}</li>)}</ul><a className={`stitch-tier-button${tier.featured ? " is-primary" : ""}`} href="#register">Select Plan <ArrowForward /></a>{tier.featured ? <span className="stitch-community-favorite"><Icon name="star" />Community Favorite</span> : null}</article>)}</div><p className="stitch-membership-note"><Icon name="info" />{displayedMemberships.note}</p></div>
        </section>

        <section className="stitch-section stitch-community" aria-labelledby="community-title">
          <div className="site-shell"><SectionHeader id="community-title" eyebrow={community.eyebrow} title={community.title} /><div className="stitch-community-grid"><article className="stitch-feed-card"><div className="stitch-feed-image"><MediaImage media={community.feed.media} /><div className="stitch-feed-shade" aria-hidden="true" /></div><div className="stitch-feed-body"><div className="stitch-feed-meta"><b>{community.feed.label}</b><span>{community.feed.timestamp}</span></div><div className="stitch-feed-tags">{community.feed.tags.map((tag) => <span key={tag}>{tag}</span>)}</div><blockquote>“{community.feed.quote}”</blockquote><p>{community.feed.copy}</p><div className="stitch-feed-stats"><span><Icon name="favorite" />{community.feed.celebrations}</span><span><Icon name="chat_bubble" />{community.feed.comments}</span><b>#NoEgoJustHabits</b></div></div></article><div className="stitch-testimonial-list">{community.testimonials.map((testimonial) => <article className="stitch-testimonial" key={testimonial.name}><div className="stitch-testimonial-person"><Image src={testimonial.media.src} alt={testimonial.media.alt} width={96} height={96} /><div><b>{testimonial.name}</b><small>{testimonial.detail}</small></div></div><p>“{testimonial.quote}”</p><span className="stitch-testimonial-star"><Icon name="star" /></span></article>)}</div></div></div>
          {managedCommunity.length ? <div className="site-shell stitch-owner-community-gallery">{managedCommunity.map((photo) => <figure key={photo.id}><div><Image src={photo.media.src} alt={photo.media.alt} fill sizes="(max-width: 640px) 50vw, 25vw" /></div>{photo.caption ? <figcaption>{photo.caption}</figcaption> : null}</figure>)}</div> : null}
        </section>

        <section className="stitch-section stitch-faq" id="faq" aria-labelledby="faq-title"><div className="site-shell stitch-faq-grid"><SectionHeader id="faq-title" eyebrow={faq.eyebrow} title={faq.title} description={faq.description} /><div className="stitch-faq-list">{faqItems.map((item) => <details key={item.question}><summary>{item.question}<Icon name="expand_more" /></summary><p>{item.answer}</p></details>)}</div></div></section>

        <section className="stitch-section stitch-location" id="location-contact" aria-labelledby="location-title">
          <div className="site-shell">
            <SectionHeader id="location-title" eyebrow={location.eyebrow} title={location.title} />
            <div className="stitch-location-grid">
              <div className="stitch-location-cards">
                <article>
                  <div><Icon name="pin_drop" /><h3>{location.addressTitle}</h3></div>
                    <strong>{displayLocation.address}</strong>
                  <p>{displayLocation.addressCopy}</p>
                </article>
                <article>
                  <div><Icon name="schedule" /><h3>Operating Hours</h3></div>
                    <strong>{displayLocation.hours}</strong>
                  <dl>
                    {displayLocation.hoursRows.map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
                <article>
                  <div><Icon name="contact_phone" /><h3>Direct Contact</h3></div>
                  <div className="stitch-contact-links">
                    <a href={`tel:${displayLocation.phone.replace(/\s+/g, "")}`} className="stitch-contact-link">
                      <Icon name="call" />
                      <span>{displayLocation.phone}</span>
                    </a>
                    <a href={`mailto:${displayLocation.email}`} className="stitch-contact-link">
                      <Icon name="mail" />
                      <span>{displayLocation.email}</span>
                    </a>
                    {displayLocation.facebook ? <a href={displayLocation.facebook} target="_blank" rel="noopener noreferrer" className="stitch-contact-link">
                      <Icon name="link" />
                      <span>Facebook page</span>
                    </a> : null}
                    {displayLocation.instagram ? <a href={displayLocation.instagram} target="_blank" rel="noopener noreferrer" className="stitch-contact-link"><Icon name="photo_camera" /><span>Instagram page</span></a> : null}
                  </div>
                  <p>{location.contactCopy}</p>
                </article>
              </div>
              <div className="stitch-map">
                <iframe
                  title="Daily Habit Fitness Gym Google Maps Location"
                  src={mapEmbedUrl}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="stitch-map-iframe"
                />
                <div className="stitch-map-callout">
                  <div>
                    <i aria-hidden="true" />
                    <div>
                      <b>{location.mapLabel}</b>
                      <span>{managedSettings ? displayLocation.address : location.mapSubLabel}</span>
                    </div>
                  </div>
                  <a href={mapDirectionsUrl} target="_blank" rel="noopener noreferrer">
                    {location.cta}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="stitch-section stitch-registration" id="register" aria-labelledby="register-title"><div className="site-shell stitch-registration-shell"><SectionHeader id="register-title" eyebrow={form.eyebrow} title={form.title} description={form.description} centered /><LeadForm enabled={leadsEnabled} /></div></section>
      </main>

      <footer className="stitch-footer"><div className="site-shell"><div className="stitch-footer-grid"><div className="stitch-footer-brand"><Image className="stitch-footer-logo" src="/brand/daily-habit-logo.png" alt="Daily Habit Fitness Gym" width={1200} height={630} /><p>{footer.description}</p><div className="stitch-footer-verified"><Icon name="verified" />{footer.verification}</div></div><div className="stitch-footer-links"><span>Explore</span>{footer.explore.map(([label, href]) => <a href={href} key={label}>{label}</a>)}</div><div className="stitch-footer-links"><span>Member Support</span>{footer.support.map(([label, href]) => <a href={href} key={label}>{label}</a>)}</div><div className="stitch-footer-links"><span>Facility</span><p>{footer.facility}</p><p className="stitch-footer-location"><Icon name="location_on" />{footer.location}</p></div></div><div className="stitch-footer-bottom"><span>{footer.copyright}</span><div><a href="#privacy-policy">Privacy Policy</a><a href="#accessibility">Accessibility Statement</a><a href="#terms">Terms of Service</a></div></div></div></footer>
    </div>
  );
}
