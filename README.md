# Space COTS DB

위성/발사체 설계자를 위한 **상용 전자부품(COTS) 우주 환경 적합성** 내부 데이터베이스.

ESA ESCC / EEE-INST 계열 및 JAXA 우주용 부품 관행을 참고해 방사선·온도·등급·heritage·대체부품을 검색·비교합니다.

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

## 로컬 실행 (스키마 승인 후)

```bash
# 1) DB
docker compose up -d

# 2) 환경변수
cp .env.example .env

# 3) 마이그레이션 (리뷰 승인 후)
npx prisma migrate dev --name init

# 4) 앱
npm run dev
```

## 진행 계획

1. **현재** — 구조 + Prisma 스키마 리뷰
2. 부품 CRUD API부터 백엔드 Route Handlers
3. 대시보드 → 목록 → 상세 → 비교 → 관리자 UI

## 스키마 하이라이트 (리뷰 포인트)

- `Part.isUnverified` — 방사선 데이터 없으면 미검증 배지
- `LifecycleStatus.NRND` — 단종 임박 알림
- `SpaceQualification` — TID(krad), SEE, latch-up, 온도, screening, Grade1/2/3
- `Heritage` — ESA/JAXA/NASA/KARI, 궤도, 비행 결과
- `ApprovalRequest` — CREATE/UPDATE/DELETE/IMPORT 승인 워크플로
- `AuditLog` — before/after JSON 변경 이력
- `StorageDriver` — local / S3 호환 추상화 (구현은 이후 단계)
