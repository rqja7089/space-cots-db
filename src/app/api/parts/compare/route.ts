import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { partDetailInclude } from "@/lib/services/parts";

/** Compare 2–4 parts side by side: GET /api/parts/compare?ids=a,b,c */
export async function GET(request: Request) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return jsonError(auth.error, auth.status);

    const { searchParams } = new URL(request.url);
    const ids = (searchParams.get("ids") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (ids.length < 2 || ids.length > 4) {
      return jsonError("Provide 2 to 4 part ids via ?ids=id1,id2,...", 400);
    }

    const parts = await prisma.part.findMany({
      where: { id: { in: ids } },
      include: partDetailInclude,
    });

    if (parts.length !== ids.length) {
      const found = new Set(parts.map((p) => p.id));
      const missing = ids.filter((id) => !found.has(id));
      return jsonError(`Parts not found: ${missing.join(", ")}`, 404);
    }

    // Preserve requested order
    const ordered = ids.map((id) => parts.find((p) => p.id === id)!);
    return jsonOk({ items: ordered });
  } catch (error) {
    return handleApiError(error);
  }
}
