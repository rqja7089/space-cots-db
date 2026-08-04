import * as XLSX from "xlsx";
import type {
  LifecycleStatus,
  PartCategory,
  QualificationLevel,
  RohsStatus,
  SeeStatus,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { deriveVerification } from "@/lib/validators/parts";

export const PART_EXPORT_COLUMNS = [
  "partNumber",
  "manufacturer",
  "category",
  "description",
  "packageType",
  "datasheetUrl",
  "rohsStatus",
  "lifecycleStatus",
  "radiationTidKrad",
  "radiationSeeStatus",
  "latchUpTested",
  "operatingTempMin",
  "operatingTempMax",
  "screeningLevel",
  "deratingApplied",
  "qualificationLevel",
  "qualificationNotes",
] as const;

type ExportRow = Record<(typeof PART_EXPORT_COLUMNS)[number], string | number | null>;

export async function exportPartsToBuffer(): Promise<Buffer> {
  const parts = await prisma.part.findMany({
    include: { spaceQualification: true },
    orderBy: { partNumber: "asc" },
  });

  const rows: ExportRow[] = parts.map((p) => ({
    partNumber: p.partNumber,
    manufacturer: p.manufacturer,
    category: p.category,
    description: p.description,
    packageType: p.packageType,
    datasheetUrl: p.datasheetUrl,
    rohsStatus: p.rohsStatus,
    lifecycleStatus: p.lifecycleStatus,
    radiationTidKrad: p.spaceQualification?.radiationTidKrad ?? null,
    radiationSeeStatus: p.spaceQualification?.radiationSeeStatus ?? null,
    latchUpTested: p.spaceQualification?.latchUpTested ?? null,
    operatingTempMin: p.spaceQualification?.operatingTempMin ?? null,
    operatingTempMax: p.spaceQualification?.operatingTempMax ?? null,
    screeningLevel: p.spaceQualification?.screeningLevel ?? null,
    deratingApplied: p.spaceQualification?.deratingApplied ?? null,
    qualificationLevel: p.spaceQualification?.qualificationLevel ?? null,
    qualificationNotes: p.spaceQualification?.notes ?? null,
  }));

  const sheet = XLSX.utils.json_to_sheet(rows);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "parts");
  return XLSX.write(book, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

function emptyToNull(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  return String(value);
}

function toNumber(value: unknown): number | null {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export type ImportResult = {
  created: number;
  updated: number;
  skipped: number;
  errors: { row: number; message: string }[];
};

export async function importPartsFromBuffer(
  buffer: Buffer,
): Promise<ImportResult> {
  const book = XLSX.read(buffer, { type: "buffer" });
  const sheetName = book.SheetNames[0];
  if (!sheetName) {
    return { created: 0, updated: 0, skipped: 0, errors: [{ row: 0, message: "Empty workbook" }] };
  }

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    book.Sheets[sheetName],
    { defval: null },
  );

  const result: ImportResult = { created: 0, updated: 0, skipped: 0, errors: [] };

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2; // header is row 1

    try {
      const partNumber = emptyToNull(row.partNumber ?? row.part_number);
      const manufacturer = emptyToNull(row.manufacturer);
      const category = emptyToNull(row.category)?.toUpperCase();

      if (!partNumber || !manufacturer || !category) {
        result.errors.push({
          row: rowNum,
          message: "partNumber, manufacturer, category are required",
        });
        result.skipped += 1;
        continue;
      }

      const spaceQualification = {
        radiationTidKrad: toNumber(row.radiationTidKrad ?? row.radiation_tid_krad),
        radiationSeeStatus: (emptyToNull(
          row.radiationSeeStatus ?? row.radiation_see_status,
        )?.toUpperCase() ?? "NOT_TESTED") as SeeStatus,
        latchUpTested: emptyToNull(row.latchUpTested ?? row.latch_up_tested)?.toUpperCase() as
          | "Y"
          | "N"
          | null,
        operatingTempMin: toNumber(row.operatingTempMin ?? row.operating_temp_min) as
          | number
          | null,
        operatingTempMax: toNumber(row.operatingTempMax ?? row.operating_temp_max) as
          | number
          | null,
        screeningLevel: emptyToNull(row.screeningLevel ?? row.screening_level),
        deratingApplied: emptyToNull(
          row.deratingApplied ?? row.derating_applied,
        )?.toUpperCase() as "Y" | "N" | null,
        qualificationLevel: emptyToNull(
          row.qualificationLevel ?? row.qualification_level,
        )?.toUpperCase() as QualificationLevel | undefined,
        notes: emptyToNull(row.qualificationNotes ?? row.notes),
      };

      const verification = deriveVerification(spaceQualification);

      const data = {
        partNumber,
        manufacturer,
        category: category as PartCategory,
        description: emptyToNull(row.description),
        packageType: emptyToNull(row.packageType ?? row.package_type),
        datasheetUrl: emptyToNull(row.datasheetUrl ?? row.datasheet_url),
        rohsStatus: (emptyToNull(row.rohsStatus ?? row.rohs_status)?.toUpperCase() ??
          "UNKNOWN") as RohsStatus,
        lifecycleStatus: (emptyToNull(
          row.lifecycleStatus ?? row.lifecycle_status,
        )?.toUpperCase() ?? "ACTIVE") as LifecycleStatus,
        isUnverified: verification.isUnverified,
      };

      const existing = await prisma.part.findUnique({
        where: {
          partNumber_manufacturer: { partNumber, manufacturer },
        },
      });

      if (existing) {
        await prisma.part.update({
          where: { id: existing.id },
          data: {
            ...data,
            spaceQualification: {
              upsert: {
                create: {
                  ...spaceQualification,
                  latchUpTested: spaceQualification.latchUpTested ?? null,
                  deratingApplied: spaceQualification.deratingApplied ?? null,
                  qualificationLevel:
                    spaceQualification.qualificationLevel ??
                    (verification.qualificationLevel as QualificationLevel),
                },
                update: {
                  ...spaceQualification,
                  latchUpTested: spaceQualification.latchUpTested ?? null,
                  deratingApplied: spaceQualification.deratingApplied ?? null,
                  qualificationLevel:
                    spaceQualification.qualificationLevel ??
                    (verification.qualificationLevel as QualificationLevel),
                },
              },
            },
          },
        });
        result.updated += 1;
      } else {
        await prisma.part.create({
          data: {
            ...data,
            spaceQualification: {
              create: {
                ...spaceQualification,
                latchUpTested: spaceQualification.latchUpTested ?? null,
                deratingApplied: spaceQualification.deratingApplied ?? null,
                qualificationLevel:
                  spaceQualification.qualificationLevel ??
                  (verification.qualificationLevel as QualificationLevel),
              },
            },
          },
        });
        result.created += 1;
      }
    } catch (error) {
      result.errors.push({
        row: rowNum,
        message: error instanceof Error ? error.message : "Unknown import error",
      });
      result.skipped += 1;
    }
  }

  return result;
}
