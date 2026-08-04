import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { paginated, parsePagination } from "@/lib/pagination";
import type { Prisma } from "@/generated/prisma/client";

/**
 * ESA ESARAD-style flattened radiation / environmental test report list.
 */
export async function GET(request: Request) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { searchParams } = new URL(request.url);
    const pagination = parsePagination(searchParams, { pageSize: 20 });

    const q = searchParams.get("q")?.trim() || undefined;
    const partNumber = searchParams.get("partNumber")?.trim() || undefined;
    const manufacturer = searchParams.get("manufacturer")?.trim() || undefined;
    const testType = searchParams.get("testType")?.trim() || undefined;
    const category = searchParams.get("category")?.trim() || undefined;
    const screeningLevel =
      searchParams.get("screeningLevel")?.trim() || undefined;
    const resultSummary =
      searchParams.get("resultSummary")?.trim() || undefined;

    const and: Prisma.TestReportWhereInput[] = [];

    if (testType) {
      and.push({
        testType: testType as
          | "RADIATION"
          | "THERMAL_VACUUM"
          | "VIBRATION"
          | "SHOCK"
          | "EMI_EMC"
          | "LIFE"
          | "OTHER",
      });
    }
    if (resultSummary) {
      and.push({
        resultSummary: { contains: resultSummary, mode: "insensitive" },
      });
    }

    const partAnd: Prisma.PartWhereInput[] = [];
    if (partNumber) {
      partAnd.push({
        partNumber: { contains: partNumber, mode: "insensitive" },
      });
    }
    if (manufacturer) {
      partAnd.push({
        manufacturer: { contains: manufacturer, mode: "insensitive" },
      });
    }
    if (category) {
      partAnd.push({
        category: category as Prisma.PartWhereInput["category"],
      });
    }
    if (screeningLevel) {
      partAnd.push({
        spaceQualification: {
          screeningLevel: { contains: screeningLevel, mode: "insensitive" },
        },
      });
    }
    if (q) {
      and.push({
        OR: [
          { resultSummary: { contains: q, mode: "insensitive" } },
          {
            part: {
              OR: [
                { partNumber: { contains: q, mode: "insensitive" } },
                { manufacturer: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
              ],
            },
          },
        ],
      });
    }

    if (partAnd.length) {
      and.push({ part: { AND: partAnd } });
    }

    const where: Prisma.TestReportWhereInput = and.length ? { AND: and } : {};

    const [items, total] = await Promise.all([
      prisma.testReport.findMany({
        where,
        include: {
          part: {
            include: {
              spaceQualification: true,
            },
          },
        },
        orderBy: [{ testDate: "desc" }, { createdAt: "desc" }],
        skip: pagination.skip,
        take: pagination.take,
      }),
      prisma.testReport.count({ where }),
    ]);

    const rows = items.map((r) => ({
      id: r.id,
      partId: r.partId,
      partNumber: r.part.partNumber,
      manufacturer: r.part.manufacturer,
      category: r.part.category,
      description: r.part.description,
      reportFileUrl: r.reportFileUrl,
      testType: r.testType,
      testMethod: r.part.spaceQualification?.screeningLevel ?? null,
      qualificationLevel: r.part.spaceQualification?.qualificationLevel ?? null,
      radiationTidKrad: r.part.spaceQualification?.radiationTidKrad ?? null,
      radiationSeeStatus: r.part.spaceQualification?.radiationSeeStatus ?? null,
      resultSummary: r.resultSummary,
      testDate: r.testDate,
      lifecycleStatus: r.part.lifecycleStatus,
      isUnverified: r.part.isUnverified,
    }));

    return jsonOk(paginated(rows, total, pagination));
  } catch (error) {
    return handleApiError(error);
  }
}
