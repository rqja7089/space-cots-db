"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PartBadges } from "@/components/part-badges";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { apiFetch } from "@/lib/client-api";
import { formatDate, GRADE_LABELS, CATEGORY_LABELS } from "@/lib/labels";
import type { DashboardData } from "@/lib/types";

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<DashboardData>("/api/dashboard")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return <p className="text-danger">{error}</p>;
  }

  if (!data) {
    return <p className="text-sm text-muted">대시보드 로딩 중…</p>;
  }

  const stats = [
    { label: "전체 부품", value: data.totals.parts },
    { label: "미검증", value: data.totals.unverified, tone: "danger" as const },
    { label: "단종예정(NRND)", value: data.totals.nrnd, tone: "warn" as const },
    { label: "단종", value: data.totals.obsolete, tone: "danger" as const },
  ];

  return (
    <div>
      <PageHeader
        title="대시보드"
        description="COTS 우주 적합성 현황 요약"
      />

      {(data.alerts.eolImminent > 0 || data.alerts.unverified > 0) && (
        <div className="mb-6 flex flex-col gap-2 sm:flex-row">
          {data.alerts.eolImminent > 0 ? (
            <Panel className="flex-1 border-warn/40 bg-warn/5">
              <p className="text-sm font-medium text-warn">단종 임박 알림</p>
              <p className="mt-1 text-sm text-muted">
                NRND 부품 {data.alerts.eolImminent}건 — 대체품 검토가 필요합니다.
              </p>
            </Panel>
          ) : null}
          {data.alerts.unverified > 0 ? (
            <Panel className="flex-1 border-danger/40 bg-danger/5">
              <p className="text-sm font-medium text-danger">미검증 부품</p>
              <p className="mt-1 text-sm text-muted">
                방사선 데이터 미등록 {data.alerts.unverified}건
              </p>
            </Panel>
          ) : null}
        </div>
      )}

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Panel key={s.label}>
            <p className="text-xs uppercase tracking-wider text-muted">
              {s.label}
            </p>
            <p
              className={`mt-2 font-display text-3xl font-semibold ${
                s.tone === "warn"
                  ? "text-warn"
                  : s.tone === "danger"
                    ? "text-danger"
                    : "text-foreground"
              }`}
            >
              {s.value}
            </p>
          </Panel>
        ))}
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-3 text-sm font-semibold">등급별 통계</h2>
          <ul className="space-y-2">
            {data.byQualification.map((row) => (
              <li
                key={row.level}
                className="flex items-center justify-between text-sm"
              >
                <span>{GRADE_LABELS[row.level] ?? row.level}</span>
                <Badge>{row.count}</Badge>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <h2 className="mb-3 text-sm font-semibold">카테고리별 통계</h2>
          <ul className="space-y-2">
            {data.byCategory.map((row) => (
              <li
                key={row.category}
                className="flex items-center justify-between text-sm"
              >
                <span>{CATEGORY_LABELS[row.category] ?? row.category}</span>
                <Badge>{row.count}</Badge>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">최근 추가/변경 부품</h2>
          <Link href="/parts" className="text-xs text-accent hover:underline">
            전체 보기
          </Link>
        </div>
        <div className="divide-y divide-border">
          {data.recentParts.map((part) => (
            <Link
              key={part.id}
              href={`/parts/${part.id}`}
              className="flex flex-col gap-2 py-3 transition hover:bg-surface-2/60 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-mono text-sm font-medium">{part.partNumber}</p>
                <p className="text-xs text-muted">
                  {part.manufacturer} · 갱신 {formatDate(part.updatedAt)}
                </p>
              </div>
              <PartBadges part={part} />
            </Link>
          ))}
        </div>
      </Panel>
    </div>
  );
}
