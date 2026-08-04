-- AlterEnum: rebuild PartCategory with specific part kinds
ALTER TABLE "parts" ALTER COLUMN "category" DROP DEFAULT;

CREATE TYPE "PartCategory_new" AS ENUM (
  'RESISTOR',
  'CAPACITOR',
  'INDUCTOR',
  'DIODE',
  'TRANSISTOR',
  'IC',
  'CONNECTOR',
  'POWER',
  'SENSOR',
  'RF',
  'OTHER'
);

ALTER TABLE "parts"
  ALTER COLUMN "category" TYPE "PartCategory_new"
  USING (
    CASE "category"::text
      WHEN 'PASSIVE' THEN 'OTHER'
      WHEN 'ACTIVE' THEN 'TRANSISTOR'
      WHEN 'IC' THEN 'IC'
      WHEN 'CONNECTOR' THEN 'CONNECTOR'
      WHEN 'POWER' THEN 'POWER'
      WHEN 'SENSOR' THEN 'SENSOR'
      WHEN 'RF' THEN 'RF'
      ELSE 'OTHER'
    END::"PartCategory_new"
  );

DROP TYPE "PartCategory";
ALTER TYPE "PartCategory_new" RENAME TO "PartCategory";

-- Market class + registration fields
CREATE TYPE "MarketClass" AS ENUM ('AUTOMOTIVE', 'INDUSTRIAL');

ALTER TABLE "parts"
  ADD COLUMN IF NOT EXISTS "user_manual_url" TEXT,
  ADD COLUMN IF NOT EXISTS "ratings" TEXT,
  ADD COLUMN IF NOT EXISTS "part_grade" TEXT,
  ADD COLUMN IF NOT EXISTS "market_class" "MarketClass" NOT NULL DEFAULT 'INDUSTRIAL',
  ADD COLUMN IF NOT EXISTS "registration_number" TEXT,
  ADD COLUMN IF NOT EXISTS "spec_sheet_url" TEXT;

-- Copy legacy qpl_reference into registration_number where empty
UPDATE "parts"
SET "registration_number" = "qpl_reference"
WHERE "registration_number" IS NULL AND "qpl_reference" IS NOT NULL;

CREATE INDEX IF NOT EXISTS "parts_registration_number_idx" ON "parts"("registration_number");
CREATE INDEX IF NOT EXISTS "parts_market_class_idx" ON "parts"("market_class");
