-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('VERIFICATION_PROCEDURE', 'VERIFICATION_PROCESS', 'OTHER');

-- AlterTable
ALTER TABLE "parts" ADD COLUMN     "esa_qpl_listed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "jaxa_qpl_listed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "qpl_reference" TEXT;

-- CreateTable
CREATE TABLE "documents" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "doc_type" "DocumentType" NOT NULL,
    "description" TEXT,
    "file_name" TEXT NOT NULL,
    "file_key" TEXT NOT NULL,
    "file_url" TEXT NOT NULL,
    "content_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "version" TEXT,
    "uploaded_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "documents_doc_type_idx" ON "documents"("doc_type");

-- CreateIndex
CREATE INDEX "documents_created_at_idx" ON "documents"("created_at");

-- CreateIndex
CREATE INDEX "parts_esa_qpl_listed_idx" ON "parts"("esa_qpl_listed");

-- CreateIndex
CREATE INDEX "parts_jaxa_qpl_listed_idx" ON "parts"("jaxa_qpl_listed");

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
