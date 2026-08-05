-- Remove radiation-specific qualification attributes.
DROP INDEX IF EXISTS "space_qualifications_radiation_tid_krad_idx";

ALTER TABLE "space_qualifications"
DROP COLUMN "radiation_tid_krad",
DROP COLUMN "radiation_see_status",
DROP COLUMN "latch_up_tested";

DROP TYPE "SeeStatus";

-- Remove radiation-only test reports and the corresponding enum value.
DELETE FROM "test_reports" WHERE "test_type" = 'RADIATION';

ALTER TYPE "TestType" RENAME TO "TestType_old";

CREATE TYPE "TestType" AS ENUM (
  'THERMAL_VACUUM',
  'VIBRATION',
  'SHOCK',
  'EMI_EMC',
  'LIFE',
  'OTHER'
);

ALTER TABLE "test_reports"
ALTER COLUMN "test_type" TYPE "TestType"
USING ("test_type"::text::"TestType");

DROP TYPE "TestType_old";

-- Scrub radiation-specific sample text from existing seeded records.
UPDATE "parts"
SET "description" = 'Quad differential comparator, QMLV qualified'
WHERE "part_number" = 'LM139AWRLQMLV'
  AND "manufacturer" = 'Texas Instruments';

UPDATE "space_qualifications"
SET "notes" = 'Qualification evidence pending'
WHERE "notes" = 'Radiation data missing — show 미검증 badge';
