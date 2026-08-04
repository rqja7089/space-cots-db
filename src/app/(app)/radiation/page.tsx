"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Button, Input, Select } from "@/components/ui";
import { apiFetch } from "@/lib/client-api";
import { CATEGORY_LABELS, formatDate } from "@/lib/labels";
import type { Paginated } from "@/lib/types";

type RadiationRow = {
  id: string;
  partId: string;
  partNumber: string;
  manufacturer: string;
  category: string;
  description: string | null;
  reportFileUrl: string | null;
  testType: string;
  testMethod: string | null;
  qualificationLevel: string | null;
  radiationTidKrad: number | null;
  radiationSeeStatus: string | null;
  resultSummary: string | null;
  testDate: string | null;
  isUnverified: boolean;
};

const TEST_TYPES = [
  "RADIATION",
  "THERMAL_VACUUM",
  "VIBRATION",
  "SHOCK",
  "EMI_EMC",
  "LIFE",
  "OTHER",
];

export default function RadiationPage() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [col, setCol] = useState({
    partNumber: "",
    manufacturer: "",
    testType: "",
    category: "",
    screeningLevel: "",
    resultSummary: "",
  });
  const [data, setData] = useState<Paginated<RadiationRow> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const queryString = useMemo(() => {
    const p = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (q) p.set("q", q);
    if (col.partNumber) p.set("partNumber", col.partNumber);
    if (col.manufacturer) p.set("manufacturer", col.manufacturer);
    if (col.testType) p.set("testType", col.testType);
    if (col.category) p.set("category", col.category);
    if (col.screeningLevel) p.set("screeningLevel", col.screeningLevel);
    if (col.resultSummary) p.set("resultSummary", col.resultSummary);
    return p.toString();
  }, [page, pageSize, q, col]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<Paginated<RadiationRow>>(
        `/api/radiation-reports?${queryString}`,
      );
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  function setColField(key: keyof typeof col, value: string) {
    setPage(1);
    setCol((c) => ({ ...c, [key]: value }));
  }

  return (
    <div>
      <h1 className="font-display text-center text-2xl font-semibold tracking-tight sm:text-3xl">
        Radiation Test Database
      </h1>

      <div className="mx-auto mt-4 max-w-3xl space-y-3 text-sm leading-relaxed text-muted">
        <p>
          This database contains radiation and environmental test reports on
          EEE / COTS components for space applications, following the browsing
          model of ESA ESARAD and JAXA EEE Parts information systems.
        </p>
        <p className="text-xs">
          <strong className="text-foreground">DISCLAIMER</strong> — Information
          is provided for informational purposes only and does not constitute
          endorsement for flight use. Traceability of commercial lots cannot be
          guaranteed; re-use of TID/SEE results requires additional
          justification.
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex items-center gap-2 text-sm">
          Show
          <Select
            className="w-20"
            value={String(pageSize)}
            onChange={(e) => {
              setPage(1);
              setPageSize(Number(e.target.value));
            }}
          >
            <option value="20">20</option>
            <option value="50">50</option>
            <option value="100">100</option>
          </Select>
          entries
        </label>
        <label className="flex items-center gap-2 text-sm">
          Search:
          <Input
            className="w-56"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="part / manufacturer / summary"
          />
        </label>
      </div>

      {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
      {loading && !data ? (
        <p className="mt-3 text-sm text-muted">Loading…</p>
      ) : null}

      {data ? (
        <>
          <p className="mt-2 text-xs text-muted">
            Showing {(data.page - 1) * data.pageSize + 1}–
            {Math.min(data.page * data.pageSize, data.total)} of {data.total}
          </p>

          <div className="mt-3 overflow-x-auto rounded border border-border bg-surface">
            <table className="min-w-[1100px] w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-2">
                  {[
                    "DUT part type",
                    "DUT Manufacturer",
                    "Report File",
                    "Test Type",
                    "Test Method / Screening",
                    "Family",
                    "Function",
                    "TID / SEE",
                    "Report Date",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-2 py-2 font-semibold text-foreground"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
                <tr className="border-b border-border bg-surface">
                  <th className="p-1">
                    <Input
                      className="h-8 px-2 py-1 text-xs"
                      value={col.partNumber}
                      onChange={(e) =>
                        setColField("partNumber", e.target.value)
                      }
                    />
                  </th>
                  <th className="p-1">
                    <Input
                      className="h-8 px-2 py-1 text-xs"
                      value={col.manufacturer}
                      onChange={(e) =>
                        setColField("manufacturer", e.target.value)
                      }
                    />
                  </th>
                  <th className="p-1" />
                  <th className="p-1">
                    <Select
                      className="h-8 px-2 py-1 text-xs"
                      value={col.testType}
                      onChange={(e) => setColField("testType", e.target.value)}
                    >
                      <option value="">All</option>
                      {TEST_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                  </th>
                  <th className="p-1">
                    <Input
                      className="h-8 px-2 py-1 text-xs"
                      value={col.screeningLevel}
                      onChange={(e) =>
                        setColField("screeningLevel", e.target.value)
                      }
                    />
                  </th>
                  <th className="p-1">
                    <Select
                      className="h-8 px-2 py-1 text-xs"
                      value={col.category}
                      onChange={(e) => setColField("category", e.target.value)}
                    >
                      <option value="">All</option>
                      {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </Select>
                  </th>
                  <th className="p-1">
                    <Input
                      className="h-8 px-2 py-1 text-xs"
                      value={col.resultSummary}
                      onChange={(e) =>
                        setColField("resultSummary", e.target.value)
                      }
                    />
                  </th>
                  <th className="p-1" />
                  <th className="p-1" />
                </tr>
              </thead>
              <tbody>
                {data.items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-3 py-8 text-center text-muted"
                    >
                      No matching reports.
                    </td>
                  </tr>
                ) : (
                  data.items.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-border/80 hover:bg-surface-2/60"
                    >
                      <td className="px-2 py-2">
                        <Link
                          href={`/parts/${row.partId}`}
                          className="font-mono text-accent hover:underline"
                        >
                          {row.partNumber}
                        </Link>
                        {row.isUnverified ? (
                          <Badge tone="danger" className="ml-1">
                            미검증
                          </Badge>
                        ) : null}
                      </td>
                      <td className="px-2 py-2">{row.manufacturer}</td>
                      <td className="px-2 py-2">
                        {row.reportFileUrl ? (
                          <a
                            href={row.reportFileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-accent hover:underline"
                          >
                            Download
                          </a>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="px-2 py-2">{row.testType}</td>
                      <td className="px-2 py-2">{row.testMethod ?? "—"}</td>
                      <td className="px-2 py-2">
                        {CATEGORY_LABELS[row.category] ?? row.category}
                      </td>
                      <td className="max-w-[220px] px-2 py-2">
                        <span className="line-clamp-2">
                          {row.resultSummary ?? row.description ?? "—"}
                        </span>
                      </td>
                      <td className="px-2 py-2 font-mono">
                        {row.radiationTidKrad != null
                          ? `${row.radiationTidKrad} krad`
                          : "—"}
                        <br />
                        <span className="text-muted">
                          {row.radiationSeeStatus ?? ""}
                        </span>
                      </td>
                      <td className="px-2 py-2">{formatDate(row.testDate)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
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
              Next
            </Button>
          </div>
        </>
      ) : null}
    </div>
  );
}
