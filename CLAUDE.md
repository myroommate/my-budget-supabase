# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# 작업 규칙
- 항상 한국말로 대답한다. 영어로 대답이 수월한 경우에는 영어로 출력 후 마지막에 한국말로 번역한다.

@AGENTS.md

## 명령어

```bash
npm run dev     # 개발 서버 (http://localhost:3000)
npm run build   # 프로덕션 빌드 (타입 검사 포함)
npm run start   # 빌드 결과 실행
npm run lint    # ESLint (eslint-config-next core-web-vitals + typescript)
```

테스트 프레임워크는 아직 없다. 변경 확인은 `npm run lint`와 `npm run build`로 한다.

## 주의할 점

- **Next.js 16 / React 19 최신 버전**이다. 학습 데이터와 API가 다를 수 있으니, 코드를 쓰기 전에 `node_modules/next/dist/docs/`의 관련 문서를 먼저 확인한다 (AGENTS.md 참고).
- `next.config.ts`에서 `cacheComponents`와 `partialPrefetching`을 켜 두었다. 그래서 서버 렌더링 중에 현재 시각이나 기기 시계를 읽으면 안 된다. 날짜에 의존하는 값은 클라이언트 `useEffect`에서 채운다 (`budget.tsx`에서 `month`/`date`를 `null`·빈 값으로 시작하는 이유).
- Tailwind CSS v4는 PostCSS가 아니라 `@tailwindcss/turbopack` 로더로 처리한다 (`next.config.ts`의 `turbopack.rules`). 커스텀 색·글꼴·애니메이션은 `src/app/globals.css`의 `@theme inline`에, 재사용 클래스(`.card`, `.card-head`, `.field`, `.input`, `.navbtn` 등)는 `@layer components`에 정의한다.
- Tailwind가 클래스를 찾을 수 있도록 동적 클래스는 완성된 문자열로 쓴다 (예: `budget.tsx`의 수입/지출 버튼 스타일).
- 이 폴더에 별도 Git 저장소가 있다 (`main` = 파스텔 '꿀꿀 가계부', `dragon` = 시안 '용의 장부'). 바깥 홈 폴더(`C:/Users/student`)에도 저장소가 있으니 이 폴더 밖에서 git 명령을 쓰지 않는다.
- 디자인 토큰의 출처는 `design/dragon_s_ledger_design_system.md`이고, 시안 원본은 `design/dragon_s_ledger/`에 있다. 화면 이미지는 `src/app/assets/dragon/`에 WebP로 줄여 두고 정적 import로 쓴다 (GitHub Pages 하위 경로가 자동으로 붙도록, `/...` 문자열 경로를 쓰지 않는다).
- **GitHub Pages 배포**: `dragon` 브랜치에 push하면 `.github/workflows/pages.yml`이 `GITHUB_PAGES=true`로 정적 빌드(`out/`)해 https://myroommate.github.io/my-budget-supabase/ 에 올린다. 이 모드에서는 `next.config.ts`가 `output: "export"`, `basePath`를 켜고 Cache Components는 끈다(정적 내보내기 미지원). 서버 전용 기능(Route Handler, Server Action, 쿠키 등)을 쓰면 Pages 빌드가 깨진다. 로컬 확인: `GITHUB_PAGES=true npm run build`.

## 구조

단일 페이지 가계부 앱이다. 백엔드 서버 코드 없이 브라우저에서 Supabase에 직접 접속한다.

- `src/app/page.tsx` — 서버 컴포넌트. Supabase origin에 `preconnect`만 하고 `<Budget />`을 렌더링한다.
- `src/app/budget.tsx` — `"use client"` 컴포넌트로 앱의 거의 모든 로직이 여기 있다. 월 단위로 `transactions`를 조회(`date` 범위 + 정렬)하고, 추가·삭제하며, 요약과 분류별 지출 합계를 `useMemo`로 계산한다. 분류 목록(`CATEGORIES`)과 분류별 Material Symbols 아이콘(`CAT_ICON`)도 여기서 정의한다. 삭제 확인은 `<dialog>`로 한다.
- `src/lib/supabase.ts` — 공유 Supabase 클라이언트와 `Transaction` 타입. 환경 변수가 없으면 import 시점에 에러를 던진다.
- `src/app/layout.tsx` — 글꼴 설정 (Noto Serif KR → `font-display`, Noto Sans KR → `font-sans`, Source Code Pro → `font-mono`). Material Symbols 아이콘은 쓰는 이름만 `ICONS`에 적어 받으므로, 새 아이콘을 쓰면 여기에 알파벳 순으로 추가한다.

## Supabase / 데이터

- 환경 변수 (`.env.local`, 형식은 `.env.example` 참고): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- 스키마는 `supabase/migrations/0001_create_transactions.sql`에 있다. 이 파일은 **기록용**이며, 실제 적용은 Supabase MCP(`apply_migration`)로 원격 프로젝트에 했다. 스키마를 바꿀 때는 원격에 적용한 뒤 같은 내용을 새 번호의 마이그레이션 파일로 남긴다.
- `transactions` 테이블의 DB 제약(금액 1~1000억, 분류 1~30자, 메모 200자 이하, `type`은 `income`/`expense`)은 `budget.tsx`의 입력 검증(`MAX_AMOUNT`, `maxLength`)과 맞춰야 한다. `Transaction` 타입도 함께 고친다.
- 로그인 없이 쓰는 임시 구조다. RLS 정책은 anon에게 조회·추가·삭제만 허용하고 UPDATE는 막혀 있다. 수정 기능을 추가하려면 정책부터 바꿔야 한다.
