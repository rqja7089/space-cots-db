import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { paginated, parsePagination } from "@/lib/pagination";
import { partListInclude } from "@/lib/services/parts";

/** Parts listed on ESA and/or JAXA QPL */
export async function GET(request: Request) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { searchParams } = new URL(request.url);
    const pagination = parsePagination(searchParams);
    const source = searchParams.get("source"); // ESA | JAXA | ALL
    const q = searchParams.get("q")?.trim() || undefined;

    const qplFilter =
      source === "ESA"
        ? { esaQplListed: true }
        : source === "JAXA"
          ? { jaxaQplListed: true }
          : { OR: [{ esaQplListed: true }, { jaxaQplListed: true }] };

    const where = {
      AND: [
        qplFilter,
        ...(q
          ? [
              {
                OR: [
                  { partNumber: { contains: q, mode: "insensitive" as const } },
                  {
                    manufacturer: { contains: q, mode: "insensitive" as const },
                  },
                  {
                    qplReference: { contains: q, mode: "insensitive" as const },
                  },
                  {
                    registrationNumber: {
                      contains: q,
                      mode: "insensitive" as const,
                    },
                  },
                  {
                    partGrade: { contains: q, mode: "insensitive" as const },
                  },
                ],
              },
            ]
          : []),
      ],
    };

    const [items, total] = await Promise.all([
      prisma.part.findMany({
        where,
        include: partListInclude,
        orderBy: { partNumber: "asc" },
        skip: pagination.skip,
        take: pagination.take,
      }),
      prisma.part.count({ where }),
    ]);

    return jsonOk(paginated(items, total, pagination));
  } catch (error) {
    return handleApiError(error);
  }
}
