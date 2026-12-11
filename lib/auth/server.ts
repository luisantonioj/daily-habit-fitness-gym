import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { Resend } from "resend";
import { db } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";
import { lazy } from "@/lib/lazy";

function getBaseURL() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

function getAuthSecret() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret && process.env.NODE_ENV === "production") throw new Error("BETTER_AUTH_SECRET is required in production.");
  return secret ?? "daily-habit-local-development-only-secret-change-me";
}

function createAuth() {
  return betterAuth({
    appName: "Daily Habit Operations",
    baseURL: getBaseURL(),
    secret: getAuthSecret(),
    trustedOrigins: [getBaseURL()],
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: process.env.OWNER_PROVISIONING !== "true",
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        const apiKey = process.env.RESEND_API_KEY;
        const from = process.env.EMAIL_FROM;
        if (!apiKey || !from) throw new Error("Password recovery email is not configured.");
        const result = await new Resend(apiKey).emails.send({
          from,
          to: [user.email],
          subject: "Reset your Daily Habit operations password",
          text: `Use this link to reset your password. It expires shortly: ${url}`,
        });
        if (result.error) throw new Error(result.error.message);
      },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 8 },
        "/request-password-reset": { window: 300, max: 3 },
      },
    },
  });
}

// Created on first request so `next build` doesn't need auth secrets or a database.
export const auth = lazy(createAuth);
