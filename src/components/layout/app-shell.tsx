"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { useTheme } from "@/components/providers/theme-provider";
import { Button } from "@/components/ui";
import { cn } from "@/lib/labels";

type NavItem = { href: string; label: string; adminOnly?: boolean };
type NavSection = { title: string; items: NavItem[] };

const SECTIONS: NavSection[] = [
  {
    title: "Qualified Parts",
    items: [
      { href: "/parts", label: "Qualified parts list" },
      { href: "/parts/register", label: "부품 등록" },
      { href: "/qpl", label: "JAXA / ESA QPL List" },
      { href: "/documents", label: "Verification documents" },
    ],
  },
  {
    title: "Tools",
    items: [
      { href: "/compare", label: "Part compare" },
      { href: "/admin", label: "Data administration", adminOnly: true },
    ],
  },
  {
    title: "Information",
    items: [{ href: "/about", label: "About / Disclaimer" }],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout, isAdmin } = useAuth();
  const { theme, toggle } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(true);

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-[#00264d] bg-[#003366] text-white">
        <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-4 py-2.5 sm:px-6">
          <button
            type="button"
            className="rounded px-2 py-1 text-xs hover:bg-white/10 lg:hidden"
            onClick={() => setMobileOpen((v) => !v)}
          >
            Menu
          </button>
          <Link href="/parts" className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-2">
            <span className="font-display text-lg font-semibold tracking-tight">
              Space COTS
            </span>
            <span className="truncate text-[11px] text-white/70">
              EEE COTS(Commercial-Off-The Shelf) Parts Database
            </span>
          </Link>
          <nav className="ml-4 hidden items-center gap-3 text-sm md:flex">
            <Link href="/about" className="text-white/80 hover:text-white">
              About
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="text-white/80 hover:bg-white/10 hover:text-white"
              onClick={toggle}
              type="button"
            >
              {theme === "dark" ? "Light" : "Dark"}
            </Button>
            {user ? (
              <>
                <span className="hidden text-xs text-white/70 sm:inline">
                  {user.email}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white/10"
                  onClick={logout}
                >
                  Logout
                </Button>
              </>
            ) : (
              <Link href="/login" className="text-sm hover:underline">
                Login
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1400px] pb-24">
        <aside
          className={cn(
            "hidden shrink-0 border-r border-border bg-surface lg:block",
            desktopOpen ? "w-64" : "w-10",
          )}
        >
          <div className="sticky top-[45px] max-h-[calc(100vh-45px)] overflow-y-auto p-2">
            <button
              type="button"
              className="mb-2 w-full rounded border border-border px-2 py-1.5 text-left text-[11px] text-muted hover:bg-surface-2"
              onClick={() => setDesktopOpen((v) => !v)}
            >
              {desktopOpen ? "Menu (Hide)" : "»"}
            </button>
            {desktopOpen ? (
              <SideNav pathname={pathname} isAdmin={isAdmin} />
            ) : null}
          </div>
        </aside>

        {mobileOpen ? (
          <div className="fixed inset-x-0 top-[45px] z-30 max-h-[70vh] overflow-y-auto border-b border-border bg-surface p-3 shadow-lg lg:hidden">
            <SideNav
              pathname={pathname}
              isAdmin={isAdmin}
              onNavigate={() => setMobileOpen(false)}
            />
          </div>
        ) : null}

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>

      {/* KTL brand mark — bottom right */}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50">
        <img
          src="/brand/ktl-logo.png"
          alt="한국산업기술시험원 Korea Testing Laboratory"
          className="h-10 w-auto bg-transparent sm:h-12"
          style={{ background: "transparent" }}
        />
      </div>
    </div>
  );
}

function SideNav({
  pathname,
  isAdmin,
  onNavigate,
}: {
  pathname: string;
  isAdmin: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav className="space-y-4 text-sm">
      {SECTIONS.map((section) => {
        const items = section.items.filter((i) => !i.adminOnly || isAdmin);
        if (!items.length) return null;
        return (
          <div key={section.title}>
            <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
              {section.title}
            </p>
            <ul className="space-y-0.5">
              {items.map((item) => {
                const active =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className={cn(
                        "block rounded px-2 py-1.5 transition",
                        active
                          ? "bg-[#003366]/10 font-medium text-[#003366] dark:bg-accent/15 dark:text-accent"
                          : "text-foreground/80 hover:bg-surface-2",
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
