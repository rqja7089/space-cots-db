import { PageHeader, Panel } from "@/components/ui";

export default function FaqPage() {
  return (
    <div>
      <PageHeader title="FAQ" description="Frequently asked questions" />
      <div className="space-y-3">
        {[
          {
            q: "미검증 배지는 무엇을 의미하나요?",
            a: "방사선(TID/SEE) 데이터가 등록되지 않은 부품입니다. 비행 선정 전 추가 시험·근거가 필요합니다.",
          },
          {
            q: "NRND / 단종예정은?",
            a: "제조사가 신규 설계에 권장하지 않는 상태입니다. 대체 부품과 heritage를 함께 검토하세요.",
          },
          {
            q: "시험 성적서 PDF는 어디서 받나요?",
            a: "Radiation test reports 표의 Report File 열, 또는 부품 상세의 시험이력 탭에서 다운로드합니다.",
          },
          {
            q: "관리자 권한이 없으면?",
            a: "조회·검색·비교는 가능하고, 등록/수정/엑셀 임포트는 ADMIN 역할만 가능합니다.",
          },
        ].map((item) => (
          <Panel key={item.q}>
            <p className="text-sm font-medium text-foreground">{item.q}</p>
            <p className="mt-2 text-sm text-muted">{item.a}</p>
          </Panel>
        ))}
      </div>
    </div>
  );
}
