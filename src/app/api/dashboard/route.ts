import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const [
      totalParts,
      unverifiedCount,
      nrndCount,
      obsoleteCount,
      byQualification,
      byCategory,
      recentParts,
      recentAudits,
    ] = await Promise.all([
      prisma.part.count(),
      prisma.part.count({ where: { isUnverified: true } }),
      prisma.part.count({ where: { lifecycleStatus: "NRND" } }),
      prisma.part.count({ where: { lifecycleStatus: "OBSOLETE" } }),
      prisma.spaceQualification.groupBy({
        by: ["qualificationLevel"],
        _count: { _all: true },
      }),
      prisma.part.groupBy({
        by: ["category"],
        _count: { _all: true },
      }),
      prisma.part.findMany({
        take: 10,
        orderBy: { updatedAt: "desc" },
        include: {
          spaceQualification: {
            select: { qualificationLevel: true, radiationTidKrad: true },
          },
        },
      }),
      prisma.auditLog.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, email: true, name: true } },
        },
      }),
    ]);

    return jsonOk({
      totals: {
        parts: totalParts,
        unverified: unverifiedCount,
        nrnd: nrndCount,
        obsolete: obsoleteCount,
      },
      byQualification: byQualification.map((row) => ({
        level: row.qualificationLevel,
        count: row._count._all,
      })),
      byCategory: byCategory.map((row) => ({
        category: row.category,
        count: row._count._all,
      })),
      recentParts,
      recentAudits,
      alerts: {
        eolImminent: nrndCount,
        unverified: unverifiedCount,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
