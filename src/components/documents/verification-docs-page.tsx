"use client";

import { FormEvent, useEffect, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import {
  Button,
  Input,
  PageHeader,
  Panel,
  Select,
  Textarea,
} from "@/components/ui";
import { apiFetch, ApiError } from "@/lib/client-api";
import { CATEGORY_LABELS, formatDate } from "@/lib/labels";
import type { Paginated } from "@/lib/types";

type DocType = "VERIFICATION_PROCEDURE" | "VERIFICATION_PROCESS";

type Doc = {
  id: string;
  title: string;
  docType: DocType | "OTHER";
  partCategory: string | null;
  description: string | null;
  version: string | null;
  fileName: string;
  fileUrl: string;
  contentType: string;
  sizeBytes: number;
  originalFileName: string | null;
  originalFileUrl: string | null;
  createdAt: string;
  uploadedBy: { email: string; name: string | null } | null;
};

type Props = {
  docType: DocType;
  title: string;
  description: string;
  /** When true, require part category on upload and show category filter/column */
  requirePartCategory?: boolean;
};

export function VerificationDocsPage({
  docType,
  title,
  description,
  requirePartCategory = false,
}: Props) {
  const { isAdmin } = useAuth();

  const [items, setItems] = useState<Doc[]>([]);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [preview, setPreview] = useState<Doc | null>(null);

  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [version, setVersion] = useState("");
  const [partCategory, setPartCategory] = useState("RESISTOR");
  const [file, setFile] = useState<File | null>(null);

  async function load() {
    const params = new URLSearchParams({ pageSize: "50", docType });
    if (requirePartCategory && categoryFilter) {
      params.set("partCategory", categoryFilter);
    }
    const res = await apiFetch<Paginated<Doc>>(`/api/documents?${params}`);
    setItems(res.items);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docType, categoryFilter]);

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
      body.append("title", formTitle);
      body.append("docType", docType);
      body.append("description", formDescription);
      body.append("version", version);
      if (requirePartCategory) {
        body.append("partCategory", partCategory);
      }
      await apiFetch("/api/documents", { method: "POST", body });
      setMessage(
        "업로드되었습니다. Word 파일은 PDF로 변환되어 미리보기할 수 있습니다.",
      );
      setFormTitle("");
      setFormDescription("");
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
    if (preview?.id === id) setPreview(null);
    await load();
  }

  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />

      {message ? <p className="text-sm text-ok">{message}</p> : null}
      {error ? <p className="text-sm text-danger">{error}</p> : null}

      {isAdmin ? (
        <Panel>
          <h2 className="mb-3 text-sm font-semibold">문서 업로드</h2>
          <form className="grid gap-3 md:grid-cols-2" onSubmit={onUpload}>
            {requirePartCategory ? (
              <label className="text-xs">
                <span className="mb-1 block text-muted">부품 종류</span>
                <Select
                  required
                  value={partCategory}
                  onChange={(e) => setPartCategory(e.target.value)}
                >
                  {Object.entries(CATEGORY_LABELS)
                    .filter(([k]) => !["PASSIVE", "ACTIVE"].includes(k))
                    .map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                </Select>
              </label>
            ) : null}
            <label className="text-xs">
              <span className="mb-1 block text-muted">제목</span>
              <Input
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder={
                  requirePartCategory
                    ? "예: 저항 진동 검증 절차서 v1.2"
                    : "예: COTS 검증 프로세스 v1.0"
                }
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
              <span className="mb-1 block text-muted">
                파일 (PDF 또는 Word .doc/.docx)
              </span>
              <Input
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                required
              />
            </label>
            <label className="text-xs md:col-span-2">
              <span className="mb-1 block text-muted">설명</span>
              <Textarea
                rows={3}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
              />
            </label>
            <div className="md:col-span-2">
              <Button type="submit" disabled={pending}>
                {pending ? "업로드·변환 중…" : "업로드"}
              </Button>
              <p className="mt-2 text-[11px] text-muted">
                Word 문서는 ConvertAPI로 PDF 변환 후 사이트에서 바로
                미리보기합니다. Vercel에 CONVERTAPI_SECRET을 설정하세요.
              </p>
            </div>
          </form>
        </Panel>
      ) : (
        <Panel>
          <p className="text-sm text-muted">
            문서 업로드는 관리자만 가능합니다. 조회·미리보기는 가능합니다.
          </p>
        </Panel>
      )}

      {preview ? (
        <Panel className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">{preview.title}</h2>
              <p className="text-xs text-muted">{preview.fileName}</p>
            </div>
            <div className="flex gap-2">
              <a href={preview.fileUrl} target="_blank" rel="noreferrer">
                <Button size="sm" variant="secondary" type="button">
                  새 탭
                </Button>
              </a>
              <Button
                size="sm"
                variant="ghost"
                type="button"
                onClick={() => setPreview(null)}
              >
                닫기
              </Button>
            </div>
          </div>
          <iframe
            title={preview.title}
            src={preview.fileUrl}
            className="h-[70vh] w-full rounded border border-border bg-white"
          />
        </Panel>
      ) : null}

      {requirePartCategory ? (
        <div className="flex items-center gap-2">
          <Select
            className="w-56"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">전체 부품 종류</option>
            {Object.entries(CATEGORY_LABELS)
              .filter(([k]) => !["PASSIVE", "ACTIVE"].includes(k))
              .map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
          </Select>
        </div>
      ) : null}

      <Panel>
        <h3 className="mb-3 text-sm font-semibold">{title}</h3>
        {items.length === 0 ? (
          <p className="text-sm text-muted">등록된 문서 없음</p>
        ) : (
          <ul className="space-y-3">
            {items.map((d) => (
              <li
                key={d.id}
                className="rounded border border-border bg-surface-2/40 p-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{d.title}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {requirePartCategory && d.partCategory
                        ? `${CATEGORY_LABELS[d.partCategory] ?? d.partCategory} · `
                        : ""}
                      {d.fileName}
                      {d.version ? ` · ${d.version}` : ""} ·{" "}
                      {formatDate(d.createdAt)}
                    </p>
                    {d.originalFileName ? (
                      <p className="mt-0.5 text-[11px] text-muted">
                        원본: {d.originalFileName}
                      </p>
                    ) : null}
                    {d.description ? (
                      <p className="mt-1 text-xs text-muted">{d.description}</p>
                    ) : null}
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="secondary"
                      type="button"
                      onClick={() => setPreview(d)}
                    >
                      PDF 보기
                    </Button>
                    {d.originalFileUrl ? (
                      <a
                        href={d.originalFileUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Button size="sm" variant="ghost" type="button">
                          원본
                        </Button>
                      </a>
                    ) : null}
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
    </div>
  );
}
