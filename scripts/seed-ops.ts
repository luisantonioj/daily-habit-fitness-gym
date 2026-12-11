import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

async function main() {
  const [{ CONTENT_SCHEMA_VERSION }, { CONTENT_COLLECTIONS, insertMissingDocument, readDocument, upgradeDocument }, { getContentDefaults, upgradeContentPayload }] = await Promise.all([
    import("@/lib/ops/content-validation"), import("@/lib/ops/content"), import("@/lib/ops/content-defaults"),
  ]);
  const defaults = getContentDefaults();
  const result = { created: [] as string[], upgraded: [] as string[], skipped: [] as string[], invalid: [] as string[] };

  for (const collection of CONTENT_COLLECTIONS) {
    const existing = await readDocument(collection);
    if (!existing) {
      const inserted = await insertMissingDocument(collection, defaults[collection]);
      (inserted ? result.created : result.skipped).push(collection);
      continue;
    }
    if (existing.payloadVersion < CONTENT_SCHEMA_VERSION) {
      try {
        const upgraded = upgradeContentPayload(collection, existing.payload);
        const written = await upgradeDocument(collection, upgraded, existing.payloadVersion);
        (written ? result.upgraded : result.skipped).push(collection);
      } catch {
        result.invalid.push(collection);
      }
      continue;
    }
    try {
      upgradeContentPayload(collection, existing.payload);
      result.skipped.push(collection);
    } catch {
      result.invalid.push(collection);
    }
  }

  console.info("Operations content initialization complete.");
  console.info(`Created: ${result.created.join(", ") || "none"}`);
  console.info(`Upgraded: ${result.upgraded.join(", ") || "none"}`);
  console.info(`Skipped (already present): ${result.skipped.join(", ") || "none"}`);
  if (result.invalid.length) {
    console.error(`Needs manual repair (preserved): ${result.invalid.join(", ")}`);
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error("Operations content initialization failed", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
