import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "@/lib/db/schema";

function getDatabaseUrl() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required for owner operations.");
  return url;
}

const globalForDb = globalThis as typeof globalThis & { dailyHabitDb?: ReturnType<typeof drizzle<typeof schema>> };

export const db = globalForDb.dailyHabitDb ?? drizzle(neon(getDatabaseUrl()), { schema });
if (process.env.NODE_ENV !== "production") globalForDb.dailyHabitDb = db;
