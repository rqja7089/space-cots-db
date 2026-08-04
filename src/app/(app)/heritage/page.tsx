"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge, Input, PageHeader, Panel, Select } from "@/components/ui";
import { apiFetch } from "@/lib/client-api";
import { formatDate } from "@/lib/labels";
import type { Paginated } from "@/lib/types";

type HeritageItem = {
  id: string;
  missionName: string;
  agency: string;
  orbitType: string;
  result: string;
  launchDate: string | null;
  part: {
    id: string;
    partNumber: string;
    manufacturer: string;
  };
};

export default function HeritagePage() {
  const [q, setQ] = useState("");
  const [agency, setAgency] = useState("");
  const [data, setData] = useState<Paginated<HeritageItem> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams({ pageSize: "50" });
    if (q) params.set("q", q);
    if (agency) params.set("agency", agency);
    const t = setTimeout(() => {
      apiFetch<Paginated<HeritageItem>>(`/api/heritage?${params}`)
        .then(setData)
        .catch((e) => setError(e.message));
    }, 200);
    return () => clearTimeout(t);
  }, [q, agency]);

  return (
    <div>
      <PageHeader
        title="Flight Heritage"
        description="Mission usage history for qualified / candidate parts (JAXA/ESA-style heritage register)"
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input
          placeholder="Search mission / part / manufacturer"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Select
          className="sm:w-40"
          value={agency}
          onChange={(e) => setAgency(e.target.value)}
        >
          <option value="">All agencies</option>
          <option value="ESA">ESA</option>
          <option value="JAXA">JAXA</option>
          <option value="NASA">NASA</option>
          <option value="KARI">KARI</option>
          <option value="OTHER">OTHER</option>
        </Select>
      </div>
      {error ? <p className="text-danger">{error}</p> : null}
      <Panel className="overflow-x-auto p-0">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-surface-2 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2">Part</th>
              <th className="px-3 py-2">Manufacturer</th>
              <th className="px-3 py-2">Mission</th>
              <th className="px-3 py-2">Agency</th>
              <th className="px-3 py-2">Orbit</th>
              <th className="px-3 py-2">Result</th>
              <th className="px-3 py-2">Launch</th>
            </tr>
          </thead>
          <tbody>
            {!data || data.items.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-muted">
                  No heritage records.
                </td>
              </tr>
            ) : (
              data.items.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="px-3 py-2">
                    <Link
                      href={`/parts/${r.part.id}`}
                      className="font-mono text-accent hover:underline"
                    >
                      {r.part.partNumber}
                    </Link>
                  </td>
                  <td className="px-3 py-2">{r.part.manufacturer}</td>
                  <td className="px-3 py-2">{r.missionName}</td>
                  <td className="px-3 py-2">
                    <Badge>{r.agency}</Badge>
                  </td>
                  <td className="px-3 py-2">{r.orbitType}</td>
                  <td className="px-3 py-2">{r.result}</td>
                  <td className="px-3 py-2 text-xs text-muted">
                    {formatDate(r.launchDate)}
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
