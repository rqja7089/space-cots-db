-- AlterTable
ALTER TABLE "parts" ADD COLUMN "aec_q_certified" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "parts_aec_q_certified_idx" ON "parts"("aec_q_certified");

-- AlterTable
ALTER TABLE "documents" ADD COLUMN "original_file_name" TEXT;
ALTER TABLE "documents" ADD COLUMN "original_file_key" TEXT;
ALTER TABLE "documents" ADD COLUMN "original_file_url" TEXT;
