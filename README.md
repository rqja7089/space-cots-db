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
│       └── storage/types.ts   # 파일 스토리지 추상화 (local | s3)
├── docker-compose.yml         # 로컬 PostgreSQL
├── Dockerfile                 # 프로덕션 컨테이너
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

## 단일 실행 파일 (완전 오프라인)

Node.js 설치도, 인터넷도 없는 PC용입니다. **exe 하나만 복사해서 더블클릭**하면 브라우저가 열립니다.

```bash
npm run offline:exe          # dist-exe/SpaceCotsDB.exe (Windows)
npm run offline:exe:linux    # dist-exe/SpaceCotsDB (Linux)
```

- Node.js 런타임 + Next.js 서버 + 시드된 PGlite DB가 실행 파일 안에 들어 있습니다
- 첫 실행 시 exe 옆 `SpaceCotsDB-data/` 폴더로 자동 압축 해제 후 기동
- 포트 3456이 사용 중이면 자동으로 다음 포트를 씁니다
- 데이터는 `SpaceCotsDB-data/offline-data/`에 남고, exe를 새 버전으로 바꿔도 유지됩니다

빌드에는 인터넷이 필요합니다(대상 OS의 Node 바이너리를 내려받아 [Node SEA](https://nodejs.org/api/single-executable-applications.html)로 주입).

## 오프라인 실행 (폴더 방식)

Docker·PostgreSQL·인터넷 없이 **프로젝트/포터블 폴더만**으로 실행합니다.  
DB는 프로세스 안 WASM Postgres([PGlite](https://github.com/electric-sql/pglite))를 씁니다.
대상 PC에 Node.js 20+ 가 있을 때 씁니다.

### 개발 트리에서 바로 실행

```bash
npm install
npm run offline:start
```

브라우저가 `http://127.0.0.1:3456` 으로 열립니다. 데이터는 `offline-data/`에 저장됩니다.

### 포터블 패키지 (다른 PC로 복사)

```bash
npm run offline:build
```

결과물:

- `dist-offline/SpaceCotsDB-Offline/` — 폴더 통째로 복사
- `dist-offline/SpaceCotsDB-Offline.zip` — 압축본

| OS | 실행 |
|----|------|
| Windows | `Start-Space-COTS-DB.bat` 더블클릭 |
| macOS | `Start-Space-COTS-DB.command` 더블클릭 |
| Linux | `./Start-Space-COTS-DB.sh` |

필요 조건: **Node.js 20+** 만 설치되어 있으면 됩니다 (별도 DB 설치 없음).

데모 계정: `admin@space-cots.local` / `admin1234` (기본 `DEV_AUTH_BYPASS=true`)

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
