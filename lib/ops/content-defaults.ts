import { communityPhotos } from "@/content/community-photos";
import { stitchContent } from "@/content/site";
import { contentPayloadSchemas, type ContentCollection, type ContentPayload } from "@/lib/ops/content-validation";

const firstPhoto = communityPhotos[0];

const defaults = {
  hero: {
    // Retained for older clients and content exports; the refreshed hero does not render this copy.
    title: stitchContent.hero.title,
    description: stitchContent.hero.description,
    desktopVideo: { src: "/videos/daily-habit-video-web.mp4", alt: "", resourceType: "video" as const },
    mobileVideo: { src: "/videos/daily-habit-video-mobile.mp4", alt: "", resourceType: "video" as const },
    poster: { src: firstPhoto.src, alt: firstPhoto.alt, width: firstPhoto.width, height: firstPhoto.height, resourceType: "image" as const },
  },
  coaches: {
    items: stitchContent.coaching.coaches.map((coach, index) => ({
      id: `coach-${index + 1}`, name: coach.name, role: coach.role, biography: "", specialties: coach.note,
      quote: coach.quote, note: coach.note, media: coach.media, visible: true,
    })),
  },
  community: {
    items: communityPhotos.map((photo, index) => ({
      id: `community-${index + 1}`,
      media: { src: photo.src, alt: photo.alt, width: photo.width, height: photo.height, resourceType: "image" as const },
      caption: "", visible: true,
    })),
  },
  offerings: {
    title: stitchContent.memberships.title, description: stitchContent.memberships.description, note: stitchContent.memberships.note,
    items: stitchContent.memberships.tiers.map((tier, index) => ({
      id: `offering-${index + 1}`, name: tier.name, description: tier.description, badge: tier.badge,
      priceMinor: null, priceLabel: tier.price, currency: "PHP", priceNote: tier.priceNote,
      features: [...tier.features], exclusions: [...tier.exclusions], featured: tier.featured, visible: true,
    })),
  },
  settings: {
    address: stitchContent.location.mapSubLabel, addressCopy: stitchContent.location.contactCopy,
    hours: stitchContent.location.hours, phone: stitchContent.location.phone, email: stitchContent.location.email,
    facebook: stitchContent.location.facebook, instagram: stitchContent.location.instagram,
    mapDirectionsUrl: stitchContent.location.mapDirectionsUrl,
    experienceTitle: stitchContent.experience.title, experienceDescription: stitchContent.experience.description,
    experiencePhotos: stitchContent.experience.cards.map((card, index) => ({
      id: `experience-${index + 1}`, title: card.title, description: card.copy, media: card.media, visible: true,
    })),
    faq: stitchContent.faq.items.map((item, index) => ({ id: `faq-${index + 1}`, question: item.question, answer: item.answer })),
    landmarks: [...stitchContent.location.landmarks],
  },
} satisfies { [K in ContentCollection]: ContentPayload<K> };

export function getContentDefaults(): { [K in ContentCollection]: ContentPayload<K> } {
  return Object.fromEntries(Object.entries(defaults).map(([collection, payload]) => {
    const parsed = contentPayloadSchemas[collection as ContentCollection].parse(payload);
    return [collection, parsed];
  })) as { [K in ContentCollection]: ContentPayload<K> };
}

export function upgradeContentPayload<K extends ContentCollection>(collection: K, payload: unknown): ContentPayload<K> {
  const schema = contentPayloadSchemas[collection];
  // Schema defaults perform additive upgrades (for example, missing landmarks become an empty list).
  const candidate = collection === "settings" && typeof payload === "object" && payload !== null && !Object.hasOwn(payload, "landmarks")
    ? { ...payload, landmarks: [...stitchContent.location.landmarks] }
    : payload;
  return schema.parse(candidate) as ContentPayload<K>;
}
