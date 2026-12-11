import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth/owner";
import { CONTENT_COLLECTIONS, readDocuments } from "@/lib/ops/content";
import { contentPayloadSchemas } from "@/lib/ops/content-validation";

export async function GET() {
  if (!(await requireOwner())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const documents = await readDocuments();
    const validDocuments = [];
    const invalid: string[] = [];
    for (const document of documents) {
      const parsed = contentPayloadSchemas[document.collection].safeParse(document.payload);
      if (parsed.success) validDocuments.push({ ...document, payload: parsed.data });
      else invalid.push(document.collection);
    }
    const present = new Set(documents.map((document) => document.collection));
    const missing = CONTENT_COLLECTIONS.filter((collection) => !present.has(collection));
    return NextResponse.json({
      documents: validDocuments,
      readiness: { missing, invalid: [...new Set(invalid)], publishingEnabled: process.env.ADMIN_CONTENT_ENABLED === "true" },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Owner content list failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Content could not be loaded. Check the Neon connection and run migrations." }, { status: 503 });
  }
}
