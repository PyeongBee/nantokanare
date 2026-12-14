-- 난토카나레 태그: 141~150화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('photo', '사진', array[]::text[], 'object'),
  ('rain', '비', array[]::text[], 'situation'),
  ('golden-armor', '황금갑옷', array[]::text[], 'cameo'),
  ('gray-friend', '회색친구', array[]::text[], 'cameo'),
  ('honey-man-fest', '꿀맛맨 축제', array[]::text[], 'story'),
  ('honey-man', '꿀맛맨', array[]::text[], 'cameo'),
  ('stage', '공연장', array[]::text[], 'place'),
  ('festival', '축제', array[]::text[], 'situation'),
  ('raincoat', '비옷', array[]::text[], 'object'),
  ('making', '만들기', array[]::text[], 'action'),
  ('molting', '털갈이', array[]::text[], 'situation'),
  ('pajama-partys', '파자마 파티스', array[]::text[], 'story'),
  ('white-bird', '흰새', array[]::text[], 'cameo'),
  ('potato-festival', '감자 축제', array[]::text[], 'situation');

insert into public.tags (id, name_ko, aliases, category, sort_order)
select n.id, n.name_ko, n.aliases, n.category, 100
from _new_tags n
where n.id is not null and not exists (
  select 1 from public.tags t
  where t.name_ko = n.name_ko or n.name_ko = any(t.aliases) or t.name_ko = any(n.aliases)
)
on conflict (id) do nothing;

-- 2) 회차별 태그 연결 (회차 번호 = episodes.anime_ep)
create temporary table _links (ep int, name text) on commit drop;
insert into _links values
  (141, '치이카와'), (141, '하치와레'), (141, '우사기'), (141, '갑옷'), (141, '꿀맛맨 축제'), (141, '꿀맛맨'), (141, '카메라'), (141, '사진'), (141, '눈물'),
  (142, '치이카와'), (142, '하치와레'), (142, '우사기'), (142, '갑옷'), (142, '비'), (142, '비옷'),
  (143, '치이카와'), (143, '하치와레'), (143, '갑옷'), (143, '만들기'), (143, '털갈이'),
  (144, '갑옷'), (144, '회색친구'), (144, '파자마 파티스'), (144, '잠옷'),
  (145, '치이카와'), (145, '하치와레'), (145, '갑옷'), (145, '회색친구'), (145, '황금갑옷'), (145, '파자마 파티스'), (145, '잠옷'), (145, '노래'),
  (146, '치이카와'), (146, '하치와레'), (146, '갑옷'), (146, '회색친구'), (146, '흰새'), (146, '파자마 파티스'), (146, '잠옷'),
  (147, '치이카와'), (147, '하치와레'), (147, '회색친구'), (147, '파자마 파티스'), (147, '잠옷'), (147, '축제'), (147, '눈물'),
  (148, '치이카와'), (148, '하치와레'), (148, '우사기'), (148, '회색친구'), (148, '파자마 파티스'), (148, '잠옷'), (148, '춤'),
  (149, '치이카와'), (149, '하치와레'), (149, '회색친구'), (149, '파자마 파티스'), (149, '춤'),
  (150, '치이카와'), (150, '하치와레'), (150, '우사기'), (150, '회색친구'), (150, '파자마 파티스'), (150, '잠옷'), (150, '감자 축제'), (150, '공연장'), (150, '춤');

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
) t on true;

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

-- 확인용
select e.anime_ep, count(*) as tag_count, string_agg(t.name_ko, ', ' order by t.sort_order, t.name_ko) as tags
from public.episodes e
join public.episode_tags et on et.episode_id = e.id
join public.tags t on t.id = et.tag_id
where e.anime_ep between 141 and 150
group by e.anime_ep
order by e.anime_ep;
