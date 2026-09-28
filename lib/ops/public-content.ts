import "server-only";
import { CONTENT_COLLECTIONS, readDocuments } from "@/lib/ops/content";
import { contentPayloadSchemas } from "@/lib/ops/content-validation";

export type PublicContentOverrides = Partial<Record<"hero" | "coaches" | "community" | "offerings" | "settings", Record<string, unknown>>>;

export async function getPublicContentOverrides(): Promise<PublicContentOverrides> {
  if (process.env.ADMIN_CONTENT_ENABLED !== "true") return {};
  const documents = await readDocuments();
  const present = new Set(documents.map((document) => document.collection));
  const missing = CONTENT_COLLECTIONS.filter((collection) => !present.has(collection));
  if (missing.length) throw new Error(`Published website content is not seeded for: ${missing.join(", ")}.`);
  const overrides: PublicContentOverrides = {};
  for (const document of documents) {
    const parsed = contentPayloadSchemas[document.collection].safeParse(document.payload);
    if (!parsed.success) throw new Error(`Published ${document.collection} content is invalid. Fix it in /ops before serving the site.`);
    overrides[document.collection] = parsed.data as Record<string, unknown>;
  }
  return overrides;
}
