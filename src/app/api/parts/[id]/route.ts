import { headers } from "next/headers";
import {
  handleApiError,
  jsonError,
  jsonOk,
} from "@/lib/api";
import { writeAuditLog } from "@/lib/audit";
import { clientIpFromHeaders, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  deletePart,
  partDetailInclude,
  updatePart,
} from "@/lib/services/parts";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id } = await params;
    const part = await prisma.part.findUnique({
      where: { id },
      include: partDetailInclude,
    });

    if (!part) return jsonError("Part not found", 404);
    return jsonOk(part);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const auth = await requireUser(["ADMIN"]);
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id } = await params;
    const before = await prisma.part.findUnique({
      where: { id },
      include: partDetailInclude,
    });
    if (!before) return jsonError("Part not found", 404);

    const body = await request.json();
    const part = await updatePart(id, body);
    const h = await headers();

    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "Part",
      entityId: id,
      action: "UPDATE",
      before,
      after: part,
      ipAddress: clientIpFromHeaders(h),
    });

    return jsonOk(part);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    const auth = await requireUser(["ADMIN"]);
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id } = await params;
    const before = await prisma.part.findUnique({
      where: { id },
      include: partDetailInclude,
    });
    if (!before) return jsonError("Part not found", 404);

    await deletePart(id);
    const h = await headers();

    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "Part",
      entityId: id,
      action: "DELETE",
      before,
      ipAddress: clientIpFromHeaders(h),
    });

    return jsonOk({ id, deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
