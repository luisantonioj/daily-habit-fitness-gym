import React from "react";
import Image from "next/image";
import Link from "next/link";
import { CommunityGallery } from "@/components/landing/community-gallery";
import { HeroSection } from "@/components/landing/hero-section";
import { ScrollEffects } from "@/components/landing/scroll-effects";
import { SiteHeader } from "@/components/landing/site-header";
import { LeadForm } from "@/components/lead-form/lead-form";
import { legalLinks } from "@/content/legal";
import { coachesMedia, gymExperienceMedia, stitchContent } from "@/content/site";
import { communityPhotos as bundledCommunityPhotos } from "@/content/community-photos";
import { getPublicContentOverrides } from "@/lib/ops/public-content";

function Icon({ name, className = "" }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`} aria-hidden="true">{name}</span>;
}

/** Stagger index for reveal-on-scroll transitions. */
function stagger(index: number) {
  return { "--i": index } as React.CSSProperties;
}

function SectionHeading({ id, index, label, title, centered = false }: { id: string; index: string; label: string; title: string; centered?: boolean }) {
  return (
    <div className={`dh-heading${centered ? " is-centered" : ""}`} data-reveal>
      <span className="stitch-eyebrow"><b>{index}</b>{label}</span>
      <h2 id={id}>{title}</h2>
    </div>
  );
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
      <ScrollEffects />

      <main id="main-content" className="stitch-page">
        <HeroSection media={content ? { desktopVideo: content.hero.desktopVideo, mobileVideo: content.hero.mobileVideo, poster: content.hero.poster } : undefined} fallbackImage={galleryPhotos[0]} />

        {/* 01 — Why Daily Habit */}
        <section className="stitch-section dh-snap stitch-benefits" id="benefits" aria-labelledby="benefits-title">
          <div className="site-shell dh-benefits">
            <SectionHeading id="benefits-title" index="01" label="Why Daily Habit" title={benefits.title} />
            <figure className="dh-benefits-photo" data-reveal>
              <Image src={gymExperienceMedia.exp4.src} alt={gymExperienceMedia.exp4.alt} fill sizes="(max-width: 1023px) 100vw, 40vw" />
            </figure>
            <ul className="dh-benefit-list">
              {benefits.cards.map((card, index) => (
                <li className="stitch-benefit-card" key={card.title} data-reveal style={stagger(index + 1)}>
                  <span className="dh-benefit-icon"><Icon name={card.icon} /></span>
                  <h3>{card.title}</h3>
                  <p className="dh-benefit-tag">{card.tag}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 02 — Training floor */}
        {experience.cards.length > 0 ? <section className="stitch-section dh-snap stitch-experience" id="experience-services" aria-labelledby="experience-title">
          <div className="site-shell dh-stack">
            <SectionHeading id="experience-title" index="02" label="On the floor" title={experience.title} />
            <div className="dh-panels" data-reveal>
              {experience.cards.map((card, index) => (
                <article className="dh-panel" key={card.title} tabIndex={0}>
                  <Image src={card.media.src} alt={card.media.alt} fill sizes="(max-width: 1023px) 85vw, 45vw" />
                  <div className="dh-panel-body">
                    <span className="dh-panel-index" aria-hidden="true">0{index + 1}</span>
                    <h3>{card.title}</h3>
                    <ul>
                      {card.chips.map((chip) => <li key={chip}>{chip}</li>)}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section> : null}

        {/* 03 — Coaches */}
        {coaches.length > 0 ? <section className="stitch-section dh-snap stitch-coaching" id="coaching-media" aria-labelledby="coaching-title">
          <div className="site-shell dh-stack">
            <SectionHeading id="coaching-title" index="03" label="Coaches" title={coaching.title} />
            <div className="dh-coaches">
              {coaches.map((coach, index) => (
                <article className="dh-coach" key={coach.name} tabIndex={0} data-reveal style={stagger(index)}>
                  <Image src={coach.media.src} alt={coach.media.alt} fill sizes="(max-width: 1023px) 70vw, 20vw" />
                  <div className="dh-coach-body">
                    <h3>{coach.name}</h3>
                    <p>“{coach.quote}”</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section> : null}

        {/* 04 — Gallery */}
        {galleryPhotos.length > 0 ? <section className="stitch-section dh-snap stitch-gallery" id="gallery" aria-labelledby="gallery-title">
          <div className="site-shell dh-stack">
            <SectionHeading id="gallery-title" index="04" label="Gallery" title={gallery.title} />
            <div className="dh-gallery" data-reveal>
              <CommunityGallery photos={managedPhotos} />
            </div>
          </div>
        </section> : null}

        {/* 05 — Memberships */}
        {memberships.tiers.length > 0 ? <section className="stitch-section dh-snap stitch-memberships" id="memberships" aria-labelledby="memberships-title">
          <div className="site-shell dh-stack">
            <SectionHeading id="memberships-title" index="05" label="Membership" title={memberships.title} centered />
            <div className="stitch-membership-grid">
              {memberships.tiers.map((tier, index) => (
                <article className={`stitch-membership-card${tier.featured ? " is-featured" : ""}`} key={tier.name} data-reveal style={stagger(index)}>
                  {tier.featured ? <span className="dh-tier-flag"><Icon name="star" />Community Favorite</span> : null}
                  <span className="stitch-tier-badge">{tier.badge}</span>
                  <h3>{tier.name}</h3>
                  <strong className="dh-tier-price">{tier.price}{tier.priceNote ? <small>{tier.priceNote}</small> : null}</strong>
                  <ul>
                    {tier.features.map((feature) => <li key={feature}><Icon name="check" />{feature}</li>)}
                    {tier.exclusions.map((feature) => <li className="is-excluded" key={feature}><Icon name="remove" />{feature}</li>)}
                  </ul>
                  <a className={`stitch-tier-button${tier.featured ? " is-primary" : ""}`} href="#register">Select Plan <Icon name="arrow_forward" /></a>
                </article>
              ))}
            </div>
            <p className="dh-note" data-reveal><Icon name="info" />{memberships.note}</p>
          </div>
        </section> : null}

        {/* 06 — Community */}
        <section className="stitch-section dh-snap stitch-community" id="community" aria-labelledby="community-title">
          <div className="site-shell dh-community">
            <SectionHeading id="community-title" index="06" label="Members" title={community.title} />
            <figure className="dh-community-photo" data-reveal>
              <Image src={community.feed.media.src} alt={community.feed.media.alt} fill sizes="(max-width: 1023px) 100vw, 55vw" />
              <figcaption>
                <blockquote>“{community.feed.quote}”</blockquote>
                <span>{community.feed.label}</span>
              </figcaption>
            </figure>
            <div className="dh-quotes" role="region" aria-label="Member testimonials" tabIndex={0}>
              {community.testimonials.map((testimonial, index) => (
                <figure className="dh-quote" key={testimonial.name} data-reveal style={stagger(index + 1)}>
                  <blockquote>“{testimonial.quote}”</blockquote>
                  <figcaption>
                    <Image src={testimonial.media.src} alt={testimonial.media.alt} width={96} height={96} />
                    <span><b>{testimonial.name}</b><small>{testimonial.detail}</small></span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* 07 — FAQ */}
        {faq.items.length > 0 ? <section className="stitch-section dh-snap stitch-faq" id="faq" aria-labelledby="faq-title">
          <div className="site-shell stitch-faq-grid">
            <SectionHeading id="faq-title" index="07" label={faq.eyebrow} title={faq.title} />
            <div className="stitch-faq-list" data-reveal>
              {faq.items.map((item) => (
                <details key={item.question}>
                  <summary>{item.question}<Icon name="add" /></summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section> : null}

        {/* 08 — Location */}
        <section className="stitch-section dh-snap stitch-location" id="location-contact" aria-labelledby="location-title">
          <div className="site-shell dh-location">
            <div className="dh-location-info">
              <SectionHeading id="location-title" index="08" label={location.eyebrow} title={location.title} />
              <div className="dh-hours" data-reveal style={stagger(1)}>
                <Icon name="schedule" />
                <div><h3>Operating Hours</h3><strong>{location.hours}</strong></div>
              </div>
              <div className="dh-contact" data-reveal style={stagger(2)}>
                <h3 className="sr-only">Direct Contact</h3>
                {location.phone ? <a href={`tel:${location.phone.replace(/\s+/g, "")}`}><Icon name="call" /><span>{location.phone}</span></a> : null}
                {location.email ? <a href={`mailto:${location.email}`}><Icon name="mail" /><span>{location.email}</span></a> : null}
                {location.facebook ? <a href={location.facebook} target="_blank" rel="noopener noreferrer"><Icon name="thumb_up" /><span>{location.facebookHandle}</span></a> : null}
                {location.instagram ? <a href={location.instagram} target="_blank" rel="noopener noreferrer"><Icon name="photo_camera" /><span>{socialLabel(location.instagram, "Instagram")}</span></a> : null}
              </div>
              <div className="dh-landmarks" data-reveal style={stagger(3)}>
                <h3><Icon name="near_me" />Near</h3>
                <ul>{location.landmarks.map((landmark) => <li key={landmark}>{landmark}</li>)}</ul>
              </div>
            </div>
            <div className="dh-map" data-reveal style={stagger(1)}>
              <iframe
                title="Daily Habit Fitness Gym Google Maps Location"
                src={location.mapEmbedUrl}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <div className="dh-map-callout">
                <div><b>{location.mapLabel}</b><span>{location.mapSubLabel}</span></div>
                <a href={location.mapDirectionsUrl} target="_blank" rel="noopener noreferrer">{location.cta}<Icon name="north_east" /></a>
              </div>
            </div>
          </div>
        </section>

        {/* 09 — Register */}
        <section className="stitch-section dh-snap stitch-registration" id="register" aria-labelledby="register-title">
          <div className="site-shell dh-register">
            <div className="dh-register-intro">
              <SectionHeading id="register-title" index="09" label={form.eyebrow} title={form.title} />
              <figure className="dh-register-photo" data-reveal style={stagger(1)}>
                <Image src={coachesMedia.coachesTeam.src} alt={coachesMedia.coachesTeam.alt} fill sizes="(max-width: 1023px) 100vw, 40vw" />
              </figure>
            </div>
            <div className="dh-register-form" data-reveal style={stagger(1)}>
              <LeadForm enabled={leadsEnabled} />
            </div>
          </div>
        </section>
      </main>

      <footer className="stitch-footer dh-snap-end">
        <div className="site-shell">
          <div className="stitch-footer-grid">
            <div className="stitch-footer-brand">
              <Image className="stitch-footer-logo" src="/brand/daily-habit-logo.png" alt="Daily Habit Fitness Gym" width={1200} height={630} />
            </div>
            <div className="stitch-footer-links"><span>Explore</span>{footer.explore.map(([label, href]) => <a href={href} key={label}>{label}</a>)}</div>
            <div className="stitch-footer-links"><span>Member Support</span>{footer.support.map(([label, href]) => <a href={href} key={label}>{label}</a>)}</div>
            <div className="stitch-footer-links"><span>Facility</span><p>{footer.facility}</p><p className="stitch-footer-location"><Icon name="location_on" />{footer.location}</p></div>
          </div>
          <div className="stitch-footer-bottom">
            <span>{footer.copyright}</span>
            <nav aria-label="Legal">{legalLinks.map(([label, href]) => <Link href={href} key={href}>{label}</Link>)}</nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
