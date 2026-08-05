-- AEC-Q status enum (replaces boolean aec_q_certified)
CREATE TYPE "AecQStatus" AS ENUM ('NONE', 'GRADE_0', 'GRADE_1', 'GRADE_2');

ALTER TABLE "parts" ADD COLUMN "aec_q_status" "AecQStatus" NOT NULL DEFAULT 'NONE';

UPDATE "parts"
SET "aec_q_status" = 'GRADE_0'
WHERE "aec_q_certified" = true;

DROP INDEX IF EXISTS "parts_aec_q_certified_idx";
ALTER TABLE "parts" DROP COLUMN "aec_q_certified";

CREATE INDEX "parts_aec_q_status_idx" ON "parts"("aec_q_status");

-- Part category on verification documents (for procedures)
ALTER TABLE "documents" ADD COLUMN "part_category" "PartCategory";

CREATE INDEX "documents_part_category_idx" ON "documents"("part_category");
