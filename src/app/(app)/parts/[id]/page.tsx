"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PartBadges } from "@/components/part-badges";
import { Badge, Button, PageHeader, Panel } from "@/components/ui";
import { apiFetch, getCompareIds, toggleCompareId } from "@/lib/client-api";
import { SEE_LABELS, formatDate } from "@/lib/labels";
import type { Part } from "@/lib/types";

const TABS = [
  "기본정보",
  "우주적합성",
  "시험이력",
  "사용이력",
  "대체부품",
] as const;

type Tab = (typeof TABS)[number];

export default function PartDetailPage() {
  const params = useParams<{ id: string }>();
  const [part, setPart] = useState<Part | null>(null);
  const [tab, setTab] = useState<Tab>("기본정보");
  const [error, setError] = useState<string | null>(null);
  const [compareSelected, setCompareSelected] = useState(false);

  useEffect(() => {
    apiFetch<Part>(`/api/parts/${params.id}`)
      .then((p) => {
        setPart(p);
        setCompareSelected(getCompareIds().includes(p.id));
      })
      .catch((e) => setError(e.message));
  }, [params.id]);

  if (error) return <p className="text-danger">{error}</p>;
  if (!part) return <p className="text-sm text-muted">부품 로딩 중…</p>;

  const q = part.spaceQualification;

  return (
    <div>
      <PageHeader
        title={part.partNumber}
        description={`${part.manufacturer} · ${part.packageType ?? "패키지 미상"}`}
        actions={
          <>
            <Button
              size="sm"
              variant={compareSelected ? "primary" : "secondary"}
              onClick={() => {
                const ids = toggleCompareId(part.id);
                setCompareSelected(ids.includes(part.id));
              }}
            >
              {compareSelected ? "비교함 포함" : "비교에 추가"}
            </Button>
            <Link href="/parts">
              <Button size="sm" variant="ghost">
                목록
              </Button>
            </Link>
          </>
        }
      />

      <div className="mb-4">
        <PartBadges part={part} />
      </div>

      <div className="mb-4 flex flex-wrap gap-1 border-b border-border pb-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-md px-3 py-1.5 text-sm transition ${
              tab === t
                ? "bg-surface-2 text-foreground"
                : "text-muted hover:bg-surface-2/70"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "기본정보" ? (
        <Panel className="grid gap-4 sm:grid-cols-2">
          <Field label="설명" value={part.description} />
          <Field label="RoHS" value={part.rohsStatus} />
          <Field label="패키지" value={part.packageType} />
          <Field label="등록일" value={formatDate(part.createdAt)} />
          <div>
            <p className="mb-1 text-xs text-muted">데이터시트</p>
            {part.datasheetUrl ? (
              <a
                href={part.datasheetUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-accent hover:underline"
              >
                PDF 미리보기 / 다운로드
              </a>
            ) : (
              <p className="text-sm text-muted">등록된 데이터시트 없음</p>
            )}
          </div>
          <Field label="정격" value={part.ratings} />
          <Field label="부품 등급" value={part.partGrade} />
          <Field label="Automotive/Industrial" value={part.marketClass} />
          <Field
            label="등록번호"
            value={part.registrationNumber ?? part.qplReference}
          />
          <div>
            <p className="mb-1 text-xs text-muted">사용자설명서</p>
            {part.userManualUrl ? (
              <a
                href={part.userManualUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-accent hover:underline"
              >
                열기
              </a>
            ) : (
              <p className="text-sm text-muted">—</p>
            )}
          </div>
          <div className="sm:col-span-2">
            <p className="mb-2 text-xs text-muted">공급업체</p>
            <div className="flex flex-wrap gap-2">
              {(part.suppliers ?? []).length === 0 ? (
                <span className="text-sm text-muted">—</span>
              ) : (
                part.suppliers?.map((s) => (
                  <Badge key={s.id}>
                    {s.supplier.name}
                    {s.supplier.country ? ` (${s.supplier.country})` : ""}
                  </Badge>
                ))
              )}
            </div>
          </div>
        </Panel>
      ) : null}

      {tab === "우주적합성" ? (
        <Panel className="grid gap-4 sm:grid-cols-2">
          <Field
            label="TID"
            value={
              q?.radiationTidKrad != null ? `${q.radiationTidKrad} krad(Si)` : null
            }
          />
          <Field
            label="SEE"
            value={
              q?.radiationSeeStatus
                ? (SEE_LABELS[q.radiationSeeStatus] ?? q.radiationSeeStatus)
                : null
            }
          />
          <Field label="Latch-up 시험" value={q?.latchUpTested} />
          <Field label="Derating" value={q?.deratingApplied} />
          <Field
            label="동작 온도"
            value={
              q?.operatingTempMin != null && q?.operatingTempMax != null
                ? `${q.operatingTempMin} ~ ${q.operatingTempMax} °C`
                : null
            }
          />
          <Field label="Screening" value={q?.screeningLevel} />
          <Field label="등급" value={q?.qualificationLevel} />
          <div className="sm:col-span-2">
            <Field label="Notes" value={q?.notes} />
          </div>
        </Panel>
      ) : null}

      {tab === "시험이력" ? (
        <Panel className="space-y-3">
          {(part.testReports ?? []).length === 0 ? (
            <p className="text-sm text-muted">시험 성적서 없음</p>
          ) : (
            part.testReports?.map((r) => (
              <div
                key={r.id}
                className="rounded-md border border-border bg-surface-2/40 p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="accent">{r.testType}</Badge>
                  <span className="text-xs text-muted">
                    {formatDate(r.testDate)}
                  </span>
                </div>
                <p className="mt-2 text-sm">{r.resultSummary ?? "요약 없음"}</p>
                {r.reportFileUrl ? (
                  <a
                    href={r.reportFileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-block text-xs text-accent hover:underline"
                  >
                    성적서 PDF
                  </a>
                ) : null}
              </div>
            ))
          )}
        </Panel>
      ) : null}

      {tab === "사용이력" ? (
        <Panel className="space-y-3">
          {(part.heritage ?? []).length === 0 ? (
            <p className="text-sm text-muted">비행 이력 없음</p>
          ) : (
            part.heritage?.map((h) => (
              <div
                key={h.id}
                className="grid gap-1 rounded-md border border-border bg-surface-2/40 p-3 sm:grid-cols-4"
              >
                <div>
                  <p className="text-xs text-muted">미션</p>
                  <p className="text-sm font-medium">{h.missionName}</p>
                </div>
                <div>
                  <p className="text-xs text-muted">기관</p>
                  <p className="text-sm">{h.agency}</p>
                </div>
                <div>
                  <p className="text-xs text-muted">궤도</p>
                  <p className="text-sm">{h.orbitType}</p>
                </div>
                <div>
                  <p className="text-xs text-muted">결과</p>
                  <p className="text-sm">{h.result}</p>
                </div>
              </div>
            ))
          )}
        </Panel>
      ) : null}

      {tab === "대체부품" ? (
        <Panel className="space-y-3">
          {(part.alternates ?? []).length === 0 ? (
            <p className="text-sm text-muted">등록된 대체 부품 없음</p>
          ) : (
            part.alternates?.map((a) => (
              <Link
                key={a.id}
                href={`/parts/${a.alternatePart.id}`}
                className="block rounded-md border border-border p-3 hover:bg-surface-2/60"
              >
                <p className="font-mono text-sm text-accent">
                  {a.alternatePart.partNumber}
                </p>
                <p className="text-xs text-muted">
                  {a.alternatePart.manufacturer}
                </p>
                {a.compatibilityNote ? (
                  <p className="mt-1 text-sm">{a.compatibilityNote}</p>
                ) : null}
              </Link>
            ))
          )}
        </Panel>
      ) : null}
    </div>
  );
}

function Field({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div>
      <p className="mb-1 text-xs text-muted">{label}</p>
      <p className="text-sm">{value ?? "—"}</p>
    </div>
  );
}
