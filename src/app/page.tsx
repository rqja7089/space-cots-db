export default function HomePage() {
  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-16">
        <header className="space-y-3">
          <p className="text-sm font-medium tracking-wide text-cyan-400">
            Step 1 · Schema Review
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Space COTS DB
          </h1>
          <p className="text-zinc-400">
            ESA ESCC / EEE-INST 및 JAXA 우주용 부품 관행을 참고한 COTS 우주
            환경 적합성 관리 웹앱입니다. 현재는 프로젝트 구조와 Prisma 스키마
            리뷰 단계입니다.
          </p>
        </header>

        <section className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-900/60 p-5">
          <h2 className="text-lg font-medium">다음 단계</h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-zinc-300">
            <li>
              <code className="text-cyan-300">prisma/schema.prisma</code> 리뷰·승인
            </li>
            <li>
              <code className="text-cyan-300">docker compose up -d</code> 후{" "}
              <code className="text-cyan-300">npx prisma migrate dev</code>
            </li>
            <li>부품 CRUD API → 대시보드/목록/상세/비교/관리자 UI</li>
          </ol>
        </section>

        <section className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-lg border border-zinc-800 p-4">
            <p className="font-medium text-zinc-200">스택</p>
            <p className="mt-1 text-zinc-400">
              Next.js App Router · Prisma 7 · PostgreSQL · Tailwind · Auth.js
            </p>
          </div>
          <div className="rounded-lg border border-zinc-800 p-4">
            <p className="font-medium text-zinc-200">핵심 모델</p>
            <p className="mt-1 text-zinc-400">
              Part · SpaceQualification · Heritage · TestReport · Alternate ·
              Supplier · Approval · AuditLog
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
