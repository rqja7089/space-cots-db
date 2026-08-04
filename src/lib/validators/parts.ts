import { z } from "zod";

export const partCategorySchema = z.enum([
  "RESISTOR",
  "CAPACITOR",
  "INDUCTOR",
  "DIODE",
  "TRANSISTOR",
  "IC",
  "CONNECTOR",
  "POWER",
  "SENSOR",
  "RF",
  "OTHER",
]);

export const marketClassSchema = z.enum(["AUTOMOTIVE", "INDUSTRIAL"]);

export const lifecycleStatusSchema = z.enum(["ACTIVE", "NRND", "OBSOLETE"]);
export const rohsStatusSchema = z.enum([
  "COMPLIANT",
  "NON_COMPLIANT",
  "UNKNOWN",
]);
export const seeStatusSchema = z.enum([
  "IMMUNE",
  "SENSITIVE",
  "UNKNOWN",
  "NOT_TESTED",
]);
export const yesNoSchema = z.enum(["Y", "N"]);
export const qualificationLevelSchema = z.enum([
  "GRADE_1",
  "GRADE_2",
  "GRADE_3",
  "CUSTOM",
  "UNVERIFIED",
]);
export const agencySchema = z.enum(["ESA", "JAXA", "NASA", "KARI", "OTHER"]);
export const orbitTypeSchema = z.enum([
  "LEO",
  "MEO",
  "GEO",
  "INTERPLANETARY",
  "OTHER",
]);
export const heritageResultSchema = z.enum(["NOMINAL", "ANOMALY", "UNKNOWN"]);
export const testTypeSchema = z.enum([
  "RADIATION",
  "THERMAL_VACUUM",
  "VIBRATION",
  "SHOCK",
  "EMI_EMC",
  "LIFE",
  "OTHER",
]);

export const spaceQualificationInputSchema = z.object({
  radiationTidKrad: z.number().nonnegative().nullable().optional(),
  radiationSeeStatus: seeStatusSchema.optional(),
  latchUpTested: yesNoSchema.nullable().optional(),
  operatingTempMin: z.number().int().nullable().optional(),
  operatingTempMax: z.number().int().nullable().optional(),
  screeningLevel: z.string().max(200).nullable().optional(),
  deratingApplied: yesNoSchema.nullable().optional(),
  qualificationLevel: qualificationLevelSchema.optional(),
  notes: z.string().max(5000).nullable().optional(),
});

const optionalUrl = z
  .union([z.string().url(), z.literal(""), z.null()])
  .optional();

export const createPartSchema = z.object({
  partNumber: z.string().trim().min(1).max(120),
  manufacturer: z.string().trim().min(1).max(120),
  category: partCategorySchema,
  description: z.string().max(5000).nullable().optional(),
  packageType: z.string().max(120).nullable().optional(),
  datasheetUrl: optionalUrl,
  userManualUrl: optionalUrl,
  ratings: z.string().max(500).nullable().optional(),
  partGrade: z.string().max(120).nullable().optional(),
  marketClass: marketClassSchema.optional(),
  registrationNumber: z.string().max(200).nullable().optional(),
  specSheetUrl: optionalUrl,
  rohsStatus: rohsStatusSchema.optional(),
  lifecycleStatus: lifecycleStatusSchema.optional(),
  esaQplListed: z.boolean().optional(),
  jaxaQplListed: z.boolean().optional(),
  qplReference: z.string().max(200).nullable().optional(),
  spaceQualification: spaceQualificationInputSchema.optional(),
  supplierIds: z.array(z.string().cuid()).optional(),
});

export const updatePartSchema = createPartSchema.partial().extend({
  partNumber: z.string().trim().min(1).max(120).optional(),
  manufacturer: z.string().trim().min(1).max(120).optional(),
  category: partCategorySchema.optional(),
});

export const heritageInputSchema = z.object({
  missionName: z.string().trim().min(1).max(200),
  agency: agencySchema,
  launchDate: z.coerce.date().nullable().optional(),
  orbitType: orbitTypeSchema,
  result: heritageResultSchema.optional(),
  notes: z.string().max(5000).nullable().optional(),
});

export const testReportInputSchema = z.object({
  testType: testTypeSchema,
  testDate: z.coerce.date().nullable().optional(),
  reportFileUrl: optionalUrl,
  resultSummary: z.string().max(5000).nullable().optional(),
});

export const alternateInputSchema = z.object({
  alternatePartId: z.string().cuid(),
  compatibilityNote: z.string().max(2000).nullable().optional(),
});

export const supplierInputSchema = z.object({
  name: z.string().trim().min(1).max(200),
  contactInfo: z.string().max(2000).nullable().optional(),
  leadTimeWeeks: z.number().int().nonnegative().nullable().optional(),
  country: z.string().trim().max(2).nullable().optional(),
});

export const partSupplierLinkSchema = z.object({
  supplierId: z.string().cuid(),
  unitPrice: z.number().nonnegative().nullable().optional(),
  currency: z.string().max(8).optional(),
  notes: z.string().max(2000).nullable().optional(),
});

/** Radiation data present → verified; otherwise UNVERIFIED / isUnverified */
export function deriveVerification(qual?: {
  radiationTidKrad?: number | null;
  radiationSeeStatus?: string;
  qualificationLevel?: string;
} | null) {
  const hasRad =
    qual != null &&
    (qual.radiationTidKrad != null ||
      (qual.radiationSeeStatus != null &&
        qual.radiationSeeStatus !== "NOT_TESTED"));

  return {
    isUnverified: !hasRad,
    qualificationLevel: hasRad
      ? (qual?.qualificationLevel ?? "CUSTOM")
      : "UNVERIFIED",
  };
}
