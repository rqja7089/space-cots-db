import { readFile } from "node:fs/promises";
import path from "node:path";
import { handleApiError, jsonError } from "@/lib/api";
import { requireUser } from "@/lib/auth";

type Params = { params: Promise<{ key: string[] }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { key: parts } = await params;
    const key = parts.join("/");
    const root = path.resolve(process.env.STORAGE_LOCAL_PATH ?? "./uploads");
    const full = path.resolve(root, key);
    if (!full.startsWith(root)) return jsonError("Invalid path", 400);

    let data: Buffer;
    try {
      data = await readFile(full);
    } catch {
      return jsonError("File not found", 404);
    }

    const ext = path.extname(full).toLowerCase();
    const type =
      ext === ".pdf"
        ? "application/pdf"
        : ext === ".docx"
          ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          : ext === ".doc"
            ? "application/msword"
            : ext === ".xlsx"
              ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              : "application/octet-stream";

    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": type,
        "Content-Disposition": `inline; filename="${path.basename(full)}"`,
        "Content-Length": String(data.byteLength),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
