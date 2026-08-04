import bcrypt from "bcryptjs";
import { z } from "zod";
import {
  handleApiError,
  jsonCreated,
  jsonError,
  jsonOk,
} from "@/lib/api";
import { prisma } from "@/lib/db";

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  name: z.string().min(1).max(120).optional(),
  /** Only honored when no users exist yet (bootstrap admin) */
  role: z.enum(["ADMIN", "VIEWER"]).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const url = new URL(request.url);
    const action = url.searchParams.get("action") ?? "login";
    const body = await request.json();

    if (action === "register") {
      const parsed = registerSchema.parse(body);
      const userCount = await prisma.user.count();

      const role =
        userCount === 0 ? (parsed.role ?? "ADMIN") : "VIEWER";

      if (userCount > 0 && parsed.role === "ADMIN") {
        return jsonError(
          "Admin registration is only allowed for the first user",
          403,
        );
      }

      const passwordHash = await bcrypt.hash(parsed.password, 12);
      const user = await prisma.user.create({
        data: {
          email: parsed.email.toLowerCase(),
          name: parsed.name,
          passwordHash,
          role,
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true,
        },
      });

      return jsonCreated(user);
    }

    const parsed = loginSchema.parse(body);
    const user = await prisma.user.findUnique({
      where: { email: parsed.email.toLowerCase() },
    });

    if (!user) return jsonError("Invalid email or password", 401);

    const ok = await bcrypt.compare(parsed.password, user.passwordHash);
    if (!ok) return jsonError("Invalid email or password", 401);

    // Session cookies via Auth.js arrive in frontend step.
    // For now return credentials for header-based API access.
    return jsonOk({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      headers: {
        "X-User-Id": user.id,
        "X-User-Email": user.email,
        "X-User-Role": user.role,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
