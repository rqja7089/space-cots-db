"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Button, Input, PageHeader, Panel, Select } from "@/components/ui";
import {
  apiFetch,
  getCompareIds,
  toggleCompareId,
} from "@/lib/client-api";
import {
  AEC_Q_LABELS,
  CATEGORY_LABELS,
  GRADE_LABELS,
  LIFECYCLE_LABELS,
  formatDate,
} from "@/lib/labels";
import type { Paginated, Part, Supplier } from "@/lib/types";

type ViewMode = "table" | "card";

export default function PartsPage() {
  const [view, setView] = useState<ViewMode>("table");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [lifecycleStatus, setLifecycleStatus] = useState("");
  const [qualificationLevel, setQualificationLevel] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [sort, setSort] = useState("updatedAt");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<Part> | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [compareIds, setCompare] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setCompare(getCompareIds());
    apiFetch<Paginated<Supplier>>("/api/suppliers?pageSize=100")
      .then((res) => setSuppliers(res.items))
      .catch(() => undefined);
  }, []);

  const queryString = useMemo(() => {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: "20",
      sort,
      order,
    });
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (lifecycleStatus) params.set("lifecycleStatus", lifecycleStatus);
    if (qualificationLevel) params.set("qualificationLevel", qualificationLevel);
    if (supplierId) params.set("supplierId", supplierId);
    return params.toString();
  }, [
    page,
    q,
    category,
    lifecycleStatus,
    qualificationLevel,
    supplierId,
    sort,
    order,
  ]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<Paginated<Part>>(`/api/parts?${queryString}`);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "목록 로드 실패");
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  function onToggleCompare(id: string) {
    setCompare(toggleCompareId(id));
  }

  function gradeLabel(part: Part) {
    const grade = part.spaceQualification?.qualificationLevel;
    if (!grade) return "—";
    return GRADE_LABELS[grade] ?? grade;
  }

  function lifecycleTone(status: string) {
    if (status === "ACTIVE") return "ok" as const;
    if (status === "NRND") return "warn" as const;
    return "danger" as const;
  }

  return (
    <div>
      <PageHeader
        title="Qualified Parts List"
        description="JAXA QPL/QML style catalog — filter by category, qualification grade, lifecycle, supplier"
        actions={
          <>
            <Link href="/parts/register">
              <Button size="sm">부품 등록</Button>
            </Link>
            <Button
              variant={view === "table" ? "primary" : "secondary"}
              size="sm"
              onClick={() => setView("table")}
            >
              테이블
            </Button>
            <Button
              variant={view === "card" ? "primary" : "secondary"}
              size="sm"
              onClick={() => setView("card")}
            >
              카드
            </Button>
            <Link href="/compare">
              <Button variant="secondary" size="sm">
                비교함 ({compareIds.length}/4)
              </Button>
            </Link>
          </>
        }
      />

      <Panel className="mb-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Input
          placeholder="부품번호·제조사·설명 검색"
          value={q}
          onChange={(e) => {
            setPage(1);
            setQ(e.target.value);
          }}
        />
        <Select
          value={category}
          onChange={(e) => {
            setPage(1);
            setCategory(e.target.value);
          }}
        >
          <option value="">카테고리 전체</option>
          {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
        <Select
          value={lifecycleStatus}
          onChange={(e) => {
            setPage(1);
            setLifecycleStatus(e.target.value);
          }}
        >
          <option value="">단종 여부 전체</option>
          {Object.entries(LIFECYCLE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
        <Select
          value={qualificationLevel}
          onChange={(e) => {
            setPage(1);
            setQualificationLevel(e.target.value);
          }}
        >
          <option value="">검증등급 전체</option>
          {Object.entries(GRADE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
        <Select
          value={supplierId}
          onChange={(e) => {
            setPage(1);
            setSupplierId(e.target.value);
          }}
        >
          <option value="">공급업체 전체</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
        <div className="flex gap-2">
          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="flex-1"
          >
            <option value="updatedAt">등록/갱신일</option>
            <option value="partNumber">부품명</option>
            <option value="qualificationLevel">검증등급</option>
            <option value="manufacturer">제조사</option>
          </Select>
          <Select
            value={order}
            onChange={(e) => setOrder(e.target.value as "asc" | "desc")}
          >
            <option value="desc">내림차순</option>
            <option value="asc">오름차순</option>
          </Select>
        </div>
      </Panel>

      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}
      {loading && !data ? (
        <p className="text-sm text-muted">로딩 중…</p>
      ) : null}

      {data ? (
        <>
          <p className="mb-3 text-xs text-muted">
            총 {data.total}건 · {data.page}/{data.totalPages} 페이지
          </p>

          {view === "table" ? (
            <Panel className="overflow-x-auto p-0">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-surface-2 text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-3">카테고리</th>
                    <th className="px-4 py-3">부품번호</th>
                    <th className="px-4 py-3">제조사</th>
                    <th className="px-4 py-3">상태</th>
                    <th className="px-4 py-3">등급</th>
                    <th className="px-4 py-3">AEC-Q</th>
                    <th className="px-4 py-3">갱신</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((part) => {
                    const selected = compareIds.includes(part.id);
                    return (
                      <tr
                        key={part.id}
                        className="border-t border-border hover:bg-surface-2/50"
                      >
                        <td className="px-4 py-3">
                          {CATEGORY_LABELS[part.category] ?? part.category}
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/parts/${part.id}`}
                            className="font-mono font-medium text-accent hover:underline"
                          >
                            {part.partNumber}
                          </Link>
                        </td>
                        <td className="px-4 py-3">{part.manufacturer}</td>
                        <td className="px-4 py-3">
                          <Badge tone={lifecycleTone(part.lifecycleStatus)}>
                            {LIFECYCLE_LABELS[part.lifecycleStatus] ??
                              part.lifecycleStatus}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            tone={
                              gradeLabel(part) === "미검증" ? "danger" : "accent"
                            }
                          >
                            {gradeLabel(part)}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          {part.aecQStatus && part.aecQStatus !== "NONE" ? (
                            <Badge tone="ok">
                              {AEC_Q_LABELS[part.aecQStatus] ?? part.aecQStatus}
                            </Badge>
                          ) : (
                            <Badge>미인증</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted">
                          {formatDate(part.updatedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            size="sm"
                            variant={selected ? "primary" : "secondary"}
                            onClick={() => onToggleCompare(part.id)}
                          >
                            {selected ? "비교중" : "비교"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Panel>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {data.items.map((part) => {
                const selected = compareIds.includes(part.id);
                return (
                  <Panel key={part.id} className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-muted">
                          {CATEGORY_LABELS[part.category] ?? part.category}
                        </p>
                        <Link
                          href={`/parts/${part.id}`}
                          className="font-mono text-sm font-semibold text-accent hover:underline"
                        >
                          {part.partNumber}
                        </Link>
                        <p className="text-xs text-muted">{part.manufacturer}</p>
                      </div>
                      <Button
                        size="sm"
                        variant={selected ? "primary" : "secondary"}
                        onClick={() => onToggleCompare(part.id)}
                      >
                        {selected ? "비교중" : "비교"}
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone={lifecycleTone(part.lifecycleStatus)}>
                        {LIFECYCLE_LABELS[part.lifecycleStatus] ??
                          part.lifecycleStatus}
                      </Badge>
                      <Badge
                        tone={
                          gradeLabel(part) === "미검증" ? "danger" : "accent"
                        }
                      >
                        {gradeLabel(part)}
                      </Badge>
                      <Badge
                        tone={
                          part.aecQStatus && part.aecQStatus !== "NONE"
                            ? "ok"
                            : "neutral"
                        }
                      >
                        AEC-Q{" "}
                        {AEC_Q_LABELS[part.aecQStatus ?? "NONE"] ?? "미인증"}
                      </Badge>
                    </div>
                    <p className="line-clamp-2 text-xs text-muted">
                      {part.description ?? "설명 없음"}
                    </p>
                    <p className="mt-auto text-[11px] text-muted">
                      갱신 {formatDate(part.updatedAt)}
                    </p>
                  </Panel>
                );
              })}
            </div>
          )}

          <div className="mt-4 flex items-center justify-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              이전
            </Button>
            <span className="text-xs text-muted">
              {page} / {data.totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= data.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              다음
            </Button>
          </div>
        </>
      ) : null}
    </div>
  );
}
