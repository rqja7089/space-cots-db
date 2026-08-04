import { headers } from "next/headers";
import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { writeAuditLog } from "@/lib/audit";
import { clientIpFromHeaders, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { supplierInputSchema } from "@/lib/validators/parts";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id } = await params;
    const supplier = await prisma.supplier.findUnique({
      where: { id },
      include: {
        parts: {
          include: {
            part: {
              select: {
                id: true,
                partNumber: true,
                manufacturer: true,
                category: true,
                lifecycleStatus: true,
              },
            },
          },
        },
      },
    });
    if (!supplier) return jsonError("Supplier not found", 404);
    return jsonOk(supplier);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const auth = await requireUser(["ADMIN"]);
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id } = await params;
    const before = await prisma.supplier.findUnique({ where: { id } });
    if (!before) return jsonError("Supplier not found", 404);

    const body = supplierInputSchema.partial().parse(await request.json());
    const supplier = await prisma.supplier.update({
      where: { id },
      data: body,
    });

    const h = await headers();
    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "Supplier",
      entityId: id,
      action: "UPDATE",
      before,
      after: supplier,
      ipAddress: clientIpFromHeaders(h),
    });

    return jsonOk(supplier);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    const auth = await requireUser(["ADMIN"]);
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id } = await params;
    const before = await prisma.supplier.findUnique({ where: { id } });
    if (!before) return jsonError("Supplier not found", 404);

    await prisma.supplier.delete({ where: { id } });
    const h = await headers();
    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "Supplier",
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
