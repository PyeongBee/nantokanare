-- 난토카나레 태그: 221~230화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('computer', '컴퓨터', array[]::text[], 'object'),
  ('field', '들판', array[]::text[], 'place'),
  ('black-meteor', '검은 별똥별', array[]::text[], 'story'),
  ('morning-roll', '모닝빵', array[]::text[], 'food'),
  ('alarm-clock', '알람시계', array[]::text[], 'object'),
  ('black-star', '검은별', array[]::text[], 'cameo'),
  ('apple', '사과', array[]::text[], 'food'),
  ('hammer', '망치', array[]::text[], 'object'),
  ('pc-cafe', 'PC방', array[]::text[], 'place'),
  ('bleach', '표백제', array[]::text[], 'object');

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
  (221, '치이카와'), (221, '하치와레'), (221, '우사기'), (221, '검은 별똥별'), (221, '검은별'), (221, '잠옷'), (221, '사과'), (221, '알람시계'), (221, '밤하늘'),
  (222, '치이카와'), (222, '하치와레'), (222, '우사기'), (222, '검은 별똥별'), (222, '검은별'), (222, '알람시계'), (222, '낮잠'), (222, '들판'),
  (223, '치이카와'), (223, '하치와레'), (223, '우사기'), (223, '검은 별똥별'), (223, '검은별'), (223, '알람시계'), (223, '모닝빵'), (223, '들판'), (223, '밤하늘'),
  (224, '치이카와'), (224, '하치와레'), (224, '우사기'), (224, '검은 별똥별'), (224, '검은별'), (224, '알람시계'), (224, '눈물'),
  (225, '치이카와'), (225, '하치와레'), (225, '우사기'), (225, '검은 별똥별'), (225, '검은별'), (225, '알람시계'), (225, '카메라'), (225, '망치'), (225, '눈물'),
  (226, '치이카와'), (226, '하치와레'), (226, '우사기'), (226, '검은 별똥별'), (226, '잠옷'), (226, '알람시계'), (226, '망치'),
  (227, '치이카와'), (227, '하치와레'), (227, '우사기'), (227, '검은 별똥별'), (227, '잠옷'), (227, '카메라'), (227, '눈물'), (227, '들판'),
  (228, '치이카와'), (228, '하치와레'), (228, '우사기'), (228, '검은 별똥별'), (228, '검은별'), (228, '잠옷'), (228, '알람시계'),
  (229, '치이카와'), (229, '검은 별똥별'), (229, '검은별'), (229, '컴퓨터'), (229, 'PC방'),
  (230, '치이카와'), (230, '검은 별똥별'), (230, '컴퓨터'), (230, '표백제'), (230, 'PC방');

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
where e.anime_ep between 221 and 230
group by e.anime_ep
order by e.anime_ep;
