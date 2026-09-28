import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth/owner";

export async function POST(request: NextRequest) {
  if (!(await requireOwner())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const origin = request.headers.get("origin");
  if (origin && process.env.NEXT_PUBLIC_SITE_URL && new URL(origin).origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL).origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  try {
    const body: unknown = await request.json();
    if (typeof body !== "object" || body === null || !("publicId" in body) || !("resourceType" in body)) {
      return NextResponse.json({ error: "Invalid media reference." }, { status: 400 });
    }
    const { publicId, resourceType } = body as { publicId: unknown; resourceType: unknown };
    if (typeof publicId !== "string" || !publicId.startsWith("daily-habit/site/") || !["image", "video"].includes(String(resourceType))) {
      return NextResponse.json({ error: "Invalid media reference." }, { status: 400 });
    }
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    if (!cloudName || !apiKey || !apiSecret) return NextResponse.json({ error: "Media uploads are not configured yet." }, { status: 503 });
    const path = encodeURIComponent(publicId);
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/resources/${resourceType}/upload/${path}`, {
      headers: { Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString("base64")}` }, cache: "no-store",
    });
    if (!response.ok) return NextResponse.json({ error: "Cloudinary could not verify this upload." }, { status: 400 });
    const asset = await response.json() as { public_id?: string; secure_url?: string; bytes?: number; duration?: number; width?: number; height?: number; format?: string };
    const byteLimit = resourceType === "video" ? 100 * 1024 * 1024 : 10 * 1024 * 1024;
    const supportedImage = ["jpg", "jpeg", "png", "webp", "avif"].includes(asset.format ?? "");
    const safeUrl = asset.secure_url ? new URL(asset.secure_url).hostname === "res.cloudinary.com" : false;
    if (asset.public_id !== publicId || !asset.secure_url || !safeUrl || typeof asset.bytes !== "number" || asset.bytes > byteLimit || (resourceType === "video" && (typeof asset.duration !== "number" || asset.duration > 60)) || (resourceType === "image" && !supportedImage)) {
      return NextResponse.json({ error: "This upload exceeds the allowed size or duration." }, { status: 400 });
    }
    const src = resourceType === "video" ? asset.secure_url : asset.secure_url.replace("/upload/", "/upload/f_auto,q_auto/");
    return NextResponse.json({ media: { src, alt: "", publicId, resourceType, width: asset.width, height: asset.height, duration: asset.duration } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Media could not be verified. Please retry." }, { status: 503 });
  }
}
