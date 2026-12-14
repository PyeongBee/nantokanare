-- 난토카나레 태그: 추가분만 넣는 스크립트
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행. (일부만 선택하지 말 것)
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.
--
-- 사용법
--   A) 이미 있는 태그를 회차에 붙이기 → 아래 2)의 _links 에만 한 줄 추가
--   B) 새 태그를 만들어서 붙이기     → 1)의 _new_tags 와 2)의 _links 에 둘 다 추가
-- 이 파일은 맨 아래 예시 줄(null)만 있으면 아무 것도 추가하지 않습니다.

begin;

-- 1) 새 태그 (필요할 때만) — id 는 기존 태그 id 와 겹치면 안 됩니다.
--    카테고리: character / place / object / food / cameo / story / action / situation
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  -- ('new-tag-id', '새 태그명', array[]::text[], 'object'),
  (null, null, array[]::text[], null);

insert into public.tags (id, name_ko, aliases, category, sort_order)
select n.id, n.name_ko, n.aliases, n.category, 100
from _new_tags n
where n.id is not null and not exists (
  select 1 from public.tags t
  where t.name_ko = n.name_ko or n.name_ko = any(t.aliases) or t.name_ko = any(n.aliases)
)
on conflict (id) do nothing;

-- 2) 회차별 태그 연결 (회차 번호 = episodes.anime_ep)
--    마지막 줄 뒤에는 쉼표 없이 ; 로 끝냅니다.
create temporary table _links (ep int, name text) on commit drop;
insert into _links values
  (53, '얼굴마크'),
  -- (126, '과자'),
  (null, null);

create temporary table _resolved on commit drop as
select l.ep, l.name, e.id as episode_id, t.id as tag_id
from _links l
left join public.episodes e on e.anime_ep = l.ep
left join lateral (
  select tg.id from public.tags tg
  where tg.name_ko = l.name or l.name = any(tg.aliases)
     or exists (select 1 from _new_tags n where n.name_ko = l.name and tg.name_ko = any(n.aliases))
  order by (tg.name_ko = l.name) desc, tg.sort_order, tg.id
  limit 1
) t on true
where l.ep is not null;

-- 하나라도 못 찾으면 전체 취소
do $$
declare missing text;
begin
  select string_agg(ep || '화:' || name, ', ') into missing
  from _resolved where episode_id is null or tag_id is null;
  if missing is not null then
    raise exception '회차 또는 태그를 찾지 못했습니다: %', missing;
  end if;
end $$;

insert into public.episode_tags (episode_id, tag_id)
select episode_id, tag_id from _resolved
on conflict (episode_id, tag_id) do nothing;

commit;

-- 확인용: 아래 괄호에 방금 추가한 회차 번호를 적으세요. (예: 122, 126)
select e.anime_ep, count(*) as tag_count, string_agg(t.name_ko, ', ' order by t.sort_order, t.name_ko) as tags
from public.episodes e
join public.episode_tags et on et.episode_id = e.id
join public.tags t on t.id = et.tag_id
where e.anime_ep in (0)
group by e.anime_ep
order by e.anime_ep;
