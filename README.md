# 난토카나레 (Nantokanare)

어떻게든 되겠지! 치이카와(먼작귀) 에피소드를 **태그(캐릭터 등)로 검색**하고, **한국판·일본판 유튜브**로 바로 보는 아카이브.

## 실행

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # 프로덕션 빌드
npm run lint
```

## Supabase 연결

환경변수가 없으면 `src/data/*.ts` 의 Mock 데이터로 동작합니다. 실제 DB를 쓰려면:

1. [supabase.com](https://supabase.com) 에서 프로젝트 생성
2. 대시보드 → **SQL Editor** 에서 순서대로 실행
   - [supabase/migrations/0001_init.sql](supabase/migrations/0001_init.sql) — 테이블, 인덱스, RLS(공개 읽기)
   - [supabase/seed_episodes_ko.sql](supabase/seed_episodes_ko.sql) — 한국판 1~98화 에피소드
   - [supabase/seed_episode_tags.sql](supabase/seed_episode_tags.sql) — 태그 전체 초기화 + 1~26화 태그 연결
3. `.env.example` 을 `.env.local` 로 복사하고 **Project URL** 과 **publishable(anon) key** 입력
4. `npm run dev` 재시작

> `service_role` / secret 키는 `NEXT_PUBLIC_` 변수에 넣지 마세요. 브라우저에 노출됩니다.

데이터는 캐시하지 않고 요청 때마다 DB 에서 읽으므로, 수정하면 바로 반영됩니다.
에피소드 목록은 한 번에 100개씩만 읽습니다(기본 정렬은 회차 내림차순). 필터·검색·정렬은 DB 에서 처리하고, "더 보기" 가 다음 100개를 `/api/episodes` 로 가져옵니다.

## 구조

```
src/
├─ app/
│  ├─ page.tsx                # 메인: 검색 + 태그 필터 + 에피소드 카드
│  ├─ episodes/[id]/page.tsx  # 상세: 한/일 영상 탭, 태그, 이전/다음화
│  └─ admin/                  # 관리자: 에피소드별 해시태그 추가/수정/삭제 (ADMIN_PASSWORD 로그인)
├─ components/                # EpisodeBrowser, TagFilter, EpisodeCard, WatchButtons, VideoTabs
├─ data/                      # tags.ts, episodes.ts  ← Supabase 미설정 시 쓰는 Mock 데이터
├─ lib/
│  ├─ supabase.ts             # 읽기 전용 클라이언트 (env 없으면 null)
│  ├─ data.ts                 # getEpisodePage / getEpisode / getTags 등 (Supabase ↔ Mock, 캐시 없음)
│  └─ episodes.ts             # 필터/검색/집계/유튜브 URL 순수 함수
└─ types/index.ts             # Episode, Tag, EpisodeTag 타입
```

## 데이터 입력

- Supabase **Table Editor** 에서 `tags` → `episodes` → `episode_tags` 순으로 입력합니다.
  - `episodes.youtube_ko_url` / `youtube_jp_url` 은 비워 두면(null) 버튼이 비활성화됩니다.
  - `tags.sort_order` 로 필터 칩 순서를 정합니다.
- ⚠️ 시드/Mock 데이터는 임의 값입니다. `MOCK_*` 유튜브 ID는 실제로 존재하지 않습니다.

## 필터 상태 URL

`/?tags=hachiware,usagi&mode=and&q=카메라&sort=desc` — 결과 페이지를 그대로 공유/북마크할 수 있습니다.
