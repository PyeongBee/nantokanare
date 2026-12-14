-- 난토카나레 태그: 81~90화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('forest', '숲', array[]::text[], 'place'),
  ('sweat', '땀', array[]::text[], 'situation'),
  ('book', '책', array[]::text[], 'object'),
  ('studying', '공부', array[]::text[], 'action'),
  ('house', '집', array[]::text[], 'place'),
  ('lantern', '등불', array[]::text[], 'object'),
  ('reward-pouch', '보수주머니', array[]::text[], 'object'),
  ('report-office', '보고소', array[]::text[], 'place'),
  ('photo', '사진', array[]::text[], 'object'),
  ('film', '필름', array[]::text[], 'object'),
  ('macaroni', '마카로니', array[]::text[], 'food'),
  ('takoyaki', '타코야키', array[]::text[], 'food'),
  ('ice-cream', '아이스크림', array[]::text[], 'food'),
  ('wooden-stick', '나무막대', array[]::text[], 'object'),
  ('kendama-man', '죽방울 아저씨', array[]::text[], 'cameo'),
  ('kendama', '죽방울', array[]::text[], 'object'),
  ('switch-arc', '스위치', array[]::text[], 'story'),
  ('button', '버튼', array[]::text[], 'object'),
  ('red-berry', '빨간 열매', array[]::text[], 'food'),
  ('baby-monkey', '아기원숭이', array[]::text[], 'cameo'),
  ('iron-bars', '철창', array[]::text[], 'object'),
  ('kitsune-udon', '유부우동', array[]::text[], 'food'),
  ('honeybee', '꿀벌', array[]::text[], 'cameo'),
  ('brown-monster', '갈색괴물', array[]::text[], 'cameo');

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
  (81, '치이카와'), (81, '하치와레'), (81, '우사기'), (81, '카메라'), (81, '필름'), (81, '사진'), (81, '동굴'),
  (82, '치이카와'), (82, '하치와레'), (82, '잠옷'), (82, '마카로니'), (82, '등불'), (82, '동굴'), (82, '밤하늘'), (82, '빛나는버섯'),
  (83, '치이카와'), (83, '하치와레'), (83, '보수주머니'), (83, '타코야키'), (83, '보고소'), (83, '집'), (83, '땀'),
  (84, '치이카와'), (84, '하치와레'), (84, '우사기'), (84, '갑옷'), (84, '아이스크림'), (84, '나무막대'), (84, '죽방울 아저씨'), (84, '죽방울'),
  (85, '치이카와'), (85, '하치와레'), (85, '우사기'), (85, '스위치'), (85, '버튼'), (85, '빨간 열매'), (85, '숲'), (85, '동굴'),
  (86, '치이카와'), (86, '하치와레'), (86, '우사기'), (86, '스위치'), (86, '아기원숭이'), (86, '버튼'), (86, '철창'), (86, '동굴'),
  (87, '치이카와'), (87, '하치와레'), (87, '스위치'), (87, '아기원숭이'), (87, '동굴'), (87, '집'), (87, '책'), (87, '공부'), (87, '토벌봉'), (87, '눈물'),
  (88, '치이카와'), (88, '하치와레'), (88, '우사기'), (88, '스위치'), (88, '아기원숭이'), (88, '유부우동'), (88, '숲'), (88, '동굴'),
  (89, '치이카와'), (89, '스위치'), (89, '아기원숭이'), (89, '꿀벌'), (89, '책'), (89, '공부'), (89, '토벌봉'), (89, '집'),
  (90, '치이카와'), (90, '하치와레'), (90, '스위치'), (90, '아기원숭이'), (90, '갈색괴물'), (90, '토벌봉'), (90, '토벌'), (90, '집'), (90, '숲');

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
where e.anime_ep between 81 and 90
group by e.anime_ep
order by e.anime_ep;
