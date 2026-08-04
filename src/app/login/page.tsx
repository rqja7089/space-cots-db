"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { useTheme } from "@/components/providers/theme-provider";
import { Button, Input, Panel } from "@/components/ui";
import { ApiError } from "@/lib/client-api";

export default function LoginPage() {
  const { login, user, loading } = useAuth();
  const { theme, toggle } = useTheme();
  const router = useRouter();
  const [email, setEmail] = useState("admin@space-cots.local");
  const [password, setPassword] = useState("admin1234");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/parts");
  }, [loading, user, router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      await login(email, password);
      router.push("/parts");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "로그인 실패");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background px-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,_color-mix(in_oklab,var(--accent)_18%,transparent),_transparent_40%),radial-gradient(circle_at_80%_0%,_color-mix(in_oklab,var(--accent)_10%,transparent),_transparent_35%)]" />
      <div className="absolute right-4 top-4">
        <Button variant="ghost" size="sm" onClick={toggle} type="button">
          {theme === "dark" ? "라이트" : "다크"}
        </Button>
      </div>

      <Panel className="relative w-full max-w-md space-y-6 p-6 sm:p-8">
        <div>
          <p className="font-display text-2xl font-semibold tracking-tight">
            Space COTS
          </p>
          <p className="mt-1 text-sm text-muted">
            EEE COTS(Commercial-Off-The Shelf) Parts Database
          </p>
        </div>

        <form className="space-y-3" onSubmit={onSubmit}>
          <div>
            <label className="mb-1 block text-xs text-muted">이메일</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted">비밀번호</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <Button className="w-full" disabled={pending} type="submit">
            {pending ? "로그인 중…" : "로그인"}
          </Button>
        </form>

        <p className="text-xs text-muted">
          시드 계정: admin@space-cots.local / admin1234 · viewer@space-cots.local
          / viewer1234
        </p>
      </Panel>

      <div className="pointer-events-none fixed bottom-4 right-4">
        <img
          src="/brand/ktl-logo.png"
          alt="한국산업기술시험원 Korea Testing Laboratory"
          className="h-10 w-auto opacity-90 sm:h-12"
        />
      </div>
    </div>
  );
}
