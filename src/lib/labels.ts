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

export const AEC_Q_LABELS: Record<string, string> = {
  NONE: "미인증",
  GRADE_0: "Grade 0",
  GRADE_1: "Grade 1",
  GRADE_2: "Grade 2",
};

export const LIFECYCLE_LABELS: Record<string, string> = {
  ACTIVE: "생산중",
  NRND: "단종예정",
  OBSOLETE: "단종",
};

export const GRADE_LABELS: Record<string, string> = {
  GRADE_1: "Class 1",
  GRADE_2: "Class 2",
  GRADE_3: "Class 3",
  CUSTOM: "Custom",
  UNVERIFIED: "미검증",
};

export function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("ko-KR");
}

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}
