import { headers } from "next/headers";
import { handleApiError, jsonError } from "@/lib/api";
import { writeAuditLog } from "@/lib/audit";
import { clientIpFromHeaders, requireUser } from "@/lib/auth";
import { exportPartsToBuffer } from "@/lib/excel/parts";

export async function GET() {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const buffer = await exportPartsToBuffer();
    const h = await headers();
    await writeAuditLog({
      userId: auth.user.id.startsWith("dev-") ? null : auth.user.id,
      entityType: "Part",
      action: "EXPORT",
      ipAddress: clientIpFromHeaders(h),
    });

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="space-cots-parts.xlsx"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
