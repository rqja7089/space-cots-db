"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PartBadges } from "@/components/part-badges";
import { Button, PageHeader, Panel } from "@/components/ui";
import { apiFetch, getCompareIds, setCompareIds } from "@/lib/client-api";
import { SEE_LABELS } from "@/lib/labels";
import type { Part } from "@/lib/types";

export default function ComparePage() {
  const [ids, setIds] = useState<string[]>([]);
  const [parts, setParts] = useState<Part[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = getCompareIds();
    setIds(stored);
    if (stored.length < 2) {
      setLoading(false);
      setParts([]);
      return;
    }
    apiFetch<{ items: Part[] }>(`/api/parts/compare?ids=${stored.join(",")}`)
      .then((res) => setParts(res.items))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  function remove(id: string) {
    const next = ids.filter((x) => x !== id);
    setCompareIds(next);
    setIds(next);
    setParts((prev) => prev.filter((p) => p.id !== id));
  }

  function clearAll() {
    setCompareIds([]);
    setIds([]);
    setParts([]);
  }

  const rows: Array<{ label: string; get: (p: Part) => string }> = [
    { label: "제조사", get: (p) => p.manufacturer },
    { label: "카테고리", get: (p) => p.category },
    { label: "패키지", get: (p) => p.packageType ?? "—" },
    { label: "라이프사이클", get: (p) => p.lifecycleStatus },
    {
      label: "등급",
      get: (p) => p.spaceQualification?.qualificationLevel ?? "—",
    },
    {
      label: "TID (krad)",
      get: (p) =>
        p.spaceQualification?.radiationTidKrad != null
          ? String(p.spaceQualification.radiationTidKrad)
          : "—",
    },
    {
      label: "SEE",
      get: (p) => {
        const s = p.spaceQualification?.radiationSeeStatus;
        return s ? (SEE_LABELS[s] ?? s) : "—";
      },
    },
    {
      label: "온도 범위",
      get: (p) => {
        const q = p.spaceQualification;
        if (q?.operatingTempMin == null || q.operatingTempMax == null) return "—";
        return `${q.operatingTempMin} ~ ${q.operatingTempMax} °C`;
      },
    },
    {
      label: "Screening",
      get: (p) => p.spaceQualification?.screeningLevel ?? "—",
    },
    {
      label: "Heritage",
      get: (p) => String(p.heritage?.length ?? p._count?.heritage ?? 0),
    },
  ];

  return (
    <div>
      <PageHeader
        title="부품 비교"
        description="2~4개 부품을 나란히 비교합니다"
        actions={
          <>
            <Link href="/parts">
              <Button size="sm" variant="secondary">
                부품 선택
              </Button>
            </Link>
            <Button size="sm" variant="ghost" onClick={clearAll}>
              비교함 비우기
            </Button>
          </>
        }
      />

      {ids.length < 2 ? (
        <Panel>
          <p className="text-sm text-muted">
            비교할 부품을 2개 이상 선택하세요. 현재 {ids.length}개.
          </p>
        </Panel>
      ) : null}

      {error ? <p className="text-danger">{error}</p> : null}
      {loading ? <p className="text-sm text-muted">로딩 중…</p> : null}

      {parts.length >= 2 ? (
        <Panel className="overflow-x-auto p-0">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-2">
                <th className="px-4 py-3 text-left text-xs text-muted">항목</th>
                {parts.map((p) => (
                  <th key={p.id} className="min-w-[180px] px-4 py-3 text-left">
                    <div className="space-y-2">
                      <Link
                        href={`/parts/${p.id}`}
                        className="font-mono text-accent hover:underline"
                      >
                        {p.partNumber}
                      </Link>
                      <PartBadges part={p} />
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => remove(p.id)}
                      >
                        제거
                      </Button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-border">
                  <td className="px-4 py-3 text-xs text-muted">{row.label}</td>
                  {parts.map((p) => (
                    <td key={p.id} className="px-4 py-3">
                      {row.get(p)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      ) : null}
    </div>
  );
}
