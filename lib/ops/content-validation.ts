import { z } from "zod";

const webLinkSchema = z.string().trim().refine((value) => {
  if (!value) return true;
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}, "Use a valid HTTP or HTTPS link.");
const mediaSchema = z.object({ src: z.string().trim().min(1).max(2048), alt: z.string().trim().max(300).default(""), publicId: z.string().max(300).optional(), resourceType: z.enum(["image", "video"]).optional(), width: z.number().int().positive().optional(), height: z.number().int().positive().optional(), duration: z.number().nonnegative().optional() });
const imageMediaSchema = mediaSchema.refine((media) => media.resourceType !== "video", "Choose an image for this field.");
const videoMediaSchema = mediaSchema.refine((media) => media.resourceType !== "image", "Choose a video for this field.");
const coachSchema = z.object({
  id: z.string().min(1), name: z.string().trim().min(1).max(100), role: z.string().trim().max(100).default(""),
  biography: z.string().trim().max(1200).default(""), specialties: z.string().trim().max(300).default(""),
  quote: z.string().trim().max(300).default(""), note: z.string().trim().max(200).default(""), media: imageMediaSchema, visible: z.boolean().default(true),
});
const communityPhotoSchema = z.object({ id: z.string().min(1), media: imageMediaSchema, caption: z.string().trim().max(500).default(""), visible: z.boolean().default(true) });
const offeringSchema = z.object({
  id: z.string().min(1), name: z.string().trim().min(1).max(100), description: z.string().trim().max(700).default(""),
  badge: z.string().trim().max(100).default(""), priceMinor: z.number().int().nonnegative().nullable().default(null), priceLabel: z.string().trim().max(50).default(""), currency: z.string().trim().length(3).default("PHP"),
  priceNote: z.string().trim().max(100).default(""), features: z.array(z.string().trim().min(1).max(150)).max(20), exclusions: z.array(z.string().trim().min(1).max(150)).max(20),
  featured: z.boolean().default(false), visible: z.boolean().default(true),
});
const faqSchema = z.object({ id: z.string().min(1), question: z.string().trim().min(1).max(200), answer: z.string().trim().min(1).max(1500) });

export const CONTENT_SCHEMA_VERSION = 2;

export const contentPayloadSchemas = {
  hero: z.object({ title: z.string().trim().min(1).max(140), description: z.string().trim().max(500), desktopVideo: videoMediaSchema.nullable(), mobileVideo: videoMediaSchema.nullable(), poster: imageMediaSchema.nullable() }),
  coaches: z.object({ items: z.array(coachSchema).max(30) }),
  community: z.object({ items: z.array(communityPhotoSchema).max(100) }),
  offerings: z.object({ title: z.string().trim().min(1).max(140), description: z.string().trim().max(500), note: z.string().trim().max(500), items: z.array(offeringSchema).max(20) }),
  settings: z.object({ address: z.string().trim().max(300), addressCopy: z.string().trim().max(500).default(""), hours: z.string().trim().max(300), phone: z.string().trim().max(60), email: z.string().trim().email().or(z.literal("")), facebook: webLinkSchema, instagram: webLinkSchema, mapDirectionsUrl: webLinkSchema, experienceTitle: z.string().trim().min(1).max(150), experienceDescription: z.string().trim().max(700), experiencePhotos: z.array(z.object({ id: z.string().min(1), title: z.string().trim().min(1).max(120), description: z.string().trim().max(500), media: imageMediaSchema, visible: z.boolean().default(true) })).max(12), faq: z.array(faqSchema).max(30), landmarks: z.array(z.string().trim().min(1).max(160)).max(20).default([]) }),
} as const;

export const CONTENT_COLLECTIONS = ["hero", "coaches", "community", "offerings", "settings"] as const;
export type ContentCollection = (typeof CONTENT_COLLECTIONS)[number];
export type ContentPayload<K extends ContentCollection> = z.infer<(typeof contentPayloadSchemas)[K]>;
export type AnyContentPayload = { [K in ContentCollection]: ContentPayload<K> }[ContentCollection];
