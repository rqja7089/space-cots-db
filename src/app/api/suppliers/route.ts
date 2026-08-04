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
import { supplierInputSchema } from "@/lib/validators/parts";

export async function GET(request: Request) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { searchParams } = new URL(request.url);
    const pagination = parsePagination(searchParams);
    const q = searchParams.get("q") ?? undefined;

    const where = q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { country: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {};

    const [items, total] = await Promise.all([
      prisma.supplier.findMany({
        where,
        include: { _count: { select: { parts: true } } },
        orderBy: { name: "asc" },
        skip: pagination.skip,
        take: pagination.take,
      }),
      prisma.supplier.count({ where }),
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

    const body = supplierInputSchema.parse(await request.json());
    const supplier = await prisma.supplier.create({ data: body });

    const h = await headers();
    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "Supplier",
      entityId: supplier.id,
      action: "CREATE",
      after: supplier,
      ipAddress: clientIpFromHeaders(h),
    });

    return jsonCreated(supplier);
  } catch (error) {
    return handleApiError(error);
  }
}
