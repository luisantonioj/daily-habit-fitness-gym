import { describe, expect, it } from "vitest";
import { contentPayloadSchemas } from "@/lib/ops/content-validation";

describe("owner-managed content validation", () => {
  it("accepts the seed hero fallback without requiring a video", () => {
    expect(contentPayloadSchemas.hero.safeParse({
      title: "Welcome to the gym", description: "A short introduction.", desktopVideo: null, mobileVideo: null, poster: null,
    }).success).toBe(true);
  });

  it("keeps published offering prices in whole minor currency units", () => {
    const offering = {
      id: "plan-1", name: "Starter", description: "", badge: "", priceMinor: 125000, priceLabel: "", currency: "PHP",
      priceNote: "per month", features: ["Gym access"], exclusions: [], featured: false, visible: true,
    };
    const base = { title: "Membership", description: "Plans", note: "Ask us", items: [offering] };
    expect(contentPayloadSchemas.offerings.safeParse(base).success).toBe(true);
    expect(contentPayloadSchemas.offerings.safeParse({ ...base, items: [{ ...offering, priceMinor: 12.5 }] }).success).toBe(false);
  });

  it("rejects video media from the community photo collection", () => {
    expect(contentPayloadSchemas.community.safeParse({ items: [{
      id: "photo-1", media: { src: "https://res.cloudinary.com/gym/video/upload/a.mp4", alt: "", resourceType: "video" }, caption: "", visible: true,
    }] }).success).toBe(false);
  });
});
