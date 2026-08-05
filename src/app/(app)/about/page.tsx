import { PageHeader, Panel } from "@/components/ui";

export default function AboutPage() {
  return (
    <div>
      <PageHeader
        title="About / Disclaimer"
        description="Space COTS — EEE Parts DB"
      />
      <Panel className="space-y-4 text-sm leading-relaxed text-muted">
        <p>
          한국산업기술시험원(KTL) 내부용 COTS/EEE 부품 우주 환경 적합성
          데이터베이스입니다. JAXA EEE Parts Information System 및 ESA EPPL /
          ESCC의 목록·문서 구조를 참고했습니다.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Qualified parts list — 부품 카탈로그 검색</li>
          <li>JAXA QPL List / ESA QPL List — 공식 QPL 등재 부품</li>
          <li>Verification Process — 검증 프로세스 업로드</li>
          <li>Verification Procedure — 부품 종류별 검증 절차서 업로드</li>
        </ul>
        <div className="rounded border border-border bg-surface-2/50 p-4 text-xs">
          <p className="font-semibold text-foreground">DISCLAIMER</p>
          <p className="mt-2">
            본 정보는 참고용이며, 비행 사용에 대한 승인·보증을 의미하지 않습니다.
            상용 부품 로트 추적성은 보장되지 않으므로 미션 등급에 맞는 추가
            검증 근거가 필요합니다.
          </p>
        </div>
      </Panel>
    </div>
  );
}
