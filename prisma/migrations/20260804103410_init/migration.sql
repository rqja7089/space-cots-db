-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'VIEWER');

-- CreateEnum
CREATE TYPE "PartCategory" AS ENUM ('PASSIVE', 'ACTIVE', 'IC', 'CONNECTOR', 'POWER', 'SENSOR', 'RF', 'OTHER');

-- CreateEnum
CREATE TYPE "LifecycleStatus" AS ENUM ('ACTIVE', 'NRND', 'OBSOLETE');

-- CreateEnum
CREATE TYPE "RohsStatus" AS ENUM ('COMPLIANT', 'NON_COMPLIANT', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "SeeStatus" AS ENUM ('IMMUNE', 'SENSITIVE', 'UNKNOWN', 'NOT_TESTED');

-- CreateEnum
CREATE TYPE "YesNo" AS ENUM ('Y', 'N');

-- CreateEnum
CREATE TYPE "QualificationLevel" AS ENUM ('GRADE_1', 'GRADE_2', 'GRADE_3', 'CUSTOM', 'UNVERIFIED');

-- CreateEnum
CREATE TYPE "Agency" AS ENUM ('ESA', 'JAXA', 'NASA', 'KARI', 'OTHER');

-- CreateEnum
CREATE TYPE "OrbitType" AS ENUM ('LEO', 'MEO', 'GEO', 'INTERPLANETARY', 'OTHER');

-- CreateEnum
CREATE TYPE "HeritageResult" AS ENUM ('NOMINAL', 'ANOMALY', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "TestType" AS ENUM ('RADIATION', 'THERMAL_VACUUM', 'VIBRATION', 'SHOCK', 'EMI_EMC', 'LIFE', 'OTHER');

-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ApprovalAction" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'IMPORT');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "password_hash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'VIEWER',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parts" (
    "id" TEXT NOT NULL,
    "part_number" TEXT NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "category" "PartCategory" NOT NULL,
    "description" TEXT,
    "package_type" TEXT,
    "datasheet_url" TEXT,
    "rohs_status" "RohsStatus" NOT NULL DEFAULT 'UNKNOWN',
    "lifecycle_status" "LifecycleStatus" NOT NULL DEFAULT 'ACTIVE',
    "is_unverified" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "space_qualifications" (
    "id" TEXT NOT NULL,
    "part_id" TEXT NOT NULL,
    "radiation_tid_krad" DOUBLE PRECISION,
    "radiation_see_status" "SeeStatus" NOT NULL DEFAULT 'NOT_TESTED',
    "latch_up_tested" "YesNo",
    "operating_temp_min" INTEGER,
    "operating_temp_max" INTEGER,
    "screening_level" TEXT,
    "derating_applied" "YesNo",
    "qualification_level" "QualificationLevel" NOT NULL DEFAULT 'UNVERIFIED',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "space_qualifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "heritage" (
    "id" TEXT NOT NULL,
    "part_id" TEXT NOT NULL,
    "mission_name" TEXT NOT NULL,
    "agency" "Agency" NOT NULL,
    "launch_date" TIMESTAMP(3),
    "orbit_type" "OrbitType" NOT NULL,
    "result" "HeritageResult" NOT NULL DEFAULT 'UNKNOWN',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "heritage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_reports" (
    "id" TEXT NOT NULL,
    "part_id" TEXT NOT NULL,
    "test_type" "TestType" NOT NULL,
    "test_date" TIMESTAMP(3),
    "report_file_url" TEXT,
    "result_summary" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "test_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alternates" (
    "id" TEXT NOT NULL,
    "part_id" TEXT NOT NULL,
    "alternate_part_id" TEXT NOT NULL,
    "compatibility_note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "alternates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "suppliers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contact_info" TEXT,
    "lead_time_weeks" INTEGER,
    "country" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "suppliers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "part_suppliers" (
    "id" TEXT NOT NULL,
    "part_id" TEXT NOT NULL,
    "supplier_id" TEXT NOT NULL,
    "unit_price" DECIMAL(12,4),
    "currency" TEXT DEFAULT 'USD',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "part_suppliers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "approval_requests" (
    "id" TEXT NOT NULL,
    "part_id" TEXT,
    "action" "ApprovalAction" NOT NULL,
    "status" "ApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "payload" JSONB,
    "review_note" TEXT,
    "requested_by_id" TEXT NOT NULL,
    "reviewed_by_id" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "approval_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT,
    "action" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "ip_address" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "parts_category_idx" ON "parts"("category");

-- CreateIndex
CREATE INDEX "parts_lifecycle_status_idx" ON "parts"("lifecycle_status");

-- CreateIndex
CREATE INDEX "parts_manufacturer_idx" ON "parts"("manufacturer");

-- CreateIndex
CREATE INDEX "parts_is_unverified_idx" ON "parts"("is_unverified");

-- CreateIndex
CREATE INDEX "parts_created_at_idx" ON "parts"("created_at");

-- CreateIndex
CREATE INDEX "parts_part_number_idx" ON "parts"("part_number");

-- CreateIndex
CREATE UNIQUE INDEX "parts_part_number_manufacturer_key" ON "parts"("part_number", "manufacturer");

-- CreateIndex
CREATE UNIQUE INDEX "space_qualifications_part_id_key" ON "space_qualifications"("part_id");

-- CreateIndex
CREATE INDEX "space_qualifications_qualification_level_idx" ON "space_qualifications"("qualification_level");

-- CreateIndex
CREATE INDEX "space_qualifications_radiation_tid_krad_idx" ON "space_qualifications"("radiation_tid_krad");

-- CreateIndex
CREATE INDEX "space_qualifications_operating_temp_min_operating_temp_max_idx" ON "space_qualifications"("operating_temp_min", "operating_temp_max");

-- CreateIndex
CREATE INDEX "heritage_part_id_idx" ON "heritage"("part_id");

-- CreateIndex
CREATE INDEX "heritage_agency_idx" ON "heritage"("agency");

-- CreateIndex
CREATE INDEX "heritage_mission_name_idx" ON "heritage"("mission_name");

-- CreateIndex
CREATE INDEX "test_reports_part_id_idx" ON "test_reports"("part_id");

-- CreateIndex
CREATE INDEX "test_reports_test_type_idx" ON "test_reports"("test_type");

-- CreateIndex
CREATE INDEX "alternates_alternate_part_id_idx" ON "alternates"("alternate_part_id");

-- CreateIndex
CREATE UNIQUE INDEX "alternates_part_id_alternate_part_id_key" ON "alternates"("part_id", "alternate_part_id");

-- CreateIndex
CREATE UNIQUE INDEX "suppliers_name_key" ON "suppliers"("name");

-- CreateIndex
CREATE INDEX "suppliers_country_idx" ON "suppliers"("country");

-- CreateIndex
CREATE INDEX "part_suppliers_supplier_id_idx" ON "part_suppliers"("supplier_id");

-- CreateIndex
CREATE UNIQUE INDEX "part_suppliers_part_id_supplier_id_key" ON "part_suppliers"("part_id", "supplier_id");

-- CreateIndex
CREATE INDEX "approval_requests_status_idx" ON "approval_requests"("status");

-- CreateIndex
CREATE INDEX "approval_requests_part_id_idx" ON "approval_requests"("part_id");

-- CreateIndex
CREATE INDEX "approval_requests_requested_by_id_idx" ON "approval_requests"("requested_by_id");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_idx" ON "audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "space_qualifications" ADD CONSTRAINT "space_qualifications_part_id_fkey" FOREIGN KEY ("part_id") REFERENCES "parts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "heritage" ADD CONSTRAINT "heritage_part_id_fkey" FOREIGN KEY ("part_id") REFERENCES "parts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_reports" ADD CONSTRAINT "test_reports_part_id_fkey" FOREIGN KEY ("part_id") REFERENCES "parts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alternates" ADD CONSTRAINT "alternates_part_id_fkey" FOREIGN KEY ("part_id") REFERENCES "parts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alternates" ADD CONSTRAINT "alternates_alternate_part_id_fkey" FOREIGN KEY ("alternate_part_id") REFERENCES "parts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "part_suppliers" ADD CONSTRAINT "part_suppliers_part_id_fkey" FOREIGN KEY ("part_id") REFERENCES "parts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "part_suppliers" ADD CONSTRAINT "part_suppliers_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approval_requests" ADD CONSTRAINT "approval_requests_part_id_fkey" FOREIGN KEY ("part_id") REFERENCES "parts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approval_requests" ADD CONSTRAINT "approval_requests_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approval_requests" ADD CONSTRAINT "approval_requests_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
