import { createHash, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth/owner";
import { db } from "@/lib/db/client";
import { mediaAssets } from "@/lib/db/schema";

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
  const body: unknown = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null || !("resourceType" in body) || !["image", "video"].includes(String(body.resourceType))) {
    return NextResponse.json({ error: "Choose an image or video upload." }, { status: 400 });
  }
  const resourceType = body.resourceType as "image" | "video";
  const publicId = `daily-habit/site/${randomUUID()}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const eager = resourceType === "video" ? "c_limit,w_1920,q_auto,vc_auto" : "c_limit,w_1920,q_auto,f_webp";
  const callbackUrl = process.env.CLOUDINARY_NOTIFICATION_URL ?? new URL("/api/webhooks/cloudinary", process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").toString();
  const signatureInput = `eager=${eager}&eager_async=true&eager_notification_url=${callbackUrl}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = createHash("sha1").update(signatureInput).digest("hex");
  try {
    await db.insert(mediaAssets).values({ publicId, resourceType, status: "uploading" });
  } catch {
    return NextResponse.json({ error: "Upload could not be prepared. Please retry." }, { status: 503 });
  }
  return NextResponse.json({ cloudName, apiKey, timestamp, publicId, eager, callbackUrl, signature, imageLimit: 10 * 1024 * 1024, videoLimit: 100 * 1024 * 1024 }, { headers: { "Cache-Control": "private, no-store" } });
}
