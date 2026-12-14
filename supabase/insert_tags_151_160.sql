-- 난토카나레 태그: 151~160화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('lantern', '등불', array[]::text[], 'object'),
  ('rain', '비', array[]::text[], 'situation'),
  ('soup', '수프', array[]::text[], 'food'),
  ('vase', '꽃병', array[]::text[], 'object'),
  ('parcel-box', '택배상자', array[]::text[], 'object'),
  ('golden-armor', '황금갑옷', array[]::text[], 'cameo'),
  ('dessert', '디저트', array[]::text[], 'food'),
  ('gray-friend', '회색친구', array[]::text[], 'cameo'),
  ('stage', '공연장', array[]::text[], 'place'),
  ('pajama-partys', '파자마 파티스', array[]::text[], 'story'),
  ('white-bird', '흰새', array[]::text[], 'cameo'),
  ('flashlight', '손전등', array[]::text[], 'object'),
  ('broom', '빗자루', array[]::text[], 'object'),
  ('sky', '하늘', array[]::text[], 'place'),
  ('zoning-out', '멍때리기', array[]::text[], 'action'),
  ('cherry-blossom', '벚꽃', array[]::text[], 'place'),
  ('sandwich', '샌드위치', array[]::text[], 'food'),
  ('praised-ribbon', '칭찬받은 리본', array[]::text[], 'story'),
  ('ribbon', '리본', array[]::text[], 'object'),
  ('riverside', '강가', array[]::text[], 'place'),
  ('braised-fish', '생선조림', array[]::text[], 'food');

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
  (151, '치이카와'), (151, '회색친구'), (151, '파자마 파티스'), (151, '손전등'), (151, '밤하늘'), (151, '낮잠'),
  (152, '치이카와'), (152, '하치와레'), (152, '우사기'), (152, '회색친구'), (152, '흰새'), (152, '파자마 파티스'), (152, '잠옷'), (152, '공연장'),
  (153, '치이카와'), (153, '하치와레'), (153, '우사기'), (153, '갑옷'), (153, '회색친구'), (153, '흰새'), (153, '황금갑옷'), (153, '파자마 파티스'), (153, '잠옷'), (153, '빗자루'), (153, '공연장'),
  (154, '치이카와'), (154, '하치와레'), (154, '우사기'), (154, '흰새'), (154, '파자마 파티스'), (154, '잠옷'), (154, '빗자루'), (154, '토벌'),
  (155, '치이카와'), (155, '하치와레'), (155, '우사기'), (155, '갑옷'), (155, '회색친구'), (155, '황금갑옷'), (155, '파자마 파티스'), (155, '잠옷'), (155, '노래'), (155, '춤'), (155, '공연장'),
  (156, '치이카와'), (156, '하치와레'), (156, '하늘'), (156, '멍때리기'),
  (157, '모몽가'), (157, '갑옷'), (157, '회색친구'), (157, '벚꽃'),
  (158, '치이카와'), (158, '하치와레'), (158, '우사기'), (158, '갑옷'), (158, '황금갑옷'), (158, '동굴'), (158, '비'), (158, '택배상자'), (158, '등불'), (158, '디저트'),
  (159, '하치와레'), (159, '갑옷'), (159, '황금갑옷'), (159, '동굴'), (159, '비'), (159, '샌드위치'), (159, '수프'), (159, '꽃병'),
  (160, '치이카와'), (160, '하치와레'), (160, '우사기'), (160, '칭찬받은 리본'), (160, '리본'), (160, '꽃병'), (160, '강가'), (160, '동굴'), (160, '생선조림');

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
where e.anime_ep between 151 and 160
group by e.anime_ep
order by e.anime_ep;
