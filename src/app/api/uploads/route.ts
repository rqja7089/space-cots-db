import { randomUUID } from "node:crypto";
import { handleApiError, jsonCreated, jsonError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { createStorageDriver } from "@/lib/storage";

export const maxDuration = 30;

/** Upload a PDF (or general file) and return a stored URL. */
export async function POST(request: Request) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const form = await request.formData();
    const file = form.get("file");
    const folder = String(form.get("folder") ?? "uploads").replace(
      /[^\w\-]/g,
      "",
    );

    if (!(file instanceof File)) {
      return jsonError('Multipart field "file" is required', 400);
    }

    const name = file.name.toLowerCase();
    const type = (file.type || "").toLowerCase();
    const isPdf =
      name.endsWith(".pdf") || type === "application/pdf" || type.includes("pdf");
    if (!isPdf) {
      return jsonError("PDF 파일만 업로드할 수 있습니다.", 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = file.name.replace(/[^\w.\-()+ ]/g, "_");
    const key = `${folder || "uploads"}/${randomUUID()}-${safeName}`;
    const storage = createStorageDriver();
    const stored = await storage.upload(key, buffer, "application/pdf");

    return jsonCreated({
      url: stored.url,
      key: stored.key,
      fileName: file.name,
      contentType: stored.contentType,
      sizeBytes: stored.size,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
