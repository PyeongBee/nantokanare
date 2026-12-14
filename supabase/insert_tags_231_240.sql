-- 난토카나레 태그: 231~239화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('forest', '숲', array[]::text[], 'place'),
  ('weeding-exam', '제초검정', array[]::text[], 'story'),
  ('rice-ball', '주먹밥', array[]::text[], 'food'),
  ('leaf', '나뭇잎', array[]::text[], 'object'),
  ('rain', '비', array[]::text[], 'situation'),
  ('soup', '수프', array[]::text[], 'food'),
  ('umbrella', '우산', array[]::text[], 'object'),
  ('bathing', '목욕', array[]::text[], 'situation'),
  ('field', '들판', array[]::text[], 'place'),
  ('rice', '밥', array[]::text[], 'food'),
  ('black-meteor', '검은 별똥별', array[]::text[], 'story'),
  ('alarm-clock', '알람시계', array[]::text[], 'object'),
  ('black-star', '검은별', array[]::text[], 'cameo'),
  ('bleach', '표백제', array[]::text[], 'object'),
  ('sweet-red-bean-soup', '단팥죽', array[]::text[], 'food'),
  ('soba', '메밀국수', array[]::text[], 'food'),
  ('rice-cake', '떡', array[]::text[], 'food'),
  ('futon', '이불', array[]::text[], 'object'),
  ('hachiware-day', '가르마의 하루', array[]::text[], 'story'),
  ('hat', '모자', array[]::text[], 'object');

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
  (231, '치이카와'), (231, '검은 별똥별'), (231, '검은별'), (231, '알람시계'), (231, '표백제'),
  (232, '치이카와'), (232, '하치와레'), (232, '우사기'), (232, '검은 별똥별'), (232, '검은별'), (232, '표백제'), (232, '밤하늘'),
  (233, '치이카와'), (233, '하치와레'), (233, '우사기'), (233, '검은 별똥별'), (233, '검은별'), (233, '알람시계'), (233, '우산'), (233, '밤하늘'),
  (234, '치이카와'), (234, '하치와레'), (234, '우사기'), (234, '검은 별똥별'), (234, '우산'), (234, '나뭇잎'), (234, '비'), (234, '들판'),
  (235, '치이카와'), (235, '하치와레'), (235, '우사기'), (235, '모몽가'), (235, '검은 별똥별'), (235, '우산'), (235, '나뭇잎'), (235, '주먹밥'), (235, '비'), (235, '들판'), (235, '숲'),
  (236, '치이카와'), (236, '하치와레'), (236, '우사기'), (236, '쿠리만쥬'), (236, '갑옷'), (236, '단팥죽'), (236, '메밀국수'), (236, '떡'), (236, '잠옷'), (236, '밤하늘'),
  (237, '치이카와'), (237, '하치와레'), (237, '모몽가'), (237, '목욕'), (237, '이불'), (237, '동굴'), (237, '들판'),
  (238, '하치와레'), (238, '가르마의 하루'), (238, '제초검정'), (238, '밥'), (238, '수프'), (238, '토벌봉'), (238, '동굴'),
  (239, '치이카와'), (239, '하치와레'), (239, '우사기'), (239, '갑옷'), (239, '가르마의 하루'), (239, '모자'), (239, '동굴'), (239, '들판');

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
where e.anime_ep between 231 and 239
group by e.anime_ep
order by e.anime_ep;
