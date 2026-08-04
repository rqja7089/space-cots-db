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
import { testReportInputSchema } from "@/lib/validators/parts";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id: partId } = await params;
    const items = await prisma.testReport.findMany({
      where: { partId },
      orderBy: { testDate: "desc" },
    });
    return jsonOk({ items });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request, { params }: Params) {
  try {
    const auth = await requireUser(["ADMIN"]);
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id: partId } = await params;
    const part = await prisma.part.findUnique({ where: { id: partId } });
    if (!part) return jsonError("Part not found", 404);

    const parsed = testReportInputSchema.parse(await request.json());
    const item = await prisma.testReport.create({
      data: {
        partId,
        ...parsed,
        reportFileUrl: parsed.reportFileUrl || null,
      },
    });

    const h = await headers();
    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "TestReport",
      entityId: item.id,
      action: "CREATE",
      after: item,
      ipAddress: clientIpFromHeaders(h),
    });

    return jsonCreated(item);
  } catch (error) {
    return handleApiError(error);
  }
}
