import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth/owner";

export async function POST(request: NextRequest) {
  if (!(await requireOwner())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const origin = request.headers.get("origin");
  if (origin && process.env.NEXT_PUBLIC_SITE_URL && new URL(origin).origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL).origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return NextResponse.json({ error: "Media uploads are not configured yet." }, { status: 503 });
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "daily-habit/site";
  const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`).digest("hex");
  return NextResponse.json({ cloudName, apiKey, timestamp, folder, signature, imageLimit: 10 * 1024 * 1024, videoLimit: 100 * 1024 * 1024 }, { headers: { "Cache-Control": "private, no-store" } });
}
