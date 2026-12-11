ALTER TABLE "content_entries" ADD COLUMN IF NOT EXISTS "payload_version" integer DEFAULT 1 NOT NULL;
