import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { mediaAssets } from "@/lib/db/schema";
import { createHash } from "node:crypto";
import type { ContentDocument } from "@/lib/ops/content";
import { readDocuments } from "@/lib/ops/content";

type CloudAsset = { publicId: string; resourceType: "image" | "video" };

function assetsIn(value: unknown, found: Map<string, CloudAsset>) {
  if (Array.isArray(value)) {
    for (const item of value) assetsIn(item, found);
    return;
  }
  if (typeof value !== "object" || value === null) return;
  const object = value as Record<string, unknown>;
  if (typeof object.publicId === "string" && (object.resourceType === "image" || object.resourceType === "video")) {
    found.set(`${object.resourceType}:${object.publicId}`, { publicId: object.publicId, resourceType: object.resourceType });
  }
  for (const child of Object.values(object)) assetsIn(child, found);
}

function references(documents: ContentDocument[]) {
  const found = new Map<string, CloudAsset>();
  for (const document of documents) assetsIn(document.payload, found);
  return found;
}

async function destroyAsset(asset: CloudAsset) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) throw new Error("Cloudinary cleanup is not configured.");
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash("sha1").update(`public_id=${asset.publicId}&timestamp=${timestamp}${apiSecret}`).digest("hex");
  const form = new FormData();
  form.set("public_id", asset.publicId);
  form.set("timestamp", String(timestamp));
  form.set("api_key", apiKey);
  form.set("signature", signature);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${asset.resourceType}/destroy`, { method: "POST", body: form });
  if (!response.ok) throw new Error(`Cloudinary cleanup returned ${response.status}`);
  await db.delete(mediaAssets).where(eq(mediaAssets.publicId, asset.publicId));
}

/** Best-effort cleanup after a successful content save; shared assets remain untouched. */
export async function cleanUnreferencedMedia(previous: ContentDocument | null, next: ContentDocument[]) {
  if (!previous) return;
  const previousAssets = references([previous]);
  const usedAssets = references(next);
  for (const [key, asset] of previousAssets) {
    if (usedAssets.has(key)) continue;
    try {
      await destroyAsset(asset);
    } catch (error) {
      await db.update(mediaAssets).set({ status: "cleanup_pending", updatedAt: new Date() }).where(eq(mediaAssets.publicId, asset.publicId));
      console.error("Cloudinary orphan cleanup failed", error instanceof Error ? error.message : "Unknown error");
    }
  }
}

export async function cleanMediaRemovedBySave(previous: ContentDocument | null) {
  const documents = await readDocuments();
  if (previous) await cleanUnreferencedMedia(previous, documents);
  const usedAssets = references(documents);
  const pending = await db.select().from(mediaAssets).where(eq(mediaAssets.status, "cleanup_pending"));
  for (const asset of pending) {
    const key = `${asset.resourceType}:${asset.publicId}`;
    if (usedAssets.has(key)) continue;
    try {
      await destroyAsset({ publicId: asset.publicId, resourceType: asset.resourceType as "image" | "video" });
    } catch (error) {
      console.error("Cloudinary cleanup retry failed", error instanceof Error ? error.message : "Unknown error");
    }
  }
}
