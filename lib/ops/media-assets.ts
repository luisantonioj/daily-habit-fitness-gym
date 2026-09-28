import "server-only";
import { inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { mediaAssets } from "@/lib/db/schema";

type MediaReference = { publicId: string; resourceType: "image" | "video"; src: string };

function collectReferences(value: unknown, found: MediaReference[]) {
  if (Array.isArray(value)) {
    for (const item of value) collectReferences(item, found);
    return;
  }
  if (typeof value !== "object" || value === null) return;
  const object = value as Record<string, unknown>;
  if (typeof object.publicId === "string" && (object.resourceType === "image" || object.resourceType === "video") && typeof object.src === "string") {
    found.push({ publicId: object.publicId, resourceType: object.resourceType, src: object.src });
  }
  for (const child of Object.values(object)) collectReferences(child, found);
}

export async function contentUsesOnlyReadyMedia(payload: unknown) {
  const references: MediaReference[] = [];
  collectReferences(payload, references);
  const uniqueIds = [...new Set(references.map((reference) => reference.publicId))];
  if (uniqueIds.length === 0) return true;
  const rows = await db.select().from(mediaAssets).where(inArray(mediaAssets.publicId, uniqueIds));
  const byPublicId = new Map(rows.map((row) => [row.publicId, row]));
  return references.every((reference) => {
    const asset = byPublicId.get(reference.publicId);
    if (!asset || asset.status !== "ready" || asset.resourceType !== reference.resourceType || !asset.secureUrl) return false;
    const expectedSource = reference.resourceType === "video" ? asset.secureUrl : asset.secureUrl.replace("/upload/", "/upload/f_auto,q_auto/");
    return reference.src === expectedSource;
  });
}
