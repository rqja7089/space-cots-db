import { headers } from "next/headers";
import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { writeAuditLog } from "@/lib/audit";
import { clientIpFromHeaders, requireUser } from "@/lib/auth";
import { importPartsFromBuffer } from "@/lib/excel/parts";

export async function POST(request: Request) {
  try {
    const auth = await requireUser(["ADMIN"]);
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const form = await request.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return jsonError('Multipart field "file" (xlsx) is required', 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await importPartsFromBuffer(buffer);

    const h = await headers();
    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "Part",
      action: "IMPORT",
      after: result,
      ipAddress: clientIpFromHeaders(h),
    });

    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}
