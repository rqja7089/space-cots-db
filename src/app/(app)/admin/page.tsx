"use client";

import { FormEvent, useEffect, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import {
  Badge,
  Button,
  Input,
  PageHeader,
  Panel,
  Select,
  Textarea,
} from "@/components/ui";
import { apiFetch, ApiError } from "@/lib/client-api";
import { CATEGORY_LABELS, formatDate } from "@/lib/labels";
import type { Paginated, Part } from "@/lib/types";

type Approval = {
  id: string;
  action: string;
  status: string;
  reviewNote: string | null;
  createdAt: string;
  part: { partNumber: string; manufacturer: string } | null;
  requestedBy: { email: string; name: string | null };
};

type Audit = {
  id: string;
  entityType: string;
  action: string;
  createdAt: string;
  user: { email: string } | null;
};

export default function AdminPage() {
  const { isAdmin, user } = useAuth();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [audits, setAudits] = useState<Audit[]>([]);
  const [parts, setParts] = useState<Part[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    partNumber: "",
    manufacturer: "",
    category: "IC",
    description: "",
    packageType: "",
    datasheetUrl: "",
    lifecycleStatus: "ACTIVE",
    radiationTidKrad: "",
    radiationSeeStatus: "NOT_TESTED",
    operatingTempMin: "",
    operatingTempMax: "",
    qualificationLevel: "UNVERIFIED",
    screeningLevel: "",
    requireApproval: false,
  });

  async function refresh() {
    const [a, logs, p] = await Promise.all([
      apiFetch<Paginated<Approval>>("/api/approvals?status=PENDING&pageSize=20"),
      apiFetch<Paginated<Audit>>("/api/audit-logs?pageSize=15"),
      apiFetch<Paginated<Part>>("/api/parts?pageSize=50&sort=updatedAt&order=desc"),
    ]);
    setApprovals(a.items);
    setAudits(logs.items);
    setParts(p.items);
  }

  useEffect(() => {
    if (!isAdmin) return;
    refresh().catch((e) => setError(e.message));
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <Panel>
        <p className="text-sm text-danger">
          관리자 권한이 필요합니다. 현재 역할: {user?.role}
        </p>
      </Panel>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);

    const payload = {
      partNumber: form.partNumber,
      manufacturer: form.manufacturer,
      category: form.category,
      description: form.description || null,
      packageType: form.packageType || null,
      datasheetUrl: form.datasheetUrl || null,
      lifecycleStatus: form.lifecycleStatus,
      spaceQualification: {
        radiationTidKrad: form.radiationTidKrad
          ? Number(form.radiationTidKrad)
          : null,
        radiationSeeStatus: form.radiationSeeStatus,
        operatingTempMin: form.operatingTempMin
          ? Number(form.operatingTempMin)
          : null,
        operatingTempMax: form.operatingTempMax
          ? Number(form.operatingTempMax)
          : null,
        qualificationLevel: form.qualificationLevel,
        screeningLevel: form.screeningLevel || null,
      },
    };

    try {
      if (form.requireApproval && !editingId) {
        await apiFetch("/api/approvals", {
          method: "POST",
          body: JSON.stringify({ action: "CREATE", payload }),
        });
        setMessage("승인 요청이 등록되었습니다.");
      } else if (editingId) {
        await apiFetch(`/api/parts/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setMessage("부품이 수정되었습니다.");
      } else {
        await apiFetch("/api/parts", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setMessage("부품이 등록되었습니다.");
      }
      setEditingId(null);
      setForm((f) => ({
        ...f,
        partNumber: "",
        manufacturer: "",
        description: "",
        packageType: "",
        datasheetUrl: "",
        radiationTidKrad: "",
        screeningLevel: "",
      }));
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "저장 실패");
    }
  }

  async function onDelete(id: string) {
    if (!confirm("이 부품을 삭제할까요?")) return;
    try {
      await apiFetch(`/api/parts/${id}`, { method: "DELETE" });
      setMessage("삭제되었습니다.");
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "삭제 실패");
    }
  }

  async function onExport() {
    const blob = await apiFetch<Blob>("/api/parts/export");
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "space-cots-parts.xlsx";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function onImport(file: File) {
    const body = new FormData();
    body.append("file", file);
    try {
      const result = await apiFetch<{
        created: number;
        updated: number;
        skipped: number;
        errors: unknown[];
      }>("/api/parts/import", { method: "POST", body });
      setMessage(
        `임포트 완료 — 생성 ${result.created}, 갱신 ${result.updated}, 스킵 ${result.skipped}`,
      );
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "임포트 실패");
    }
  }

  async function review(id: string, status: "APPROVED" | "REJECTED") {
    await apiFetch(`/api/approvals/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    setMessage(`승인 요청이 ${status === "APPROVED" ? "승인" : "거절"}되었습니다.`);
    await refresh();
  }

  function loadPart(part: Part) {
    setEditingId(part.id);
    setForm({
      partNumber: part.partNumber,
      manufacturer: part.manufacturer,
      category: part.category,
      description: part.description ?? "",
      packageType: part.packageType ?? "",
      datasheetUrl: part.datasheetUrl ?? "",
      lifecycleStatus: part.lifecycleStatus,
      radiationTidKrad:
        part.spaceQualification?.radiationTidKrad?.toString() ?? "",
      radiationSeeStatus:
        part.spaceQualification?.radiationSeeStatus ?? "NOT_TESTED",
      operatingTempMin:
        part.spaceQualification?.operatingTempMin?.toString() ?? "",
      operatingTempMax:
        part.spaceQualification?.operatingTempMax?.toString() ?? "",
      qualificationLevel:
        part.spaceQualification?.qualificationLevel ?? "UNVERIFIED",
      screeningLevel: part.spaceQualification?.screeningLevel ?? "",
      requireApproval: false,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="관리자"
        description="부품 CRUD, 엑셀 일괄 처리, 승인 워크플로"
        actions={
          <>
            <Button size="sm" variant="secondary" onClick={onExport}>
              엑셀 다운로드
            </Button>
            <label className="inline-flex cursor-pointer">
              <span className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:bg-surface-2">
                엑셀 업로드
              </span>
              <input
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void onImport(f);
                  e.target.value = "";
                }}
              />
            </label>
          </>
        }
      />

      {message ? <p className="text-sm text-ok">{message}</p> : null}
      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <Panel>
        <h2 className="mb-4 text-sm font-semibold">
          {editingId ? "부품 수정" : "부품 등록"}
        </h2>
        <form
          className="grid gap-3 md:grid-cols-2 lg:grid-cols-3"
          onSubmit={onSubmit}
        >
          <Field label="부품번호">
            <Input
              required
              value={form.partNumber}
              onChange={(e) =>
                setForm((f) => ({ ...f, partNumber: e.target.value }))
              }
            />
          </Field>
          <Field label="제조사">
            <Input
              required
              value={form.manufacturer}
              onChange={(e) =>
                setForm((f) => ({ ...f, manufacturer: e.target.value }))
              }
            />
          </Field>
          <Field label="카테고리">
            <Select
              value={form.category}
              onChange={(e) =>
                setForm((f) => ({ ...f, category: e.target.value }))
              }
            >
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="패키지">
            <Input
              value={form.packageType}
              onChange={(e) =>
                setForm((f) => ({ ...f, packageType: e.target.value }))
              }
            />
          </Field>
          <Field label="라이프사이클">
            <Select
              value={form.lifecycleStatus}
              onChange={(e) =>
                setForm((f) => ({ ...f, lifecycleStatus: e.target.value }))
              }
            >
              <option value="ACTIVE">생산중</option>
              <option value="NRND">단종예정</option>
              <option value="OBSOLETE">단종</option>
            </Select>
          </Field>
          <Field label="데이터시트 URL">
            <Input
              value={form.datasheetUrl}
              onChange={(e) =>
                setForm((f) => ({ ...f, datasheetUrl: e.target.value }))
              }
            />
          </Field>
          <Field label="TID (krad)">
            <Input
              type="number"
              value={form.radiationTidKrad}
              onChange={(e) =>
                setForm((f) => ({ ...f, radiationTidKrad: e.target.value }))
              }
            />
          </Field>
          <Field label="SEE">
            <Select
              value={form.radiationSeeStatus}
              onChange={(e) =>
                setForm((f) => ({ ...f, radiationSeeStatus: e.target.value }))
              }
            >
              <option value="NOT_TESTED">미시험</option>
              <option value="IMMUNE">내성</option>
              <option value="SENSITIVE">민감</option>
              <option value="UNKNOWN">미상</option>
            </Select>
          </Field>
          <Field label="검증등급">
            <Select
              value={form.qualificationLevel}
              onChange={(e) =>
                setForm((f) => ({ ...f, qualificationLevel: e.target.value }))
              }
            >
              <option value="UNVERIFIED">미검증</option>
              <option value="GRADE_1">Grade 1</option>
              <option value="GRADE_2">Grade 2</option>
              <option value="GRADE_3">Grade 3</option>
              <option value="CUSTOM">Custom</option>
            </Select>
          </Field>
          <Field label="온도 min">
            <Input
              type="number"
              value={form.operatingTempMin}
              onChange={(e) =>
                setForm((f) => ({ ...f, operatingTempMin: e.target.value }))
              }
            />
          </Field>
          <Field label="온도 max">
            <Input
              type="number"
              value={form.operatingTempMax}
              onChange={(e) =>
                setForm((f) => ({ ...f, operatingTempMax: e.target.value }))
              }
            />
          </Field>
          <Field label="Screening">
            <Input
              value={form.screeningLevel}
              onChange={(e) =>
                setForm((f) => ({ ...f, screeningLevel: e.target.value }))
              }
            />
          </Field>
          <div className="md:col-span-2 lg:col-span-3">
            <Field label="설명">
              <Textarea
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
              />
            </Field>
          </div>
          {!editingId ? (
            <label className="flex items-center gap-2 text-sm md:col-span-2">
              <input
                type="checkbox"
                checked={form.requireApproval}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    requireApproval: e.target.checked,
                  }))
                }
              />
              승인 워크플로로 제출 (즉시 등록하지 않음)
            </label>
          ) : null}
          <div className="flex gap-2 md:col-span-2 lg:col-span-3">
            <Button type="submit">
              {editingId ? "수정 저장" : form.requireApproval ? "승인 요청" : "등록"}
            </Button>
            {editingId ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditingId(null)}
              >
                취소
              </Button>
            ) : null}
          </div>
        </form>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-3 text-sm font-semibold">승인 대기</h2>
          {approvals.length === 0 ? (
            <p className="text-sm text-muted">대기 중인 요청 없음</p>
          ) : (
            <ul className="space-y-3">
              {approvals.map((a) => (
                <li
                  key={a.id}
                  className="rounded-md border border-border p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="warn">{a.action}</Badge>
                    <span className="text-xs text-muted">
                      {a.requestedBy.email} · {formatDate(a.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs">
                    {a.part?.partNumber ?? "(신규 payload)"}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" onClick={() => review(a.id, "APPROVED")}>
                      승인
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => review(a.id, "REJECTED")}
                    >
                      거절
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <h2 className="mb-3 text-sm font-semibold">최근 감사 로그</h2>
          <ul className="space-y-2 text-sm">
            {audits.map((log) => (
              <li
                key={log.id}
                className="flex items-center justify-between gap-2 border-b border-border pb-2"
              >
                <span>
                  <Badge className="mr-2">{log.action}</Badge>
                  {log.entityType}
                </span>
                <span className="text-xs text-muted">
                  {log.user?.email ?? "system"} · {formatDate(log.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel className="overflow-x-auto p-0">
        <div className="border-b border-border px-4 py-3 text-sm font-semibold">
          부품 빠른 관리
        </div>
        <table className="min-w-full text-sm">
          <thead className="bg-surface-2 text-xs text-muted">
            <tr>
              <th className="px-4 py-2 text-left">부품</th>
              <th className="px-4 py-2 text-left">제조사</th>
              <th className="px-4 py-2 text-left">상태</th>
              <th className="px-4 py-2 text-right">동작</th>
            </tr>
          </thead>
          <tbody>
            {parts.map((p) => (
              <tr key={p.id} className="border-t border-border">
                <td className="px-4 py-2 font-mono text-xs">{p.partNumber}</td>
                <td className="px-4 py-2">{p.manufacturer}</td>
                <td className="px-4 py-2">
                  {p.isUnverified ? (
                    <Badge tone="danger">미검증</Badge>
                  ) : (
                    <Badge tone="ok">{p.lifecycleStatus}</Badge>
                  )}
                </td>
                <td className="px-4 py-2 text-right">
                  <Button size="sm" variant="ghost" onClick={() => loadPart(p)}>
                    수정
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => onDelete(p.id)}
                  >
                    삭제
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-xs">
      <span className="mb-1 block text-muted">{label}</span>
      {children}
    </label>
  );
}
