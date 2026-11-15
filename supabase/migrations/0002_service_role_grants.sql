-- 유튜브 자동 동기화(/api/cron/sync-youtube)가 service_role(secret) 키로 episodes 를 읽고 쓰려면 테이블 권한이 필요하다.
-- 0001 은 anon/authenticated 에게만 권한을 줬고, "Automatically expose new tables" 를 끈 프로젝트에서는
-- service_role 에게도 자동 권한이 없어 `permission denied for table episodes` 가 난다.
-- service_role 은 RLS 를 우회하므로 정책은 추가하지 않는다. 서버(비공개 키)에서만 쓰이는 역할이다.
-- Supabase 대시보드 → SQL Editor 에 붙여넣어 실행하면 된다. 여러 번 실행해도 안전하다.

grant select, insert, update, delete on public.tags, public.episodes, public.episode_tags to service_role;
