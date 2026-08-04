import { headers } from "next/headers";
import {
  handleApiError,
  jsonCreated,
  jsonError,
  jsonOk,
} from "@/lib/api";
import { writeAuditLog } from "@/lib/audit";
import { clientIpFromHeaders, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { paginated, parsePagination } from "@/lib/pagination";
import {
  buildPartOrderBy,
  buildPartWhere,
  createPart,
  partListInclude,
} from "@/lib/services/parts";

export async function GET(request: Request) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { searchParams } = new URL(request.url);
    const pagination = parsePagination(searchParams);

    const isUnverifiedParam = searchParams.get("isUnverified");
    const where = buildPartWhere({
      q: searchParams.get("q") ?? undefined,
      category: searchParams.get("category") ?? undefined,
      lifecycleStatus: searchParams.get("lifecycleStatus") ?? undefined,
      manufacturer: searchParams.get("manufacturer") ?? undefined,
      supplierId: searchParams.get("supplierId") ?? undefined,
      qualificationLevel: searchParams.get("qualificationLevel") ?? undefined,
      isUnverified:
        isUnverifiedParam === null
          ? undefined
          : isUnverifiedParam === "true",
      tempMin: searchParams.get("tempMin")
        ? Number(searchParams.get("tempMin"))
        : undefined,
      tempMax: searchParams.get("tempMax")
        ? Number(searchParams.get("tempMax"))
        : undefined,
      tidMin: searchParams.get("tidMin")
        ? Number(searchParams.get("tidMin"))
        : undefined,
    });

    const orderBy = buildPartOrderBy(
      searchParams.get("sort") ?? undefined,
      (searchParams.get("order") as "asc" | "desc") ?? "desc",
    );

    const [items, total] = await Promise.all([
      prisma.part.findMany({
        where,
        include: partListInclude,
        orderBy,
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

export async function POST(request: Request) {
  try {
    const auth = await requireUser(["ADMIN"]);
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const body = await request.json();
    const part = await createPart(body);
    const h = await headers();

    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "Part",
      entityId: part.id,
      action: "CREATE",
      after: part,
      ipAddress: clientIpFromHeaders(h),
    });

    return jsonCreated(part);
  } catch (error) {
    return handleApiError(error);
  }
}
