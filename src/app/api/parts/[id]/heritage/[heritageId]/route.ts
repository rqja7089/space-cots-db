import { headers } from "next/headers";
import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { writeAuditLog } from "@/lib/audit";
import { clientIpFromHeaders, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { heritageInputSchema } from "@/lib/validators/parts";

type Params = { params: Promise<{ id: string; heritageId: string }> };

export async function PATCH(request: Request, { params }: Params) {
  try {
    const auth = await requireUser(["ADMIN"]);
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id: partId, heritageId } = await params;
    const before = await prisma.heritage.findFirst({
      where: { id: heritageId, partId },
    });
    if (!before) return jsonError("Heritage record not found", 404);

    const body = heritageInputSchema.partial().parse(await request.json());
    const item = await prisma.heritage.update({
      where: { id: heritageId },
      data: body,
    });

    const h = await headers();
    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "Heritage",
      entityId: heritageId,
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

    const { id: partId, heritageId } = await params;
    const before = await prisma.heritage.findFirst({
      where: { id: heritageId, partId },
    });
    if (!before) return jsonError("Heritage record not found", 404);

    await prisma.heritage.delete({ where: { id: heritageId } });
    const h = await headers();
    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "Heritage",
      entityId: heritageId,
      action: "DELETE",
      before,
      ipAddress: clientIpFromHeaders(h),
    });

    return jsonOk({ id: heritageId, deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
