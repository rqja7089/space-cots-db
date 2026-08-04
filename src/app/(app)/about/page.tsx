import { PageHeader, Panel } from "@/components/ui";

export default function AboutPage() {
  return (
    <div>
      <PageHeader
        title="About / Disclaimer"
        description="Space COTS Qualification Database"
      />
      <Panel className="space-y-4 text-sm leading-relaxed text-muted">
        <p>
          This internal application consolidates Commercial Off-The-Shelf (COTS)
          and EEE part space-suitability data, inspired by:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            ESA Radiation Test Database (ESARAD) — searchable radiation test
            reports with column filters
          </li>
          <li>
            JAXA EEE Parts Information System — qualified parts / manufacturers
            / ADS / QTS style navigation
          </li>
        </ul>
        <div className="rounded border border-border bg-surface-2/50 p-4 text-xs">
          <p className="font-semibold text-foreground">DISCLAIMER</p>
          <p className="mt-2">
            The information contained herein is presented for informational
            purposes only. It does not constitute endorsement or approval for
            use of any part in flight activities. Traceability cannot be
            guaranteed on commercial components; TID, TNID and SEE results must
            not be reused without further justification appropriate to the
            mission class.
          </p>
        </div>
        <p>
          External references:{" "}
          <a
            className="text-accent hover:underline"
            href="https://esarad.esa.int/"
            target="_blank"
            rel="noreferrer"
          >
            esarad.esa.int
          </a>
          {" · "}
          <a
            className="text-accent hover:underline"
            href="https://ssl.tksc.jaxa.jp/eeepitnl/en/"
            target="_blank"
            rel="noreferrer"
          >
            JAXA EEE Parts
          </a>
        </p>
      </Panel>
    </div>
  );
}
