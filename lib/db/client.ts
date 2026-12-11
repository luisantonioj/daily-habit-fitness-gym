import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "@/lib/db/schema";
import { lazy } from "@/lib/lazy";

function getDatabaseUrl() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required for owner operations.");
  return url;
}

const globalForDb = globalThis as typeof globalThis & { dailyHabitDb?: ReturnType<typeof drizzle<typeof schema>> };

function createDb() {
  const instance = globalForDb.dailyHabitDb ?? drizzle(neon(getDatabaseUrl()), { schema });
  if (process.env.NODE_ENV !== "production") globalForDb.dailyHabitDb = instance;
  return instance;
}

// Created on first query so builds and pages that never touch the database don't need DATABASE_URL.
export const db = lazy(createDb);
