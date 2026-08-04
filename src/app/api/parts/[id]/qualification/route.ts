import { headers } from "next/headers";
import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { writeAuditLog } from "@/lib/audit";
import { clientIpFromHeaders, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  deriveVerification,
  spaceQualificationInputSchema,
} from "@/lib/validators/parts";

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  try {
    const auth = await requireUser(["ADMIN"]);
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id: partId } = await params;
    const part = await prisma.part.findUnique({ where: { id: partId } });
    if (!part) return jsonError("Part not found", 404);

    const body = spaceQualificationInputSchema.parse(await request.json());
    const verification = deriveVerification(body);

    const before = await prisma.spaceQualification.findUnique({
      where: { partId },
    });

    const qual = await prisma.$transaction(async (tx) => {
      const updated = await tx.spaceQualification.upsert({
        where: { partId },
        create: {
          partId,
          ...body,
          qualificationLevel:
            body.qualificationLevel ??
            (verification.qualificationLevel as
              | "GRADE_1"
              | "GRADE_2"
              | "GRADE_3"
              | "CUSTOM"
              | "UNVERIFIED"),
        },
        update: {
          ...body,
          qualificationLevel:
            body.qualificationLevel ??
            (verification.qualificationLevel as
              | "GRADE_1"
              | "GRADE_2"
              | "GRADE_3"
              | "CUSTOM"
              | "UNVERIFIED"),
        },
      });

      await tx.part.update({
        where: { id: partId },
        data: { isUnverified: verification.isUnverified },
      });

      return updated;
    });

    const h = await headers();
    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "SpaceQualification",
      entityId: qual.id,
      action: before ? "UPDATE" : "CREATE",
      before,
      after: qual,
      ipAddress: clientIpFromHeaders(h),
    });

    return jsonOk(qual);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(_request: Request, { params }: Params) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id: partId } = await params;
    const qual = await prisma.spaceQualification.findUnique({
      where: { partId },
    });
    if (!qual) return jsonError("Space qualification not found", 404);
    return jsonOk(qual);
  } catch (error) {
    return handleApiError(error);
  }
}
