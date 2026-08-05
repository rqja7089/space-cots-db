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
import {
  convertWordToPdf,
  isPdfFile,
  isWordFile,
} from "@/lib/convert-api";
import { prisma } from "@/lib/db";
import { paginated, parsePagination } from "@/lib/pagination";
import { createStorageDriver } from "@/lib/storage";
import { partCategorySchema } from "@/lib/validators/parts";

export const maxDuration = 60;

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
    const partCategory = searchParams.get("partCategory") ?? undefined;

    const where: {
      docType?: "VERIFICATION_PROCEDURE" | "VERIFICATION_PROCESS" | "OTHER";
      partCategory?:
        | "RESISTOR"
        | "CAPACITOR"
        | "INDUCTOR"
        | "DIODE"
        | "TRANSISTOR"
        | "IC"
        | "CONNECTOR"
        | "POWER"
        | "SENSOR"
        | "RF"
        | "OTHER";
    } = {};

    if (docType) {
      where.docType = docType as
        | "VERIFICATION_PROCEDURE"
        | "VERIFICATION_PROCESS"
        | "OTHER";
    }
    if (partCategory) {
      where.partCategory = partCategorySchema.parse(partCategory);
    }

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
    const partCategoryRaw = String(form.get("partCategory") ?? "").trim();

    if (!(file instanceof File)) {
      return jsonError('Multipart field "file" is required', 400);
    }
    if (!title) return jsonError("title is required", 400);

    const docType = docTypeSchema.parse(docTypeRaw);

    let partCategory:
      | z.infer<typeof partCategorySchema>
      | null = null;
    if (docType === "VERIFICATION_PROCEDURE") {
      if (!partCategoryRaw) {
        return jsonError("검증 절차서는 부품 종류(partCategory)가 필요합니다.", 400);
      }
      partCategory = partCategorySchema.parse(partCategoryRaw);
    } else if (partCategoryRaw) {
      partCategory = partCategorySchema.parse(partCategoryRaw);
    }

    const originalBuffer = Buffer.from(await file.arrayBuffer());
    const originalName = file.name.replace(/[^\w.\-()+ ]/g, "_");
    const storage = createStorageDriver();

    let previewBuffer: Buffer = originalBuffer;
    let previewName = originalName;
    let previewContentType = file.type || "application/octet-stream";
    let originalMeta: {
      originalFileName: string;
      originalFileKey: string;
      originalFileUrl: string;
    } | null = null;

    if (isWordFile(file.name, file.type)) {
      const converted = await convertWordToPdf(originalBuffer, originalName);
      const originalKey = `documents/${docType.toLowerCase()}/original/${randomUUID()}-${originalName}`;
      const originalStored = await storage.upload(
        originalKey,
        originalBuffer,
        file.type || "application/octet-stream",
      );
      originalMeta = {
        originalFileName: file.name,
        originalFileKey: originalStored.key,
        originalFileUrl: originalStored.url,
      };
      previewBuffer = Buffer.from(converted.buffer);
      previewName = converted.fileName;
      previewContentType = "application/pdf";
    } else if (!isPdfFile(file.name, file.type)) {
      return jsonError(
        "미리보기를 위해 PDF 또는 Word(.doc/.docx) 파일만 업로드할 수 있습니다.",
        400,
      );
    } else {
      previewContentType = "application/pdf";
    }

    const key = `documents/${docType.toLowerCase()}/${randomUUID()}-${previewName}`;
    const stored = await storage.upload(key, previewBuffer, previewContentType);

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
        partCategory,
        description,
        version,
        fileName: previewName,
        fileKey: stored.key,
        fileUrl: stored.url,
        contentType: stored.contentType,
        sizeBytes: stored.size,
        originalFileName: originalMeta?.originalFileName ?? null,
        originalFileKey: originalMeta?.originalFileKey ?? null,
        originalFileUrl: originalMeta?.originalFileUrl ?? null,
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
