"use client";

import { useEffect, useState } from "react";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { apiFetch } from "@/lib/client-api";
import type { Paginated, Supplier } from "@/lib/types";

type SupplierRow = Supplier & { _count?: { parts: number } };

export default function ManufacturersPage() {
  const [items, setItems] = useState<SupplierRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Paginated<SupplierRow>>("/api/suppliers?pageSize=100")
      .then((res) => setItems(res.items))
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div>
      <PageHeader
        title="Qualified Manufacturers"
        description="Supplier / manufacturer register (export-control country noted) — JAXA QML style"
      />
      {error ? <p className="text-danger">{error}</p> : null}
      <Panel className="overflow-x-auto p-0">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-surface-2 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2">Manufacturer</th>
              <th className="px-3 py-2">Country</th>
              <th className="px-3 py-2">Lead time (weeks)</th>
              <th className="px-3 py-2">Contact</th>
              <th className="px-3 py-2">Linked parts</th>
            </tr>
          </thead>
          <tbody>
            {items.map((s) => (
              <tr key={s.id} className="border-t border-border">
                <td className="px-3 py-2 font-medium">{s.name}</td>
                <td className="px-3 py-2">
                  {s.country ? <Badge>{s.country}</Badge> : "—"}
                </td>
                <td className="px-3 py-2">{s.leadTimeWeeks ?? "—"}</td>
                <td className="px-3 py-2 text-xs text-muted">
                  {s.contactInfo ?? "—"}
                </td>
                <td className="px-3 py-2">{s._count?.parts ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
