import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { contentEntries } from "@/lib/db/schema";

export const CONTENT_COLLECTIONS = ["hero", "coaches", "community", "offerings", "settings"] as const;
export type ContentCollection = (typeof CONTENT_COLLECTIONS)[number];
export type ContentDocument = { collection: ContentCollection; payload: Record<string, unknown>; revision: number; updatedAt: string };

export async function readDocument(collection: ContentCollection): Promise<ContentDocument | null> {
  const [row] = await db.select().from(contentEntries).where(eq(contentEntries.collection, collection)).limit(1);
  return row ? { collection, payload: row.payload, revision: row.revision, updatedAt: row.updatedAt.toISOString() } : null;
}

export async function readDocuments(): Promise<ContentDocument[]> {
  const rows = await db.select().from(contentEntries).orderBy(contentEntries.collection);
  return rows.map((row) => ({ collection: row.collection as ContentCollection, payload: row.payload, revision: row.revision, updatedAt: row.updatedAt.toISOString() }));
}

export async function writeDocument(collection: ContentCollection, payload: Record<string, unknown>, expectedRevision?: number) {
  const existing = await readDocument(collection);
  if (existing && expectedRevision !== undefined && existing.revision !== expectedRevision) {
    return { ok: false as const, conflict: true as const };
  }
  if (existing) {
    const [row] = await db.select({ id: contentEntries.id }).from(contentEntries).where(eq(contentEntries.collection, collection)).limit(1);
    if (!row) return { ok: false as const, conflict: true as const };
    const [updated] = await db.update(contentEntries).set({ payload, revision: existing.revision + 1, updatedAt: new Date() })
      .where(and(eq(contentEntries.id, row.id), eq(contentEntries.revision, existing.revision))).returning();
    if (!updated) return { ok: false as const, conflict: true as const };
    return { ok: true as const, revision: updated.revision };
  }
  const [created] = await db.insert(contentEntries).values({ collection, payload, sortOrder: 0 }).returning();
  return { ok: true as const, revision: created.revision };
}
