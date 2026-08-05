import { VerificationDocsPage } from "@/components/documents/verification-docs-page";

export default function VerificationProcedurePage() {
  return (
    <VerificationDocsPage
      docType="VERIFICATION_PROCEDURE"
      title="Verification Procedure"
      description="부품 종류별 검증 절차서 등록·조회·PDF 미리보기"
      requirePartCategory
    />
  );
}
