"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Input,
  PageHeader,
  Panel,
  Select,
  Textarea,
} from "@/components/ui";
import { apiFetch, ApiError } from "@/lib/client-api";
import { AEC_Q_LABELS, CATEGORY_LABELS } from "@/lib/labels";

export default function RegisterPartPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [datasheetFile, setDatasheetFile] = useState<File | null>(null);
  const [manualFile, setManualFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    category: "RESISTOR",
    partNumber: "",
    manufacturer: "",
    ratings: "",
    partGrade: "",
    marketClass: "INDUSTRIAL",
    aecQStatus: "NONE",
    description: "",
    registrationNumber: "",
  });

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function uploadPdf(file: File, folder: string) {
    const body = new FormData();
    body.append("file", file);
    body.append("folder", folder);
    const uploaded = await apiFetch<{ url: string }>("/api/uploads", {
      method: "POST",
      body,
    });
    return uploaded.url;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      const datasheetUrl = datasheetFile
        ? await uploadPdf(datasheetFile, "datasheets")
        : null;
      const userManualUrl = manualFile
        ? await uploadPdf(manualFile, "manuals")
        : null;

      const part = await apiFetch<{ id: string }>("/api/parts", {
        method: "POST",
        body: JSON.stringify({
          category: form.category,
          partNumber: form.partNumber,
          manufacturer: form.manufacturer,
          datasheetUrl,
          ratings: form.ratings || null,
          partGrade: form.partGrade || null,
          marketClass: form.marketClass,
          aecQStatus: form.aecQStatus,
          description: form.description || null,
          userManualUrl,
          registrationNumber: form.registrationNumber || null,
        }),
      });
      router.push(`/parts/${part.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "등록 실패");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="부품 등록"
        description="로그인 사용자는 누구나 부품을 등록할 수 있습니다"
      />

      <Panel>
        <form className="grid gap-3 md:grid-cols-2" onSubmit={onSubmit}>
          <Field label="부품 종류">
            <Select
              required
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
            >
              {Object.entries(CATEGORY_LABELS)
                .filter(([k]) => !["PASSIVE", "ACTIVE"].includes(k))
                .map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label="부품번호">
            <Input
              required
              value={form.partNumber}
              onChange={(e) => set("partNumber", e.target.value)}
            />
          </Field>
          <Field label="제조사">
            <Input
              required
              value={form.manufacturer}
              onChange={(e) => set("manufacturer", e.target.value)}
            />
          </Field>
          <Field label="데이터시트 (PDF)">
            <Input
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setDatasheetFile(e.target.files?.[0] ?? null)}
            />
          </Field>
          <Field label="정격">
            <Input
              placeholder="예: 10kΩ ±1% 0.1W / 50V 0.1µF"
              value={form.ratings}
              onChange={(e) => set("ratings", e.target.value)}
            />
          </Field>
          <Field label="부품 등급">
            <Input
              placeholder="예: Class 1, Commercial"
              value={form.partGrade}
              onChange={(e) => set("partGrade", e.target.value)}
            />
          </Field>
          <Field label="Automotive / Industrial">
            <Select
              value={form.marketClass}
              onChange={(e) => set("marketClass", e.target.value)}
            >
              <option value="AUTOMOTIVE">Automotive</option>
              <option value="INDUSTRIAL">Industrial</option>
            </Select>
          </Field>
          <Field label="AEC-Q 인증여부">
            <Select
              value={form.aecQStatus}
              onChange={(e) => set("aecQStatus", e.target.value)}
            >
              {Object.entries(AEC_Q_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="등록번호">
            <Input
              placeholder="사내 등록번호 / QPL 참조번호"
              value={form.registrationNumber}
              onChange={(e) => set("registrationNumber", e.target.value)}
            />
          </Field>
          <Field label="사용자설명서 (PDF)">
            <Input
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setManualFile(e.target.files?.[0] ?? null)}
            />
          </Field>
          <div className="md:col-span-2">
            <Field label="설명">
              <Textarea
                rows={4}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </Field>
          </div>
          {error ? (
            <p className="text-sm text-danger md:col-span-2">{error}</p>
          ) : null}
          <div className="md:col-span-2">
            <Button type="submit" disabled={pending}>
              {pending ? "등록 중…" : "부품 등록"}
            </Button>
          </div>
        </form>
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
