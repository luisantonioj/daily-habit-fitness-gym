import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

/**
 * Sets a new password for the existing owner account without email.
 * Uses OWNER_EMAIL and OWNER_PROVISION_PASSWORD from .env.local, then signs out
 * every existing session for that account.
 */
async function main() {
  const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.OWNER_PROVISION_PASSWORD;
  if (!ownerEmail || !password || password.length < 12) {
    throw new Error("Set OWNER_EMAIL and a new 12-character OWNER_PROVISION_PASSWORD before resetting.");
  }

  const { auth } = await import("@/lib/auth/server");
  const context = await auth.$context;
  const found = await context.internalAdapter.findUserByEmail(ownerEmail, { includeAccounts: true });
  if (!found) throw new Error(`No owner account exists for ${ownerEmail}. Run npm run ops:create-owner instead.`);

  const hash = await context.password.hash(password);
  const hasCredential = found.accounts.some((account) => account.providerId === "credential");
  if (hasCredential) {
    await context.internalAdapter.updatePassword(found.user.id, hash);
  } else {
    await context.internalAdapter.linkAccount({ userId: found.user.id, providerId: "credential", accountId: found.user.id, password: hash });
  }
  await context.internalAdapter.deleteUserSessions(found.user.id);
  console.info(`Password reset for ${ownerEmail}. Sign in with OWNER_PROVISION_PASSWORD, then remove it from .env.local.`);
}

main().catch((error: unknown) => {
  console.error("Owner password reset failed", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
