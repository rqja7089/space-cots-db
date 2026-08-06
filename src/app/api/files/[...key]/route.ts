import { readFile } from "node:fs/promises";
import path from "node:path";
import { handleApiError, jsonError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { createStorageDriver } from "@/lib/storage";

type Params = { params: Promise<{ key: string[] }> };

function contentTypeFor(filePath: string) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".pdf") return "application/pdf";
  if (ext === ".docx") {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (ext === ".doc") return "application/msword";
  if (ext === ".xlsx") {
    return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  }
  return "application/octet-stream";
}

export async function GET(_request: Request, { params }: Params) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { key: parts } = await params;
    const key = parts.join("/");
    const driver = (process.env.STORAGE_DRIVER ?? "local").toLowerCase();

    if (driver === "blob" || driver === "vercel-blob") {
      const storage = createStorageDriver();
      try {
        const url = await storage.getSignedUrl(key);
        return Response.redirect(url, 302);
      } catch {
        return jsonError("File not found", 404);
      }
    }

    const root = path.resolve(process.env.STORAGE_LOCAL_PATH ?? "./uploads");
    const full = path.resolve(root, key);
    if (!full.startsWith(root)) return jsonError("Invalid path", 400);

    let data: Buffer;
    try {
      data = await readFile(full);
    } catch {
      return jsonError("File not found", 404);
    }

    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": contentTypeFor(full),
        "Content-Disposition": `inline; filename="${path.basename(full)}"`,
        "Content-Length": String(data.byteLength),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
