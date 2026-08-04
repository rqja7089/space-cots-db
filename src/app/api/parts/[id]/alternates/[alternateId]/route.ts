import { headers } from "next/headers";
import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { writeAuditLog } from "@/lib/audit";
import { clientIpFromHeaders, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ id: string; alternateId: string }> };

export async function DELETE(_request: Request, { params }: Params) {
  try {
    const auth = await requireUser(["ADMIN"]);
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id: partId, alternateId } = await params;
    const before = await prisma.alternate.findFirst({
      where: { id: alternateId, partId },
    });
    if (!before) return jsonError("Alternate mapping not found", 404);

    await prisma.alternate.delete({ where: { id: alternateId } });
    const h = await headers();
    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "Alternate",
      entityId: alternateId,
      action: "DELETE",
      before,
      ipAddress: clientIpFromHeaders(h),
    });

    return jsonOk({ id: alternateId, deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
