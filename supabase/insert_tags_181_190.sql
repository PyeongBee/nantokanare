-- 난토카나레 태그: 181~190화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('forest', '숲', array[]::text[], 'place'),
  ('tea-house', '찻집', array[]::text[], 'place'),
  ('curry', '카레', array[]::text[], 'food'),
  ('iron-bars', '철창', array[]::text[], 'object'),
  ('drink', '음료', array[]::text[], 'food'),
  ('vase', '꽃병', array[]::text[], 'object'),
  ('parcel-box', '택배상자', array[]::text[], 'object'),
  ('golden-armor', '황금갑옷', array[]::text[], 'cameo'),
  ('shisa', '시사', array[]::text[], 'character'),
  ('festival', '축제', array[]::text[], 'situation'),
  ('white-bird', '흰새', array[]::text[], 'cameo'),
  ('ribbon', '리본', array[]::text[], 'object'),
  ('cookie', '쿠키', array[]::text[], 'food'),
  ('capsule-beast', '캡슐괴물', array[]::text[], 'cameo'),
  ('tin-can', '깡통', array[]::text[], 'object'),
  ('bubble-wrap', '뽁뽁이', array[]::text[], 'object'),
  ('night-incident', '밤에 일어난 일', array[]::text[], 'story'),
  ('french-toast', '프렌치토스트', array[]::text[], 'food'),
  ('glow-bracelet', '야광팔찌', array[]::text[], 'object'),
  ('ode', '오데', array[]::text[], 'cameo'),
  ('green-monster', '초록괴물', array[]::text[], 'cameo'),
  ('jail-with-ode', '오데와 함께 감옥', array[]::text[], 'story'),
  ('mushroom', '버섯', array[]::text[], 'food'),
  ('basket', '바구니', array[]::text[], 'object'),
  ('jail', '감옥', array[]::text[], 'place');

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
  (181, '치이카와'), (181, '하치와레'), (181, '우사기'), (181, '쿠키'), (181, '깡통'), (181, '택배상자'), (181, '뽁뽁이'),
  (182, '치이카와'), (182, '하치와레'), (182, '우사기'), (182, '밤에 일어난 일'), (182, '캡슐괴물'), (182, '동굴'), (182, '밤하늘'),
  (183, '치이카와'), (183, '하치와레'), (183, '우사기'), (183, '밤에 일어난 일'), (183, '캡슐괴물'), (183, '토벌봉'), (183, '동굴'), (183, '밤하늘'),
  (184, '치이카와'), (184, '하치와레'), (184, '우사기'), (184, '밤에 일어난 일'), (184, '캡슐괴물'), (184, '흰새'), (184, '리본'), (184, '숲'), (184, '밤하늘'),
  (185, '치이카와'), (185, '하치와레'), (185, '우사기'), (185, '밤에 일어난 일'), (185, '캡슐괴물'), (185, '리본'), (185, '토벌봉'), (185, '숲'),
  (186, '치이카와'), (186, '하치와레'), (186, '우사기'), (186, '밤에 일어난 일'), (186, '리본'), (186, '꽃병'), (186, '토벌봉'), (186, '카메라'), (186, '동굴'),
  (187, '시사'), (187, '갑옷'), (187, '황금갑옷'), (187, '프렌치토스트'), (187, '음료'), (187, '찻집'),
  (188, '치이카와'), (188, '하치와레'), (188, '우사기'), (188, '갑옷'), (188, '야광팔찌'), (188, '축제'), (188, '낮잠'),
  (189, '치이카와'), (189, '하치와레'), (189, '우사기'), (189, '오데'), (189, '초록괴물'), (189, '오데와 함께 감옥'), (189, '버섯'), (189, '바구니'), (189, '숲'), (189, '동굴'),
  (190, '치이카와'), (190, '하치와레'), (190, '우사기'), (190, '오데'), (190, '초록괴물'), (190, '오데와 함께 감옥'), (190, '철창'), (190, '감옥'), (190, '카레');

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
where e.anime_ep between 181 and 190
group by e.anime_ep
order by e.anime_ep;
