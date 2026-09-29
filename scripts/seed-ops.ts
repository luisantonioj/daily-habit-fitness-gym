import { readdir } from "node:fs/promises";
import path from "node:path";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

async function main() {
  const { stitchContent } = await import("@/content/site");
  const { readDocument, writeDocument } = await import("@/lib/ops/content");

  async function seed(collection: "hero" | "coaches" | "community" | "offerings" | "settings", payload: Record<string, unknown>) {
    if (await readDocument(collection)) return;
    await writeDocument(collection, payload);
    console.info(`Seeded ${collection} content.`);
  }

  const photos = (await readdir(path.join(process.cwd(), "public/community")))
    .filter((file) => /\.(jpe?g|png|webp)$/i.test(file))
    .sort()
    .map((file, index) => ({ id: `community-${index + 1}`, media: { src: `/community/${file}`, alt: "Daily Habit community members training together" }, caption: "", visible: true }));
  const coaches = stitchContent.coaching.coaches.map((coach, index) => ({
    id: `coach-${index + 1}`, name: coach.name, role: coach.role, biography: "", specialties: coach.note,
    quote: coach.quote, note: coach.note, media: coach.media, visible: true,
  }));
  const offerings = stitchContent.memberships.tiers.map((tier, index) => ({
    id: `offering-${index + 1}`, name: tier.name, description: tier.description, badge: tier.badge,
    priceMinor: null, priceLabel: tier.price, currency: "PHP", priceNote: tier.priceNote,
    features: [...tier.features], exclusions: [...tier.exclusions], featured: tier.featured, visible: true,
  }));
  const location = stitchContent.location;
  await seed("hero", { title: "Build the Habit That Changes Everything.", description: "An approachable, zero-intimidation fitness community tailored for beginners and everyday progress. No judgment—just consistent daily habits.", desktopVideo: null, mobileVideo: null, poster: null });
  await seed("coaches", { items: coaches });
  await seed("community", { items: photos });
  await seed("offerings", { title: stitchContent.memberships.title, description: stitchContent.memberships.description, note: stitchContent.memberships.note, items: offerings });
  await seed("settings", {
    address: location.address, addressCopy: location.addressCopy, hours: location.hours, phone: location.phone,
    email: location.email, facebook: location.facebook, instagram: "", mapDirectionsUrl: location.mapDirectionsUrl,
    experienceTitle: stitchContent.experience.title, experienceDescription: stitchContent.experience.description,
    experiencePhotos: stitchContent.experience.cards.map((card, index) => ({ id: `experience-${index + 1}`, title: card.title, description: card.copy, media: card.media, visible: true })),
    faq: stitchContent.faq.items.map((item, index) => ({ id: `faq-${index + 1}`, question: item.question, answer: item.answer })),
  });
}

main().catch((error: unknown) => {
  console.error("Operations content seed failed", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
