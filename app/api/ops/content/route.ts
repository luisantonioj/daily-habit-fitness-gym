import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth/owner";
import { readDocuments } from "@/lib/ops/content";

export async function GET() {
  if (!(await requireOwner())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const documents = await readDocuments();
    return NextResponse.json({ documents }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Owner content list failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Content could not be loaded. Check the Neon connection and run migrations." }, { status: 503 });
  }
}
