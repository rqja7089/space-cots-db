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
import { alternateInputSchema } from "@/lib/validators/parts";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { id: partId } = await params;
    const items = await prisma.alternate.findMany({
      where: { partId },
      include: {
        alternatePart: {
          select: {
            id: true,
            partNumber: true,
            manufacturer: true,
            category: true,
            lifecycleStatus: true,
            isUnverified: true,
            spaceQualification: true,
          },
        },
      },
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
    const body = alternateInputSchema.parse(await request.json());

    if (body.alternatePartId === partId) {
      return jsonError("A part cannot be an alternate of itself", 400);
    }

    const [part, alternate] = await Promise.all([
      prisma.part.findUnique({ where: { id: partId } }),
      prisma.part.findUnique({ where: { id: body.alternatePartId } }),
    ]);
    if (!part) return jsonError("Part not found", 404);
    if (!alternate) return jsonError("Alternate part not found", 404);

    const item = await prisma.alternate.create({
      data: {
        partId,
        alternatePartId: body.alternatePartId,
        compatibilityNote: body.compatibilityNote ?? null,
      },
      include: { alternatePart: true },
    });

    const h = await headers();
    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "Alternate",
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
