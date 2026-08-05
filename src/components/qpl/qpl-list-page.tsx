"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { Button, Input, PageHeader, Panel, Select } from "@/components/ui";
import { apiFetch, ApiError } from "@/lib/client-api";
import { CATEGORY_LABELS } from "@/lib/labels";
import type { Paginated, Part } from "@/lib/types";

type QplSource = "ESA" | "JAXA";

type Props = {
  source: QplSource;
  title: string;
  description: string;
};

export function QplListPage({ source, title, description }: Props) {
  const [q, setQ] = useState("");
  const [data, setData] = useState<Paginated<Part> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pending, setPending] = useState(false);
  const [form, setForm] = useState({
    category: "IC",
    partNumber: "",
    manufacturer: "",
    qualificationLevel: "GRADE_1",
    registrationNumber: "",
    specSheetUrl: "",
  });

  const load = useCallback(() => {
    const params = new URLSearchParams({ pageSize: "50", source });
    if (q) params.set("q", q);
    return apiFetch<Paginated<Part>>(`/api/qpl?${params}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [source, q]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const gradeLabel: Record<string, string> = {
        GRADE_1: "Class 1",
        GRADE_2: "Class 2",
        GRADE_3: "Class 3",
        CUSTOM: "Custom",
      };
      await apiFetch("/api/parts", {
        method: "POST",
        body: JSON.stringify({
          category: form.category,
          partNumber: form.partNumber,
          manufacturer: form.manufacturer,
          partGrade: gradeLabel[form.qualificationLevel],
          registrationNumber: form.registrationNumber || null,
          qplReference: form.registrationNumber || null,
          specSheetUrl: form.specSheetUrl || null,
          esaQplListed: source === "ESA",
          jaxaQplListed: source === "JAXA",
          spaceQualification: {
            qualificationLevel: form.qualificationLevel,
          },
        }),
      });
      setMessage("QPL 부품이 등록되었습니다.");
      setForm((current) => ({
        ...current,
        partNumber: "",
        manufacturer: "",
        registrationNumber: "",
        specSheetUrl: "",
      }));
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "QPL 등록 실패");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={title}
        description={description}
        actions={
          <Button size="sm" onClick={() => setShowForm((value) => !value)}>
            {showForm ? "등록 취소" : "QPL 직접 등록"}
          </Button>
        }
      />

      {showForm ? (
        <Panel className="mb-4">
          <h2 className="mb-3 text-sm font-semibold">QPL 부품 등록</h2>
          <form
            className="grid gap-3 md:grid-cols-2 lg:grid-cols-3"
            onSubmit={onSubmit}
          >
            <Field label="카테고리">
              <Select
                value={form.category}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    category: e.target.value,
                  }))
                }
              >
                {Object.entries(CATEGORY_LABELS)
                  .filter(([key]) => !["PASSIVE", "ACTIVE"].includes(key))
                  .map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="부품번호">
              <Input
                required
                value={form.partNumber}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    partNumber: e.target.value,
                  }))
                }
              />
            </Field>
            <Field label="제조사">
              <Input
                required
                value={form.manufacturer}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    manufacturer: e.target.value,
                  }))
                }
              />
            </Field>
            <Field label="부품 등급">
              <Select
                value={form.qualificationLevel}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    qualificationLevel: e.target.value,
                  }))
                }
              >
                <option value="GRADE_1">Class 1</option>
                <option value="GRADE_2">Class 2</option>
                <option value="GRADE_3">Class 3</option>
                <option value="CUSTOM">Custom</option>
              </Select>
            </Field>
            <Field label="등록번호">
              <Input
                value={form.registrationNumber}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    registrationNumber: e.target.value,
                  }))
                }
                placeholder={
                  source === "ESA" ? "ESCC 등록번호" : "JAXA-QTS 등록번호"
                }
              />
            </Field>
            <Field label="사양서 URL">
              <Input
                type="url"
                value={form.specSheetUrl}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    specSheetUrl: e.target.value,
                  }))
                }
                placeholder="https://"
              />
            </Field>
            <div className="md:col-span-2 lg:col-span-3">
              <Button type="submit" disabled={pending}>
                {pending ? "등록 중…" : `${source} QPL 등록`}
              </Button>
            </div>
          </form>
        </Panel>
      ) : null}

      {message ? <p className="mb-3 text-sm text-ok">{message}</p> : null}
      <div className="mb-4">
        <Input
          placeholder="부품번호 · 제조사 · 등록번호"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {error ? <p className="text-danger">{error}</p> : null}

      <Panel className="overflow-x-auto p-0">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-surface-2 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2">부품 종류</th>
              <th className="px-3 py-2">부품번호</th>
              <th className="px-3 py-2">제조사</th>
              <th className="px-3 py-2">부품 등급</th>
              <th className="px-3 py-2">등록번호</th>
              <th className="px-3 py-2">사양서</th>
            </tr>
          </thead>
          <tbody>
            {!data || data.items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-muted">
                  No QPL-listed parts.
                </td>
              </tr>
            ) : (
              data.items.map((p) => {
                const specUrl = p.specSheetUrl || p.datasheetUrl;
                return (
                  <tr key={p.id} className="border-t border-border">
                    <td className="px-3 py-2">
                      {CATEGORY_LABELS[p.category] ?? p.category}
                    </td>
                    <td className="px-3 py-2">
                      <Link
                        href={`/parts/${p.id}`}
                        className="font-mono text-accent hover:underline"
                      >
                        {p.partNumber}
                      </Link>
                    </td>
                    <td className="px-3 py-2">{p.manufacturer}</td>
                    <td className="px-3 py-2">{p.partGrade ?? "—"}</td>
                    <td className="px-3 py-2 font-mono text-xs">
                      {p.registrationNumber ?? p.qplReference ?? "—"}
                    </td>
                    <td className="px-3 py-2">
                      {specUrl ? (
                        <a
                          href={specUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-accent hover:underline"
                        >
                          다운로드
                        </a>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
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
