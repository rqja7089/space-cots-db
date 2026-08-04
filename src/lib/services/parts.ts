import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import {
  createPartSchema,
  deriveVerification,
  updatePartSchema,
} from "@/lib/validators/parts";
import type { z } from "zod";

export const partDetailInclude = {
  spaceQualification: true,
  heritage: { orderBy: { launchDate: "desc" as const } },
  testReports: { orderBy: { testDate: "desc" as const } },
  alternates: {
    include: {
      alternatePart: {
        select: {
          id: true,
          partNumber: true,
          manufacturer: true,
          category: true,
          lifecycleStatus: true,
          isUnverified: true,
        },
      },
    },
  },
  suppliers: {
    include: {
      supplier: true,
    },
  },
} satisfies Prisma.PartInclude;

export const partListInclude = {
  spaceQualification: true,
  suppliers: {
    include: { supplier: { select: { id: true, name: true, country: true } } },
  },
  _count: {
    select: { heritage: true, testReports: true, alternates: true },
  },
} satisfies Prisma.PartInclude;

type CreatePartInput = z.infer<typeof createPartSchema>;
type UpdatePartInput = z.infer<typeof updatePartSchema>;

export async function createPart(input: CreatePartInput) {
  const parsed = createPartSchema.parse(input);
  const {
    spaceQualification,
    supplierIds,
    datasheetUrl,
    userManualUrl,
    specSheetUrl,
    registrationNumber,
    qplReference,
    ...rest
  } = parsed;

  const verification = deriveVerification(spaceQualification);
  const regNo = registrationNumber || qplReference || null;

  return prisma.part.create({
    data: {
      ...rest,
      datasheetUrl: datasheetUrl || null,
      userManualUrl: userManualUrl || null,
      specSheetUrl: specSheetUrl || null,
      registrationNumber: regNo,
      qplReference: qplReference || regNo,
      isUnverified: verification.isUnverified,
      spaceQualification: spaceQualification
        ? {
            create: {
              ...spaceQualification,
              qualificationLevel:
                spaceQualification.qualificationLevel ??
                (verification.qualificationLevel as
                  | "GRADE_1"
                  | "GRADE_2"
                  | "GRADE_3"
                  | "CUSTOM"
                  | "UNVERIFIED"),
            },
          }
        : {
            create: {
              qualificationLevel: "UNVERIFIED",
              radiationSeeStatus: "NOT_TESTED",
            },
          },
      suppliers: supplierIds?.length
        ? {
            create: supplierIds.map((supplierId) => ({ supplierId })),
          }
        : undefined,
    },
    include: partDetailInclude,
  });
}

export async function updatePart(id: string, input: UpdatePartInput) {
  const parsed = updatePartSchema.parse(input);
  const {
    spaceQualification,
    supplierIds,
    datasheetUrl,
    userManualUrl,
    specSheetUrl,
    registrationNumber,
    qplReference,
    ...rest
  } = parsed;

  const existing = await prisma.part.findUnique({
    where: { id },
    include: { spaceQualification: true },
  });
  if (!existing) return null;

  const mergedQual = spaceQualification
    ? { ...existing.spaceQualification, ...spaceQualification }
    : existing.spaceQualification;

  const verification = deriveVerification(mergedQual);
  const regNo =
    registrationNumber !== undefined
      ? registrationNumber || null
      : undefined;

  return prisma.$transaction(async (tx) => {
    if (spaceQualification) {
      await tx.spaceQualification.upsert({
        where: { partId: id },
        create: {
          partId: id,
          ...spaceQualification,
          qualificationLevel:
            spaceQualification.qualificationLevel ??
            (verification.qualificationLevel as
              | "GRADE_1"
              | "GRADE_2"
              | "GRADE_3"
              | "CUSTOM"
              | "UNVERIFIED"),
        },
        update: {
          ...spaceQualification,
          qualificationLevel:
            spaceQualification.qualificationLevel ??
            (verification.qualificationLevel as
              | "GRADE_1"
              | "GRADE_2"
              | "GRADE_3"
              | "CUSTOM"
              | "UNVERIFIED"),
        },
      });
    }

    if (supplierIds) {
      await tx.partSupplier.deleteMany({ where: { partId: id } });
      if (supplierIds.length) {
        await tx.partSupplier.createMany({
          data: supplierIds.map((supplierId) => ({ partId: id, supplierId })),
        });
      }
    }

    return tx.part.update({
      where: { id },
      data: {
        ...rest,
        ...(datasheetUrl !== undefined
          ? { datasheetUrl: datasheetUrl || null }
          : {}),
        ...(userManualUrl !== undefined
          ? { userManualUrl: userManualUrl || null }
          : {}),
        ...(specSheetUrl !== undefined
          ? { specSheetUrl: specSheetUrl || null }
          : {}),
        ...(regNo !== undefined ? { registrationNumber: regNo } : {}),
        ...(qplReference !== undefined
          ? { qplReference: qplReference || null }
          : {}),
        isUnverified: verification.isUnverified,
      },
      include: partDetailInclude,
    });
  });
}

export async function deletePart(id: string) {
  return prisma.part.delete({
    where: { id },
    include: partDetailInclude,
  });
}

export type PartListFilters = {
  q?: string;
  category?: string;
  lifecycleStatus?: string;
  manufacturer?: string;
  supplierId?: string;
  qualificationLevel?: string;
  isUnverified?: boolean;
  tempMin?: number;
  tempMax?: number;
  tidMin?: number;
  sort?: string;
  order?: "asc" | "desc";
};

export function buildPartWhere(
  filters: PartListFilters,
): Prisma.PartWhereInput {
  const and: Prisma.PartWhereInput[] = [];

  if (filters.q) {
    and.push({
      OR: [
        { partNumber: { contains: filters.q, mode: "insensitive" } },
        { manufacturer: { contains: filters.q, mode: "insensitive" } },
        { description: { contains: filters.q, mode: "insensitive" } },
      ],
    });
  }

  if (filters.category) {
    and.push({
      category: filters.category as Prisma.PartWhereInput["category"],
    });
  }
  if (filters.lifecycleStatus) {
    and.push({
      lifecycleStatus:
        filters.lifecycleStatus as Prisma.PartWhereInput["lifecycleStatus"],
    });
  }
  if (filters.manufacturer) {
    and.push({
      manufacturer: { contains: filters.manufacturer, mode: "insensitive" },
    });
  }
  if (filters.supplierId) {
    and.push({ suppliers: { some: { supplierId: filters.supplierId } } });
  }
  if (filters.isUnverified !== undefined) {
    and.push({ isUnverified: filters.isUnverified });
  }

  const qual: Prisma.SpaceQualificationWhereInput = {};
  if (filters.qualificationLevel) {
    qual.qualificationLevel =
      filters.qualificationLevel as Prisma.SpaceQualificationWhereInput["qualificationLevel"];
  }
  if (filters.tidMin !== undefined) {
    qual.radiationTidKrad = { gte: filters.tidMin };
  }
  if (filters.tempMin !== undefined || filters.tempMax !== undefined) {
    if (filters.tempMin !== undefined) {
      qual.operatingTempMin = { lte: filters.tempMin };
    }
    if (filters.tempMax !== undefined) {
      qual.operatingTempMax = { gte: filters.tempMax };
    }
  }

  if (Object.keys(qual).length > 0) {
    and.push({ spaceQualification: qual });
  }

  return and.length ? { AND: and } : {};
}

export function buildPartOrderBy(
  sort?: string,
  order: "asc" | "desc" = "desc",
): Prisma.PartOrderByWithRelationInput {
  switch (sort) {
    case "partNumber":
      return { partNumber: order };
    case "manufacturer":
      return { manufacturer: order };
    case "createdAt":
      return { createdAt: order };
    case "qualificationLevel":
      return { spaceQualification: { qualificationLevel: order } };
    case "lifecycleStatus":
      return { lifecycleStatus: order };
    default:
      return { updatedAt: order };
  }
}
