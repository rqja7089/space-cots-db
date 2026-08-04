export const CATEGORY_LABELS: Record<string, string> = {
  RESISTOR: "저항",
  CAPACITOR: "커패시터",
  INDUCTOR: "인덕터",
  DIODE: "다이오드",
  TRANSISTOR: "트랜지스터",
  IC: "IC",
  CONNECTOR: "커넥터",
  POWER: "전원",
  SENSOR: "센서",
  RF: "RF",
  OTHER: "기타",
  // legacy
  PASSIVE: "수동",
  ACTIVE: "능동",
};

export const MARKET_CLASS_LABELS: Record<string, string> = {
  AUTOMOTIVE: "Automotive",
  INDUSTRIAL: "Industrial",
};

export const LIFECYCLE_LABELS: Record<string, string> = {
  ACTIVE: "생산중",
  NRND: "단종예정",
  OBSOLETE: "단종",
};

export const GRADE_LABELS: Record<string, string> = {
  GRADE_1: "Grade 1",
  GRADE_2: "Grade 2",
  GRADE_3: "Grade 3",
  CUSTOM: "Custom",
  UNVERIFIED: "미검증",
};

export const SEE_LABELS: Record<string, string> = {
  IMMUNE: "내성",
  SENSITIVE: "민감",
  UNKNOWN: "미상",
  NOT_TESTED: "미시험",
};

export function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("ko-KR");
}

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}
