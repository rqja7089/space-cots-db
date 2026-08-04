import { headers } from "next/headers";
import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { writeAuditLog } from "@/lib/audit";
import { clientIpFromHeaders, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { testReportInputSchema } from "@/lib/validators/parts";

type Params = { params: Promise<{ id: string; reportId: string }> };

export async function PATCH(request: Request, { params }: Params) {
  try {
    const auth = await requireUser(["ADMIN"]);
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id: partId, reportId } = await params;
    const before = await prisma.testReport.findFirst({
      where: { id: reportId, partId },
    });
    if (!before) return jsonError("Test report not found", 404);

    const parsed = testReportInputSchema.partial().parse(await request.json());
    const item = await prisma.testReport.update({
      where: { id: reportId },
      data: {
        ...parsed,
        ...(parsed.reportFileUrl !== undefined
          ? { reportFileUrl: parsed.reportFileUrl || null }
          : {}),
      },
    });

    const h = await headers();
    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "TestReport",
      entityId: reportId,
      action: "UPDATE",
      before,
      after: item,
      ipAddress: clientIpFromHeaders(h),
    });

    return jsonOk(item);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    const auth = await requireUser(["ADMIN"]);
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id: partId, reportId } = await params;
    const before = await prisma.testReport.findFirst({
      where: { id: reportId, partId },
    });
    if (!before) return jsonError("Test report not found", 404);

    await prisma.testReport.delete({ where: { id: reportId } });
    const h = await headers();
    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "TestReport",
      entityId: reportId,
      action: "DELETE",
      before,
      ipAddress: clientIpFromHeaders(h),
    });

    return jsonOk({ id: reportId, deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
