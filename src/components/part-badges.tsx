"use client";

import {
  CATEGORY_LABELS,
  GRADE_LABELS,
  LIFECYCLE_LABELS,
} from "@/lib/labels";
import type { Part } from "@/lib/types";
import { Badge } from "@/components/ui";

export function PartBadges({ part }: { part: Part }) {
  const grade = part.spaceQualification?.qualificationLevel;
  const lifecycleTone =
    part.lifecycleStatus === "ACTIVE"
      ? "ok"
      : part.lifecycleStatus === "NRND"
        ? "warn"
        : "danger";

  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge tone="neutral">{CATEGORY_LABELS[part.category] ?? part.category}</Badge>
      <Badge tone={lifecycleTone}>
        {LIFECYCLE_LABELS[part.lifecycleStatus] ?? part.lifecycleStatus}
      </Badge>
      {part.isUnverified || grade === "UNVERIFIED" ? (
        <Badge tone="danger">미검증</Badge>
      ) : grade ? (
        <Badge tone="accent">{GRADE_LABELS[grade] ?? grade}</Badge>
      ) : null}
    </div>
  );
}
