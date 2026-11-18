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

조회 결과는 `use cache`(1분)로 캐시됩니다. 데이터를 수정한 뒤 최대 1분 뒤 반영되며,
관리자 기능을 만들면 `revalidateTag("episodes")` / `revalidateTag("tags")` 로 즉시 갱신할 수 있습니다.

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
│  ├─ data.ts                 # getEpisodes / getEpisode / getTags (Supabase ↔ Mock, 캐시)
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
