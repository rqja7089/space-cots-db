import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import {
  handleApiError,
  jsonCreated,
  jsonError,
  jsonOk,
} from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { paginated, parsePagination } from "@/lib/pagination";

const createApprovalSchema = z.object({
  partId: z.string().cuid().optional().nullable(),
  action: z.enum(["CREATE", "UPDATE", "DELETE", "IMPORT"]),
  payload: z.unknown().optional(),
});

export async function GET(request: Request) {
  try {
    const auth = await requireUser(["ADMIN"]);
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { searchParams } = new URL(request.url);
    const pagination = parsePagination(searchParams);
    const status = searchParams.get("status") ?? undefined;

    const where = status
      ? { status: status as "PENDING" | "APPROVED" | "REJECTED" }
      : {};

    const [items, total] = await Promise.all([
      prisma.approvalRequest.findMany({
        where,
        include: {
          part: {
            select: { id: true, partNumber: true, manufacturer: true },
          },
          requestedBy: {
            select: { id: true, email: true, name: true },
          },
          reviewedBy: {
            select: { id: true, email: true, name: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: pagination.skip,
        take: pagination.take,
      }),
      prisma.approvalRequest.count({ where }),
    ]);

    return jsonOk(paginated(items, total, pagination));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const body = createApprovalSchema.parse(await request.json());

    // Dev bypass users are not real DB users — fall back to first admin
    let requestedById = auth.user.id;
    if (auth.user.id.startsWith("dev-")) {
      const admin = await prisma.user.findFirst({
        where: { role: "ADMIN" },
        orderBy: { createdAt: "asc" },
      });
      if (!admin) return jsonError("No admin user for approval request", 400);
      requestedById = admin.id;
    }

    const item = await prisma.approvalRequest.create({
      data: {
        partId: body.partId ?? null,
        action: body.action,
        payload:
          body.payload === undefined
            ? undefined
            : (body.payload as Prisma.InputJsonValue),
        requestedById,
      },
    });

    return jsonCreated(item);
  } catch (error) {
    return handleApiError(error);
  }
}
