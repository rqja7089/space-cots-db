# Space COTS DB

위성/발사체 설계자를 위한 **상용 전자부품(COTS) 우주 환경 적합성** 내부 데이터베이스.

ESA ESCC / EEE-INST 계열 및 JAXA 우주용 부품 관행을 참고해 온도·등급·heritage·대체부품을 검색·비교합니다.

## 기술 스택

| 영역 | 선택 | 이유 |
|------|------|------|
| Frontend | Next.js 16 (App Router) + React + TypeScript + Tailwind | 페이지·API·타입을 한 리포에서 공유 |
| Backend | Next.js Route Handlers | Vercel/Docker 모두 배포 용이, Express 분리 대비 오버헤드 적음 |
| DB | PostgreSQL 16 | 부품–공급업체–시험이력 다대다·감사로그에 적합 |
| ORM | Prisma 7 (+ `@prisma/adapter-pg`) | 타입 안전 스키마·마이그레이션 |
| Auth | Auth.js (next-auth v5) + 역할(ADMIN/VIEWER) | 이후 단계에서 연동 |
| 배포 | Vercel 또는 Docker (`standalone`) | `Dockerfile` + `docker-compose.yml` 제공 |

## 프로젝트 구조 (1단계)

```
space-cots-db/
├── prisma/
│   └── schema.prisma          # 핵심 스키마 (리뷰 대상)
├── src/
│   ├── app/                   # Next.js App Router (페이지·API)
│   ├── generated/prisma/      # prisma generate 결과 (gitignore)
│   └── lib/
│       ├── db.ts              # PrismaClient 싱글톤
│       └── storage/           # local | Vercel Blob 스토리지
├── docker-compose.yml         # 로컬 PostgreSQL
├── Dockerfile                 # 프로덕션 컨테이너
├── vercel.json                # Vercel 리전 등
├── .env.example
└── package.json
```

## ER 개요

```
User ──< AuditLog
User ──< ApprovalRequest >── Part?
Part ──1:1── SpaceQualification
Part ──< Heritage
Part ──< TestReport
Part ──< Alternate >── Part (alternate)
Part ──< PartSupplier >── Supplier
```

## 로컬 실행

```bash
docker compose up -d
cp .env.example .env
npx prisma migrate dev
npm run db:seed
npm run dev   # http://127.0.0.1:3456
```

> Windows에서 3000번대 포트가 Hyper-V에 예약된 경우 `3456`을 사용합니다.

## Vercel 배포

1. [Vercel](https://vercel.com)에서 GitHub 리포 `space-cots-db`를 Import합니다.
2. **Storage**에서 PostgreSQL(Neon 등)과 **Blob** 스토어를 추가합니다. `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`이 프로젝트에 연결됩니다.
3. Environment Variables에 아래를 설정합니다.

| 변수 | 값 |
|------|-----|
| `DATABASE_URL` | Neon/Vercel Postgres 연결 문자열 (풀링 URL 권장, `sslmode=require`) |
| `BLOB_READ_WRITE_TOKEN` | Blob 스토어 토큰 (스토어 연결 시 자동) |
| `STORAGE_DRIVER` | `blob` |
| `AUTH_SECRET` | 긴 랜덤 문자열 |
| `NEXTAUTH_URL` | 배포 URL (예: `https://your-app.vercel.app`) |
| `DEV_AUTH_BYPASS` | `false` |
| `CONVERTAPI_SECRET` | Word→PDF가 필요할 때만 |

4. Deploy 후 시드가 필요하면 로컬에서 프로덕션 DB를 가리켜 `npm run db:seed`를 실행합니다.

빌드 시 `vercel-build` 스크립트가 `prisma migrate deploy` 후 `next build`를 실행합니다.

> 서버 업로드 한도는 Vercel 기준 약 4.5MB입니다. 더 큰 파일은 이후 클라이언트 직접 업로드로 확장할 수 있습니다.

## API (Step 2)

Dev auth: `DEV_AUTH_BYPASS=true` (default in `.env.example`) or login headers.

| Method | Path | 설명 |
|--------|------|------|
| GET/POST | `/api/parts` | 목록(검색·필터·페이지)·생성 |
| GET/PATCH/DELETE | `/api/parts/:id` | 상세·수정·삭제 |
| GET | `/api/parts/compare?ids=` | 2~4개 비교 |
| GET/POST | `/api/parts/export` · `/api/parts/import` | xlsx |
| GET/PUT | `/api/parts/:id/qualification` | 우주 적합성 |
| GET/POST | `/api/parts/:id/heritage` | 비행 이력 |
| GET/POST | `/api/parts/:id/test-reports` | 시험 성적서 |
| GET/POST | `/api/parts/:id/alternates` | 대체 부품 |
| GET/POST | `/api/suppliers` | 공급업체 |
| GET | `/api/dashboard` | 통계·알림 |
| GET | `/api/audit-logs` | 변경 이력 (ADMIN) |
| POST | `/api/auth?action=login\|register` | 로그인·회원가입 |

## 프론트엔드 페이지

| 경로 | 기능 |
|------|------|
| `/parts` | Qualified parts list (홈) |
| `/qpl/jaxa` | JAXA QPL List |
| `/qpl/esa` | ESA QPL List |
| `/documents/process` | Verification Process 업로드/조회 |
| `/documents/procedure` | Verification Procedure(부품 종류별) 업로드/조회 |
| `/compare` | 부품 비교 |
| `/admin` | CRUD·엑셀·승인 |
| `/about` | 면책·소개 |

우측 하단 KTL 로고 표시.


## 스키마 하이라이트 (리뷰 포인트)

- `Part.isUnverified` — 적합성 등급이 UNVERIFIED이면 미검증 배지
- `LifecycleStatus.NRND` — 단종 임박 알림
- `SpaceQualification` — 온도, screening, derating, Grade1/2/3
- `Heritage` — ESA/JAXA/NASA/KARI, 궤도, 비행 결과
- `ApprovalRequest` — CREATE/UPDATE/DELETE/IMPORT 승인 워크플로
- `AuditLog` — before/after JSON 변경 이력
- `StorageDriver` — local / S3 호환 추상화 (구현은 이후 단계)
