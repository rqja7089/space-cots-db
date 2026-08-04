export default function HomePage() {
  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-16">
        <header className="space-y-3">
          <p className="text-sm font-medium tracking-wide text-cyan-400">
            Step 2 · API Ready
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Space COTS DB
          </h1>
          <p className="text-zinc-400">
            부품 CRUD·검색·비교·엑셀·우주적합성/heritage/시험/대체부품/공급업체
            API가 동작합니다. 다음 단계는 대시보드 UI입니다.
          </p>
        </header>

        <section className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-900/60 p-5">
          <h2 className="text-lg font-medium">빠른 확인</h2>
          <ul className="space-y-2 text-sm text-zinc-300">
            <li>
              <code className="text-cyan-300">GET /api/dashboard</code> — 통계·NRND
              알림
            </li>
            <li>
              <code className="text-cyan-300">GET /api/parts?q=</code> — 검색·필터·페이지
            </li>
            <li>
              <code className="text-cyan-300">GET /api/parts/export</code> — xlsx 다운로드
            </li>
          </ul>
          <p className="text-xs text-zinc-500">
            Dev 서버: http://127.0.0.1:3456 (Windows Hyper-V 포트 제외 구간 회피)
          </p>
        </section>
      </div>
    </main>
  );
}
