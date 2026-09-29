import Image from "next/image";
import { CommunityGallery } from "@/components/landing/community-gallery";
import { HeroSection } from "@/components/landing/hero-section";
import { SiteHeader } from "@/components/landing/site-header";
import { LeadForm } from "@/components/lead-form/lead-form";
import { stitchContent, type MediaAsset } from "@/content/site";
import { communityPhotos as bundledCommunityPhotos } from "@/content/community-photos";
import { getPublicContentOverrides } from "@/lib/ops/public-content";

function Icon({ name, className = "" }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`} aria-hidden="true">{name}</span>;
}

function ArrowForward() {
  return <Icon name="arrow_forward" />;
}

function SectionHeader({ eyebrow, title, description, id, centered = false }: { eyebrow?: string; title: string; description?: string; id: string; centered?: boolean }) {
  return (
    <div className={`stitch-section-header${centered ? " is-centered" : ""}`}>
      {eyebrow ? <span className="stitch-eyebrow">{eyebrow}</span> : null}
      <h2 id={id}>{title}</h2>
      {description ? <p>{description}</p> : null}
    </div>
  );
}

function MediaImage({ media, className = "" }: { media: MediaAsset; className?: string }) {
  return <Image className={className} src={media.src} alt={media.alt} fill sizes="(max-width: 900px) 100vw, 50vw" />;
}

function socialLabel(url: string, fallback: string) {
  if (!url) return "";
  try { return new URL(url).pathname.split("/").filter(Boolean).at(-1) || fallback; }
  catch { return fallback; }
}

function mapEmbedFor(address: string) {
  const query = encodeURIComponent(`Daily Habit Fitness Gym, ${address || stitchContent.location.mapSubLabel}`);
  return `https://maps.google.com/maps?q=${query}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
}

function directionsFor(address: string) {
  const query = encodeURIComponent(`Daily Habit Fitness Gym, ${address || stitchContent.location.mapSubLabel}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

export async function LandingPage() {
  const content = await getPublicContentOverrides();
  const { benefits, coaching, gallery, community, form } = stitchContent;
  const settings = content?.settings;
  const fallbackExperience = stitchContent.experience;
  const fallbackMemberships = stitchContent.memberships;
  const fallbackFaq = stitchContent.faq;
  const location = {
    ...stitchContent.location,
    hours: settings?.hours ?? stitchContent.location.hours,
    phone: settings?.phone ?? stitchContent.location.phone,
    email: settings?.email ?? stitchContent.location.email,
    facebook: settings ? settings.facebook : stitchContent.location.facebook,
    facebookHandle: settings ? socialLabel(settings.facebook, stitchContent.location.facebookHandle) : stitchContent.location.facebookHandle,
    instagram: settings ? settings.instagram : stitchContent.location.instagram,
    landmarks: settings?.landmarks ?? stitchContent.location.landmarks,
    mapSubLabel: settings?.address ?? stitchContent.location.mapSubLabel,
    mapEmbedUrl: settings ? mapEmbedFor(settings.address) : stitchContent.location.mapEmbedUrl,
    mapDirectionsUrl: settings ? settings.mapDirectionsUrl || directionsFor(settings.address) : stitchContent.location.mapDirectionsUrl,
    contactCopy: settings?.addressCopy ?? stitchContent.location.contactCopy,
  };
  const experience = settings ? {
    ...fallbackExperience,
    title: settings.experienceTitle,
    description: settings.experienceDescription,
    cards: settings.experiencePhotos.filter((card) => card.visible).map((card) => ({
      title: card.title, copy: card.description, media: card.media, label: "", corner: "", chips: [],
    })),
  } : fallbackExperience;
  const coaches = content ? content.coaches.items.filter((coach) => coach.visible).map((coach) => ({
    name: coach.name, role: coach.role, quote: coach.quote, note: coach.note, label: "", media: coach.media,
  })) : coaching.coaches;
  const memberships = content ? {
    ...fallbackMemberships,
    title: content.offerings.title,
    description: content.offerings.description,
    note: content.offerings.note,
    tiers: content.offerings.items.filter((offering) => offering.visible).map((offering) => ({
      badge: offering.badge, name: offering.name, description: offering.description,
      price: offering.priceMinor === null ? (offering.priceLabel || "Contact us") : new Intl.NumberFormat("en-PH", { style: "currency", currency: offering.currency }).format(offering.priceMinor / 100),
      priceNote: offering.priceNote, features: offering.features, exclusions: offering.exclusions, featured: offering.featured,
    })),
  } : fallbackMemberships;
  const faq = settings ? { ...fallbackFaq, items: settings.faq } : fallbackFaq;
  const managedPhotos = content?.community.items.filter((photo) => photo.visible).map((photo) => ({
    id: photo.id, src: photo.media.src, alt: photo.media.alt, width: photo.media.width, height: photo.media.height, caption: photo.caption,
  }));
  const galleryPhotos = managedPhotos ?? bundledCommunityPhotos;
  const coachOnDuty = coaches[0] ? { name: coaches[0].name, media: coaches[0].media } : null;
  const footer = {
    ...stitchContent.footer,
    facility: settings ? `Open daily ${settings.hours} with active coach guidance.` : stitchContent.footer.facility,
    location: settings?.address || stitchContent.footer.location,
  };
  const leadsEnabled = process.env.LEADS_ENABLED === "true";

  return (
    <div className="site-frame">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SiteHeader coachOnDuty={coachOnDuty} />

      <main id="main-content" className="stitch-page">
        <HeroSection media={content ? { desktopVideo: content.hero.desktopVideo, mobileVideo: content.hero.mobileVideo, poster: content.hero.poster } : undefined} fallbackImage={galleryPhotos[0]} />

        <section className="stitch-section stitch-benefits" id="benefits" aria-labelledby="benefits-title">
          <div className="site-shell">
            <div className="stitch-section-header-row"><SectionHeader id="benefits-title" eyebrow={benefits.eyebrow} title={benefits.title} description={benefits.description} /><span className="stitch-section-index">01 / 04</span></div>
            <div className="stitch-benefit-grid">
              {benefits.cards.map((card) => <article className="stitch-benefit-card" key={card.title}><div className="stitch-card-icon"><Icon name={card.icon} /></div><div className="stitch-card-copy"><h3>{card.title}</h3><p>{card.copy}</p></div><div className="stitch-card-tag">{card.tag}<Icon name="check_circle" /></div></article>)}
            </div>
          </div>
        </section>

        {experience.cards.length > 0 ? <section className="stitch-section stitch-experience" id="experience-services" aria-labelledby="experience-title">
          <div className="site-shell">
            <SectionHeader id="experience-title" eyebrow={experience.eyebrow} title={experience.title} description={experience.description} centered />
            <div className="stitch-service-grid">
              {experience.cards.map((card) => (
                <article className="stitch-service-card" key={card.title}>
                  <div className="stitch-service-media">
                    <MediaImage media={card.media} />
                    <div className="stitch-service-shade" aria-hidden="true" />
                    {card.label ? <span className="stitch-service-label"><Icon name="fiber_manual_record" />{card.label}</span> : null}
                    {card.corner ? <span className="stitch-service-corner">{card.corner}</span> : null}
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
        </section> : null}

        {coaches.length > 0 ? <section className="stitch-section stitch-coaching" id="coaching-media" aria-labelledby="coaching-title">
          <div className="site-shell">
            <div className="stitch-section-header-row">
              <SectionHeader id="coaching-title" eyebrow={coaching.eyebrow} title={coaching.title} />
              <span className="stitch-section-index">02 / 04</span>
            </div>
            <div className="stitch-coach-grid">
              {coaches.map((coach) => (
                <article className="stitch-coach-profile" key={coach.name}>
                  <div className="stitch-coach-photo">
                    <MediaImage media={coach.media} />
                    {coach.label ? <span className="stitch-coach-label">{coach.label}</span> : null}
                  </div>
                  <div className="stitch-coach-profile-body">
                    <div>
                      {coach.role ? <span className="stitch-coach-role">{coach.role}</span> : null}
                      <h3>{coach.name}</h3>
                    </div>
                    <p>“{coach.quote}”</p>
                    <span className="stitch-coach-note"><Icon name="verified" />{coach.note}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section> : null}

        {galleryPhotos.length > 0 ? <section className="stitch-section stitch-gallery" aria-labelledby="gallery-title">
          <div className="site-shell">
            <SectionHeader id="gallery-title" eyebrow={gallery.eyebrow} title={gallery.title} description={gallery.description} centered />
            <CommunityGallery photos={managedPhotos} />
          </div>
        </section> : null}

        {memberships.tiers.length > 0 ? <section className="stitch-section stitch-memberships" id="memberships" aria-labelledby="memberships-title">
          <div className="site-shell"><SectionHeader id="memberships-title" eyebrow={memberships.eyebrow} title={memberships.title} description={memberships.description} centered /><div className="stitch-membership-grid">{memberships.tiers.map((tier) => <article className={`stitch-membership-card${tier.featured ? " is-featured" : ""}`} key={tier.name}><span className="stitch-tier-badge">{tier.badge}</span><h3>{tier.name}</h3><p>{tier.description}</p><div className="stitch-tier-price"><strong>{tier.price}</strong>{tier.priceNote ? <span>{tier.priceNote}</span> : null}</div><ul>{tier.features.map((feature) => <li key={feature}><Icon name="check" />{feature}</li>)}{tier.exclusions.map((feature) => <li className="is-excluded" key={feature}><Icon name="remove" />{feature}</li>)}</ul><a className={`stitch-tier-button${tier.featured ? " is-primary" : ""}`} href="#register">Select Plan <ArrowForward /></a>{tier.featured ? <span className="stitch-community-favorite"><Icon name="star" />Community Favorite</span> : null}</article>)}</div><p className="stitch-membership-note"><Icon name="info" />{memberships.note}</p></div>
        </section> : null}

        <section className="stitch-section stitch-community" aria-labelledby="community-title">
          <div className="site-shell"><SectionHeader id="community-title" eyebrow={community.eyebrow} title={community.title} /><div className="stitch-community-grid"><article className="stitch-feed-card"><div className="stitch-feed-image"><MediaImage media={community.feed.media} /><div className="stitch-feed-shade" aria-hidden="true" /></div><div className="stitch-feed-body"><div className="stitch-feed-meta"><b>{community.feed.label}</b><span>{community.feed.timestamp}</span></div><div className="stitch-feed-tags">{community.feed.tags.map((tag) => <span key={tag}>{tag}</span>)}</div><blockquote>“{community.feed.quote}”</blockquote><p>{community.feed.copy}</p><div className="stitch-feed-stats"><span><Icon name="favorite" />{community.feed.celebrations}</span><span><Icon name="chat_bubble" />{community.feed.comments}</span><b>#NoEgoJustHabits</b></div></div></article><div className="stitch-testimonial-list">{community.testimonials.map((testimonial) => <article className="stitch-testimonial" key={testimonial.name}><div className="stitch-testimonial-person"><Image src={testimonial.media.src} alt={testimonial.media.alt} width={96} height={96} /><div><b>{testimonial.name}</b><small>{testimonial.detail}</small></div></div><p>“{testimonial.quote}”</p><span className="stitch-testimonial-star"><Icon name="star" /></span></article>)}</div></div></div>
        </section>

        {faq.items.length > 0 ? <section className="stitch-section stitch-faq" id="faq" aria-labelledby="faq-title"><div className="site-shell stitch-faq-grid"><SectionHeader id="faq-title" eyebrow={faq.eyebrow} title={faq.title} description={faq.description} /><div className="stitch-faq-list">{faq.items.map((item) => <details key={item.question}><summary>{item.question}<Icon name="expand_more" /></summary><p>{item.answer}</p></details>)}</div></div></section> : null}

        <section className="stitch-section stitch-location" id="location-contact" aria-labelledby="location-title">
          <div className="site-shell">
            <SectionHeader id="location-title" eyebrow={location.eyebrow} title={location.title} />
            <div className="stitch-location-grid">
              <div className="stitch-location-cards">
                <article>
                  <div><Icon name="schedule" /><h3>Operating Hours</h3></div>
                  <strong>{location.hours}</strong>
                </article>
                <article>
                  <div><Icon name="contact_phone" /><h3>Direct Contact</h3></div>
                  <div className="stitch-contact-links">
                    {location.phone ? <a href={`tel:${location.phone.replace(/\s+/g, "")}`} className="stitch-contact-link">
                      <Icon name="call" />
                      <span>{location.phone}</span>
                    </a> : null}
                    {location.email ? <a href={`mailto:${location.email}`} className="stitch-contact-link">
                      <Icon name="mail" />
                      <span>{location.email}</span>
                    </a> : null}
                    {location.facebook ? <a href={location.facebook} target="_blank" rel="noopener noreferrer" className="stitch-contact-link">
                      <Icon name="link" />
                      <span>{location.facebookHandle}</span>
                    </a> : null}
                    {location.instagram ? <a href={location.instagram} target="_blank" rel="noopener noreferrer" className="stitch-contact-link">
                      <Icon name="photo_camera" />
                      <span>{socialLabel(location.instagram, "Instagram")}</span>
                    </a> : null}
                  </div>
                  <p>{location.contactCopy}</p>
                </article>
                <article>
                  <div><Icon name="near_me" /><h3>Near Landmarks</h3></div>
                  <ul className="stitch-landmark-list">
                    {location.landmarks.map((landmark) => <li key={landmark}>{landmark}</li>)}
                  </ul>
                </article>
              </div>
              <div className="stitch-map">
                <iframe
                  title="Daily Habit Fitness Gym Google Maps Location"
                  src={location.mapEmbedUrl}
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
                      <span>{location.mapSubLabel}</span>
                    </div>
                  </div>
                  <a href={location.mapDirectionsUrl} target="_blank" rel="noopener noreferrer">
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
