import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

async function main() {
  process.env.OWNER_PROVISIONING = "true";

  const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.OWNER_PROVISION_PASSWORD;
  if (!ownerEmail || !password || password.length < 12) {
    throw new Error("Set OWNER_EMAIL and a 12-character OWNER_PROVISION_PASSWORD before provisioning.");
  }

  const { auth } = await import("@/lib/auth/server");
  const result = await auth.api.signUpEmail({ body: { email: ownerEmail, password, name: "Daily Habit Owner" } });
  if (!result.user) throw new Error("Owner provisioning did not return an account.");
  console.info(`Provisioned operations access for ${ownerEmail}. Remove OWNER_PROVISION_PASSWORD after this command.`);
}

main().catch((error: unknown) => {
  console.error("Owner provisioning failed", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
