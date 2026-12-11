import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth/owner";
import { CONTENT_COLLECTIONS, readDocument, writeDocument, type ContentCollection } from "@/lib/ops/content";
import { contentPayloadSchemas } from "@/lib/ops/content-validation";
import { contentUsesOnlyReadyMedia } from "@/lib/ops/media-assets";
import { cleanMediaRemovedBySave } from "@/lib/ops/media-cleanup";

type Context = { params: Promise<{ collection: string }> };

function collectionFrom(value: string): ContentCollection | null {
  return CONTENT_COLLECTIONS.includes(value as ContentCollection) ? value as ContentCollection : null;
}

function originAllowed(request: NextRequest) {
  const expected = process.env.NEXT_PUBLIC_SITE_URL;
  const origin = request.headers.get("origin");
  return !origin || !expected || new URL(origin).origin === new URL(expected).origin;
}

export async function GET(_request: NextRequest, context: Context) {
  if (!(await requireOwner())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const collection = collectionFrom((await context.params).collection);
  if (!collection) return NextResponse.json({ error: "Unknown content section." }, { status: 404 });
  try {
    const document = await readDocument(collection);
    return NextResponse.json({ document }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Owner content read failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Content could not be loaded. Please retry." }, { status: 503 });
  }
}

export async function PUT(request: NextRequest, context: Context) {
  if (!(await requireOwner())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!originAllowed(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  const collection = collectionFrom((await context.params).collection);
  if (!collection) return NextResponse.json({ error: "Unknown content section." }, { status: 404 });
  try {
    const body: unknown = await request.json();
    if (typeof body !== "object" || body === null || !("payload" in body) || !("revision" in body)) {
      return NextResponse.json({ error: "Invalid content update." }, { status: 400 });
    }
    const parsed = contentPayloadSchemas[collection].safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: "Please check the content fields." }, { status: 400 });
    if (!(await contentUsesOnlyReadyMedia(parsed.data))) return NextResponse.json({ error: "Wait for each uploaded file to finish processing before saving." }, { status: 400 });
    if (typeof body.revision !== "number" || !Number.isInteger(body.revision) || body.revision < 0) {
      return NextResponse.json({ error: "Reload this section before saving changes." }, { status: 400 });
    }
    const previous = await readDocument(collection);
    const revision = body.revision;
    const result = await writeDocument(collection, parsed.data, revision);
    if (!result.ok) return NextResponse.json({ error: "This section changed in another session. Reload it before saving." }, { status: 409 });
    await cleanMediaRemovedBySave(previous);
    revalidatePath("/");
    return NextResponse.json({ ok: true, revision: result.revision }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Owner content write failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Content could not be saved. Your edits are still on this screen." }, { status: 503 });
  }
}
