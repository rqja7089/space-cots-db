import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { paginated, parsePagination } from "@/lib/pagination";

export async function GET(request: Request) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { searchParams } = new URL(request.url);
    const pagination = parsePagination(searchParams);
    const agency = searchParams.get("agency") ?? undefined;
    const q = searchParams.get("q")?.trim() || undefined;

    const where = {
      ...(agency
        ? { agency: agency as "ESA" | "JAXA" | "NASA" | "KARI" | "OTHER" }
        : {}),
      ...(q
        ? {
            OR: [
              { missionName: { contains: q, mode: "insensitive" as const } },
              {
                part: {
                  OR: [
                    {
                      partNumber: { contains: q, mode: "insensitive" as const },
                    },
                    {
                      manufacturer: {
                        contains: q,
                        mode: "insensitive" as const,
                      },
                    },
                  ],
                },
              },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.heritage.findMany({
        where,
        include: {
          part: {
            select: {
              id: true,
              partNumber: true,
              manufacturer: true,
              category: true,
            },
          },
        },
        orderBy: { launchDate: "desc" },
        skip: pagination.skip,
        take: pagination.take,
      }),
      prisma.heritage.count({ where }),
    ]);

    return jsonOk(paginated(items, total, pagination));
  } catch (error) {
    return handleApiError(error);
  }
}
