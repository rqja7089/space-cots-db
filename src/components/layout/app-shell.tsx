"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { useTheme } from "@/components/providers/theme-provider";
import { Button } from "@/components/ui";
import { cn } from "@/lib/labels";

const NAV = [
  { href: "/dashboard", label: "대시보드" },
  { href: "/parts", label: "부품 검색" },
  { href: "/compare", label: "비교" },
  { href: "/admin", label: "관리자", adminOnly: true },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout, isAdmin } = useAuth();
  const { theme, toggle } = useTheme();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_color-mix(in_oklab,var(--accent)_12%,transparent),_transparent_55%)]" />
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
          <Link href="/dashboard" className="shrink-0">
            <div className="font-display text-lg font-semibold tracking-tight">
              Space COTS
            </div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted">
              Qualification DB
            </div>
          </Link>

          <nav className="ml-2 hidden items-center gap-1 md:flex">
            {NAV.filter((item) => !item.adminOnly || isAdmin).map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm transition",
                    active
                      ? "bg-surface-2 text-foreground"
                      : "text-muted hover:bg-surface-2 hover:text-foreground",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={toggle} type="button">
              {theme === "dark" ? "라이트" : "다크"}
            </Button>
            {user ? (
              <>
                <span className="hidden text-xs text-muted sm:inline">
                  {user.email} · {user.role}
                </span>
                <Button variant="secondary" size="sm" onClick={logout}>
                  로그아웃
                </Button>
              </>
            ) : (
              <Link href="/login">
                <Button variant="secondary" size="sm">
                  로그인
                </Button>
              </Link>
            )}
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto border-t border-border px-4 py-2 md:hidden">
          {NAV.filter((item) => !item.adminOnly || isAdmin).map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "whitespace-nowrap rounded-md px-3 py-1.5 text-sm",
                  active
                    ? "bg-surface-2 text-foreground"
                    : "text-muted hover:bg-surface-2",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
