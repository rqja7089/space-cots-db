import { headers } from "next/headers";
import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { writeAuditLog } from "@/lib/audit";
import { clientIpFromHeaders, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createPart, updatePart, deletePart } from "@/lib/services/parts";
import { z } from "zod";

const reviewSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  reviewNote: z.string().max(2000).optional().nullable(),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  try {
    const auth = await requireUser(["ADMIN"]);
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id } = await params;
    const body = reviewSchema.parse(await request.json());

    const approval = await prisma.approvalRequest.findUnique({ where: { id } });
    if (!approval) return jsonError("Approval request not found", 404);
    if (approval.status !== "PENDING") {
      return jsonError("Already reviewed", 400);
    }

    let reviewedById = auth.user.id;
    if (auth.user.id.startsWith("dev-")) {
      const admin = await prisma.user.findFirst({
        where: { role: "ADMIN" },
        orderBy: { createdAt: "asc" },
      });
      if (!admin) return jsonError("No admin user", 400);
      reviewedById = admin.id;
    }

    let applied: unknown = null;

    if (body.status === "APPROVED" && approval.payload) {
      const payload = approval.payload as Record<string, unknown>;
      if (approval.action === "CREATE") {
        applied = await createPart(payload as never);
      } else if (approval.action === "UPDATE" && approval.partId) {
        applied = await updatePart(approval.partId, payload as never);
      } else if (approval.action === "DELETE" && approval.partId) {
        applied = await deletePart(approval.partId);
      }
    }

    const updated = await prisma.approvalRequest.update({
      where: { id },
      data: {
        status: body.status,
        reviewNote: body.reviewNote ?? null,
        reviewedById,
        reviewedAt: new Date(),
      },
      include: {
        part: true,
        requestedBy: { select: { email: true, name: true } },
        reviewedBy: { select: { email: true, name: true } },
      },
    });

    const h = await headers();
    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "ApprovalRequest",
      entityId: id,
      action: body.status,
      before: approval,
      after: { approval: updated, applied },
      ipAddress: clientIpFromHeaders(h),
    });

    return jsonOk(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
