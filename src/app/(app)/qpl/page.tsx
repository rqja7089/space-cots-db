"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PartBadges } from "@/components/part-badges";
import { Badge, Input, PageHeader, Panel, Select } from "@/components/ui";
import { apiFetch } from "@/lib/client-api";
import type { Paginated, Part } from "@/lib/types";

type QplPart = Part & {
  esaQplListed?: boolean;
  jaxaQplListed?: boolean;
  qplReference?: string | null;
};

export default function QplPage() {
  const [source, setSource] = useState("ALL");
  const [q, setQ] = useState("");
  const [data, setData] = useState<Paginated<QplPart> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams({ pageSize: "50", source });
    if (q) params.set("q", q);
    const t = setTimeout(() => {
      apiFetch<Paginated<QplPart>>(`/api/qpl?${params}`)
        .then(setData)
        .catch((e) => setError(e.message));
    }, 200);
    return () => clearTimeout(t);
  }, [source, q]);

  return (
    <div>
      <PageHeader
        title="JAXA / ESA QPL List"
        description="JAXA QPL·QML 및 ESA EPPL/ESCC Qualified Parts List에 등재된 부품"
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Select
          className="sm:w-48"
          value={source}
          onChange={(e) => setSource(e.target.value)}
        >
          <option value="ALL">ESA + JAXA</option>
          <option value="ESA">ESA only</option>
          <option value="JAXA">JAXA only</option>
        </Select>
        <Input
          placeholder="부품번호 · 제조사 · QPL 참조번호"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {error ? <p className="text-danger">{error}</p> : null}

      <Panel className="overflow-x-auto p-0">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-surface-2 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2">Part number</th>
              <th className="px-3 py-2">Manufacturer</th>
              <th className="px-3 py-2">QPL</th>
              <th className="px-3 py-2">Reference</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {!data || data.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-muted">
                  No QPL-listed parts.
                </td>
              </tr>
            ) : (
              data.items.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className="px-3 py-2">
                    <Link
                      href={`/parts/${p.id}`}
                      className="font-mono text-accent hover:underline"
                    >
                      {p.partNumber}
                    </Link>
                  </td>
                  <td className="px-3 py-2">{p.manufacturer}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      {p.esaQplListed ? <Badge tone="accent">ESA</Badge> : null}
                      {p.jaxaQplListed ? <Badge tone="ok">JAXA</Badge> : null}
                    </div>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    {p.qplReference ?? "—"}
                  </td>
                  <td className="px-3 py-2">
                    <PartBadges part={p} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
