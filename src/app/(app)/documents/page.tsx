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
import { formatDate } from "@/lib/labels";
import type { Paginated } from "@/lib/types";

type Doc = {
  id: string;
  title: string;
  docType: "VERIFICATION_PROCEDURE" | "VERIFICATION_PROCESS" | "OTHER";
  description: string | null;
  version: string | null;
  fileName: string;
  fileUrl: string;
  sizeBytes: number;
  createdAt: string;
  uploadedBy: { email: string; name: string | null } | null;
};

const TYPE_LABEL: Record<string, string> = {
  VERIFICATION_PROCEDURE: "검증 절차서",
  VERIFICATION_PROCESS: "검증 프로세스",
  OTHER: "기타",
};

export default function DocumentsPage() {
  const { isAdmin } = useAuth();
  const [filter, setFilter] = useState("");
  const [items, setItems] = useState<Doc[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const [title, setTitle] = useState("");
  const [docType, setDocType] = useState("VERIFICATION_PROCEDURE");
  const [description, setDescription] = useState("");
  const [version, setVersion] = useState("");
  const [file, setFile] = useState<File | null>(null);

  async function load() {
    const params = new URLSearchParams({ pageSize: "50" });
    if (filter) params.set("docType", filter);
    const res = await apiFetch<Paginated<Doc>>(`/api/documents?${params}`);
    setItems(res.items);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, [filter]);

  async function onUpload(e: FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("파일을 선택하세요");
      return;
    }
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("title", title);
      body.append("docType", docType);
      body.append("description", description);
      body.append("version", version);
      await apiFetch("/api/documents", { method: "POST", body });
      setMessage("업로드되었습니다.");
      setTitle("");
      setDescription("");
      setVersion("");
      setFile(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "업로드 실패");
    } finally {
      setPending(false);
    }
  }

  async function onDelete(id: string) {
    if (!confirm("이 문서를 삭제할까요?")) return;
    await apiFetch(`/api/documents/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Verification Documents"
        description="검증 절차서 및 검증 프로세스 문서 등록·조회"
      />

      {message ? <p className="text-sm text-ok">{message}</p> : null}
      {error ? <p className="text-sm text-danger">{error}</p> : null}

      {isAdmin ? (
        <Panel>
          <h2 className="mb-3 text-sm font-semibold">문서 업로드</h2>
          <form className="grid gap-3 md:grid-cols-2" onSubmit={onUpload}>
            <label className="text-xs">
              <span className="mb-1 block text-muted">문서 유형</span>
              <Select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
              >
                <option value="VERIFICATION_PROCEDURE">검증 절차서</option>
                <option value="VERIFICATION_PROCESS">검증 프로세스</option>
                <option value="OTHER">기타</option>
              </Select>
            </label>
            <label className="text-xs">
              <span className="mb-1 block text-muted">제목</span>
              <Input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: COTS TID 검증 절차서 v1.2"
              />
            </label>
            <label className="text-xs">
              <span className="mb-1 block text-muted">버전</span>
              <Input
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="v1.0"
              />
            </label>
            <label className="text-xs">
              <span className="mb-1 block text-muted">파일 (PDF/DOCX 등)</span>
              <Input
                type="file"
                accept=".pdf,.doc,.docx,.xlsx,.xls"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                required
              />
            </label>
            <label className="text-xs md:col-span-2">
              <span className="mb-1 block text-muted">설명</span>
              <Textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <div className="md:col-span-2">
              <Button type="submit" disabled={pending}>
                {pending ? "업로드 중…" : "업로드"}
              </Button>
            </div>
          </form>
        </Panel>
      ) : (
        <Panel>
          <p className="text-sm text-muted">
            문서 업로드는 관리자만 가능합니다. 조회·다운로드는 가능합니다.
          </p>
        </Panel>
      )}

      <div className="flex items-center gap-2">
        <Select
          className="w-56"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">전체 유형</option>
          <option value="VERIFICATION_PROCEDURE">검증 절차서</option>
          <option value="VERIFICATION_PROCESS">검증 프로세스</option>
          <option value="OTHER">기타</option>
        </Select>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {(["VERIFICATION_PROCEDURE", "VERIFICATION_PROCESS"] as const).map(
          (type) => {
            const subset = items.filter((d) => d.docType === type);
            return (
              <Panel key={type}>
                <h3 className="mb-3 text-sm font-semibold">
                  {TYPE_LABEL[type]} 업로드 칸
                </h3>
                {subset.length === 0 ? (
                  <p className="text-sm text-muted">등록된 문서 없음</p>
                ) : (
                  <ul className="space-y-3">
                    {subset.map((d) => (
                      <li
                        key={d.id}
                        className="rounded border border-border bg-surface-2/40 p-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium">{d.title}</p>
                            <p className="mt-0.5 text-xs text-muted">
                              {d.fileName}
                              {d.version ? ` · ${d.version}` : ""} ·{" "}
                              {formatDate(d.createdAt)}
                            </p>
                            {d.description ? (
                              <p className="mt-1 text-xs text-muted">
                                {d.description}
                              </p>
                            ) : null}
                          </div>
                          <div className="flex gap-1">
                            <a href={d.fileUrl} target="_blank" rel="noreferrer">
                              <Button size="sm" variant="secondary" type="button">
                                열기
                              </Button>
                            </a>
                            {isAdmin ? (
                              <Button
                                size="sm"
                                variant="danger"
                                type="button"
                                onClick={() => onDelete(d.id)}
                              >
                                삭제
                              </Button>
                            ) : null}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            );
          },
        )}
      </div>

      {items.some((d) => d.docType === "OTHER") ? (
        <Panel>
          <h3 className="mb-3 text-sm font-semibold">기타 문서</h3>
          <ul className="space-y-2">
            {items
              .filter((d) => d.docType === "OTHER")
              .map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <span>
                    <Badge className="mr-2">OTHER</Badge>
                    {d.title}
                  </span>
                  <a
                    href={d.fileUrl}
                    className="text-accent hover:underline"
                    target="_blank"
                    rel="noreferrer"
                  >
                    열기
                  </a>
                </li>
              ))}
          </ul>
        </Panel>
      ) : null}
    </div>
  );
}
