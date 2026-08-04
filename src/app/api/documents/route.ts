import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  handleApiError,
  jsonCreated,
  jsonError,
  jsonOk,
} from "@/lib/api";
import { writeAuditLog } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { paginated, parsePagination } from "@/lib/pagination";
import { createStorageDriver } from "@/lib/storage";

const docTypeSchema = z.enum([
  "VERIFICATION_PROCEDURE",
  "VERIFICATION_PROCESS",
  "OTHER",
]);

export async function GET(request: Request) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { searchParams } = new URL(request.url);
    const pagination = parsePagination(searchParams);
    const docType = searchParams.get("docType") ?? undefined;

    const where = docType
      ? {
          docType: docType as
            | "VERIFICATION_PROCEDURE"
            | "VERIFICATION_PROCESS"
            | "OTHER",
        }
      : {};

    const [items, total] = await Promise.all([
      prisma.document.findMany({
        where,
        include: {
          uploadedBy: { select: { id: true, email: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: pagination.skip,
        take: pagination.take,
      }),
      prisma.document.count({ where }),
    ]);

    return jsonOk(paginated(items, total, pagination));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireUser(["ADMIN"]);
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const form = await request.formData();
    const file = form.get("file");
    const title = String(form.get("title") ?? "").trim();
    const docTypeRaw = String(form.get("docType") ?? "");
    const description = String(form.get("description") ?? "").trim() || null;
    const version = String(form.get("version") ?? "").trim() || null;

    if (!(file instanceof File)) {
      return jsonError('Multipart field "file" is required', 400);
    }
    if (!title) return jsonError("title is required", 400);

    const docType = docTypeSchema.parse(docTypeRaw);
    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = file.name.replace(/[^\w.\-()+ ]/g, "_");
    const key = `documents/${docType.toLowerCase()}/${randomUUID()}-${safeName}`;

    const storage = createStorageDriver();
    const stored = await storage.upload(
      key,
      buffer,
      file.type || "application/octet-stream",
    );

    let uploadedById: string | null = auth.user.id;
    if (auth.user.id.startsWith("dev-")) {
      const admin = await prisma.user.findFirst({
        where: { role: "ADMIN" },
        orderBy: { createdAt: "asc" },
      });
      uploadedById = admin?.id ?? null;
    }

    const doc = await prisma.document.create({
      data: {
        title,
        docType,
        description,
        version,
        fileName: file.name,
        fileKey: stored.key,
        fileUrl: stored.url,
        contentType: stored.contentType,
        sizeBytes: stored.size,
        uploadedById,
      },
      include: {
        uploadedBy: { select: { id: true, email: true, name: true } },
      },
    });

    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "Document",
      entityId: doc.id,
      action: "CREATE",
      after: doc,
    });

    return jsonCreated(doc);
  } catch (error) {
    return handleApiError(error);
  }
}
