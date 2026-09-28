import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOwner } from "@/lib/auth/owner";
import { getAdminLeads, updateAdminLead } from "@/lib/sheets/client";

const updateSchema = z.object({
  leadId: z.string().uuid(),
  staffStatus: z.string().trim().min(1).max(60),
  staffNotes: z.string().max(3000),
  expectedStatus: z.string().max(60),
  expectedNotes: z.string().max(3000),
});
const staffStatuses = new Set(["new", "contacted", "follow-up", "closed", "do-not-contact"]);

export async function GET(request: NextRequest) {
  if (!(await requireOwner())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const leads = await getAdminLeads();
    if (request.nextUrl.searchParams.get("summary") === "1") {
      return NextResponse.json({ newCount: leads.filter((lead) => lead.staffStatus === "new").length }, { headers: { "Cache-Control": "private, no-store" } });
    }
    return NextResponse.json({ leads }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Owner inquiry read failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Inquiries could not be loaded from Google Sheets. Please retry." }, { status: 503 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await requireOwner())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const origin = request.headers.get("origin");
  if (origin && process.env.NEXT_PUBLIC_SITE_URL && new URL(origin).origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL).origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const body: unknown = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Please check the inquiry changes." }, { status: 400 });
  const input = parsed.data;
  if (!staffStatuses.has(input.staffStatus) && input.staffStatus !== input.expectedStatus) {
    return NextResponse.json({ error: "Choose one of the listed follow-up statuses." }, { status: 400 });
  }
  try {
    const result = await updateAdminLead(input);
    if (!result.ok && result.reason === "missing") return NextResponse.json({ error: "This inquiry is no longer in the Sheet. Refresh the list." }, { status: 404 });
    if (!result.ok) return NextResponse.json({ error: "This inquiry changed in Google Sheets. Refresh before saving." }, { status: 409 });
    return NextResponse.json({ lead: result.lead }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Owner inquiry update failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "The inquiry could not be saved. Please retry." }, { status: 503 });
  }
}
