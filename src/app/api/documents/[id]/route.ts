import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { writeAuditLog } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createStorageDriver } from "@/lib/storage";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, { params }: Params) {
  try {
    const auth = await requireUser(["ADMIN"]);
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id } = await params;
    const before = await prisma.document.findUnique({ where: { id } });
    if (!before) return jsonError("Document not found", 404);

    const storage = createStorageDriver();
    await storage.delete(before.fileKey);
    await prisma.document.delete({ where: { id } });

    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "Document",
      entityId: id,
      action: "DELETE",
      before,
    });

    return jsonOk({ id, deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
