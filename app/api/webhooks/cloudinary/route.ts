import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { mediaAssets } from "@/lib/db/schema";

function signatureMatches(body: string, timestamp: string, supplied: string, secret: string) {
  if (!/^[a-f\d]{40}([a-f\d]{24})?$/i.test(supplied)) return false;
  const algorithm = supplied.length === 64 ? "sha256" : "sha1";
  const expected = createHash(algorithm).update(`${body}${timestamp}${secret}`).digest();
  const actual = Buffer.from(supplied, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function POST(request: NextRequest) {
  const timestamp = request.headers.get("x-cld-timestamp");
  const signature = request.headers.get("x-cld-signature");
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!timestamp || !/^\d+$/.test(timestamp) || !signature || !secret) return NextResponse.json({ error: "Invalid notification." }, { status: 401 });
  const timestampSeconds = Number(timestamp);
  const currentSeconds = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(timestampSeconds) || timestampSeconds < currentSeconds - 7200 || timestampSeconds > currentSeconds + 120) {
    return NextResponse.json({ error: "Expired notification." }, { status: 401 });
  }
  const rawBody = await request.text();
  if (rawBody.length > 1_000_000 || !signatureMatches(rawBody, timestamp, signature, secret)) {
    return NextResponse.json({ error: "Invalid notification signature." }, { status: 401 });
  }
  try {
    const event = JSON.parse(rawBody) as {
      public_id?: unknown; resource_type?: unknown; secure_url?: unknown; bytes?: unknown;
      width?: unknown; height?: unknown; duration?: unknown;
      eager?: Array<{ status?: unknown; secure_url?: unknown }>;
    };
    if (typeof event.public_id !== "string" || !event.public_id.startsWith("daily-habit/site/") || !["image", "video"].includes(String(event.resource_type))) {
      return NextResponse.json({ error: "Invalid media notification." }, { status: 400 });
    }
    const eagerResults = Array.isArray(event.eager) ? event.eager : [];
    const failed = eagerResults.some((item) => item.status === "failed" || item.status === "error");
    if (!failed && eagerResults.length === 0) return NextResponse.json({ error: "No processing result was included." }, { status: 400 });
    const secureUrl = typeof event.secure_url === "string" && new URL(event.secure_url).hostname === "res.cloudinary.com" ? event.secure_url : null;
    if (!failed && !secureUrl) return NextResponse.json({ error: "Processed media is missing a trusted delivery URL." }, { status: 400 });
    await db.update(mediaAssets).set({
      status: failed ? "failed" : "ready",
      secureUrl,
      bytes: typeof event.bytes === "number" ? event.bytes : null,
      width: typeof event.width === "number" ? event.width : null,
      height: typeof event.height === "number" ? event.height : null,
      duration: typeof event.duration === "number" ? event.duration : null,
      updatedAt: new Date(),
    }).where(and(eq(mediaAssets.publicId, event.public_id), eq(mediaAssets.resourceType, String(event.resource_type))));
    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json({ error: "Notification could not be processed." }, { status: 503 });
  }
}
