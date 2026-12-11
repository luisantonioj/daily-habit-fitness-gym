import "server-only";
import { headers } from "next/headers";
import { auth } from "@/lib/auth/server";

export async function requireOwner() {
  const session = await auth.api.getSession({ headers: await headers() });
  const allowedEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (!allowedEmail || !session?.user || session.user.email.toLowerCase() !== allowedEmail) return null;
  return session.user;
}
