/**
 * Lightweight auth helpers for API routes.
 * Prefer X-User-* headers from the logged-in client.
 * Fall back to DEV_AUTH_BYPASS for local API testing without a session.
 */

import type { Role } from "@/generated/prisma/client";
import { headers } from "next/headers";

export type AuthUser = {
  id: string;
  email: string;
  role: Role;
};

export async function getRequestUser(): Promise<AuthUser | null> {
  const h = await headers();
  const role = h.get("x-user-role") as Role | null;
  const id = h.get("x-user-id");
  const email = h.get("x-user-email");

  if (role && id && email && (role === "ADMIN" || role === "VIEWER")) {
    return { id, email, role };
  }

  if (process.env.DEV_AUTH_BYPASS === "true") {
    return {
      id: process.env.DEV_AUTH_USER_ID ?? "dev-admin",
      email: process.env.DEV_AUTH_EMAIL ?? "admin@space-cots.local",
      role: (process.env.DEV_AUTH_ROLE as Role) ?? "ADMIN",
    };
  }

  return null;
}

export async function requireUser(
  roles?: Role[],
): Promise<{ user: AuthUser } | { error: string; status: number }> {
  const user = await getRequestUser();
  if (!user) {
    return { error: "Unauthorized", status: 401 };
  }
  if (roles && !roles.includes(user.role)) {
    return { error: "Forbidden — admin role required", status: 403 };
  }
  return { user };
}

export function clientIpFromHeaders(h: Headers): string | null {
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    null
  );
}
