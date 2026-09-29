import "server-only";
import { CONTENT_COLLECTIONS, readDocuments, type ContentCollection, type ContentDocument } from "@/lib/ops/content";
import { contentPayloadSchemas, type ContentPayload } from "@/lib/ops/content-validation";

export type PublicContentOverrides = {
  [K in ContentCollection]: ContentPayload<K>;
};

export class PublicContentError extends Error {
  constructor(message: string, readonly kind: "missing" | "invalid" | "provider") {
    super(message);
    this.name = "PublicContentError";
  }
}

function invalid(collection: ContentCollection): never {
  throw new PublicContentError(`Published ${collection} content is invalid. Fix it in /ops before serving the site.`, "invalid");
}
function parseHero(document: ContentDocument) { const parsed = contentPayloadSchemas.hero.safeParse(document.payload); return parsed.success ? parsed.data : invalid("hero"); }
function parseCoaches(document: ContentDocument) { const parsed = contentPayloadSchemas.coaches.safeParse(document.payload); return parsed.success ? parsed.data : invalid("coaches"); }
function parseCommunity(document: ContentDocument) { const parsed = contentPayloadSchemas.community.safeParse(document.payload); return parsed.success ? parsed.data : invalid("community"); }
function parseOfferings(document: ContentDocument) { const parsed = contentPayloadSchemas.offerings.safeParse(document.payload); return parsed.success ? parsed.data : invalid("offerings"); }
function parseSettings(document: ContentDocument) { const parsed = contentPayloadSchemas.settings.safeParse(document.payload); return parsed.success ? parsed.data : invalid("settings"); }

export async function getPublicContentOverrides(): Promise<PublicContentOverrides | null> {
  if (process.env.ADMIN_CONTENT_ENABLED !== "true") return null;
  let documents: ContentDocument[];
  try {
    documents = await readDocuments();
  } catch {
    throw new PublicContentError("The published website content database is unavailable.", "provider");
  }
  const present = new Set(documents.map(({ collection }) => collection));
  const missing = CONTENT_COLLECTIONS.filter((collection) => !present.has(collection));
  if (missing.length) throw new PublicContentError(`Published website content is missing: ${missing.join(", ")}. Complete setup in /ops.`, "missing");

  function required(collection: ContentCollection) {
    const document = documents.find((item) => item.collection === collection);
    if (!document) throw new PublicContentError(`Published website content is missing: ${collection}.`, "missing");
    return document;
  }
  return {
    hero: parseHero(required("hero")),
    coaches: parseCoaches(required("coaches")),
    community: parseCommunity(required("community")),
    offerings: parseOfferings(required("offerings")),
    settings: parseSettings(required("settings")),
  };
}
