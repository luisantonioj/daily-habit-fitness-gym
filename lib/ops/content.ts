import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { contentEntries } from "@/lib/db/schema";
import { CONTENT_SCHEMA_VERSION, type ContentCollection, type ContentPayload } from "@/lib/ops/content-validation";

export type { ContentCollection } from "@/lib/ops/content-validation";

export const CONTENT_COLLECTIONS = ["hero", "coaches", "community", "offerings", "settings"] as const satisfies readonly ContentCollection[];
export function isContentCollection(value: string): value is ContentCollection {
  return (CONTENT_COLLECTIONS as readonly string[]).includes(value);
}

export type ContentDocument = {
  collection: ContentCollection;
  payload: unknown;
  payloadVersion: number;
  revision: number;
  updatedAt: string;
};

function toDocument(row: typeof contentEntries.$inferSelect): ContentDocument | null {
  if (!isContentCollection(row.collection)) return null;
  return { collection: row.collection, payload: row.payload, payloadVersion: row.payloadVersion, revision: row.revision, updatedAt: row.updatedAt.toISOString() };
}

export async function readDocument(collection: ContentCollection): Promise<ContentDocument | null> {
  const [row] = await db.select().from(contentEntries).where(eq(contentEntries.collection, collection)).limit(1);
  return row ? toDocument(row) : null;
}

export async function readDocuments(): Promise<ContentDocument[]> {
  const rows = await db.select().from(contentEntries).orderBy(contentEntries.collection);
  return rows.flatMap((row) => {
    const document = toDocument(row);
    return document ? [document] : [];
  });
}

export async function insertMissingDocument<K extends ContentCollection>(collection: K, payload: ContentPayload<K>) {
  const [inserted] = await db.insert(contentEntries).values({ collection, payload, payloadVersion: CONTENT_SCHEMA_VERSION, sortOrder: 0 })
    .onConflictDoNothing({ target: [contentEntries.collection, contentEntries.sortOrder] }).returning({ id: contentEntries.id });
  return Boolean(inserted);
}

export async function upgradeDocument<K extends ContentCollection>(collection: K, payload: ContentPayload<K>, expectedVersion: number) {
  const [updated] = await db.update(contentEntries).set({ payload, payloadVersion: CONTENT_SCHEMA_VERSION, revision: sql`${contentEntries.revision} + 1`, updatedAt: new Date() })
    .where(and(eq(contentEntries.collection, collection), eq(contentEntries.payloadVersion, expectedVersion))).returning({ id: contentEntries.id });
  return Boolean(updated);
}

export async function writeDocument<K extends ContentCollection>(collection: K, payload: ContentPayload<K>, expectedRevision?: number) {
  const existing = await readDocument(collection);
  if (existing && expectedRevision !== undefined && existing.revision !== expectedRevision) {
    return { ok: false as const, conflict: true as const };
  }
  if (existing) {
    const [updated] = await db.update(contentEntries).set({ payload, payloadVersion: CONTENT_SCHEMA_VERSION, revision: existing.revision + 1, updatedAt: new Date() })
      .where(and(eq(contentEntries.collection, collection), eq(contentEntries.revision, existing.revision))).returning({ revision: contentEntries.revision });
    if (!updated) return { ok: false as const, conflict: true as const };
    return { ok: true as const, revision: updated.revision };
  }
  if (expectedRevision !== undefined && expectedRevision !== 0) return { ok: false as const, conflict: true as const };
  const [created] = await db.insert(contentEntries).values({ collection, payload, payloadVersion: CONTENT_SCHEMA_VERSION, sortOrder: 0 }).onConflictDoNothing({ target: [contentEntries.collection, contentEntries.sortOrder] }).returning({ revision: contentEntries.revision });
  if (!created) return { ok: false as const, conflict: true as const };
  return { ok: true as const, revision: created.revision };
}
