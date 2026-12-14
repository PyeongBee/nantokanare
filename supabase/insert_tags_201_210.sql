-- 난토카나레 태그: 201~210화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('forest', '숲', array[]::text[], 'place'),
  ('weeding-exam', '제초검정', array[]::text[], 'story'),
  ('certificate', '자격증', array[]::text[], 'object'),
  ('soup', '수프', array[]::text[], 'food'),
  ('drink', '음료', array[]::text[], 'food'),
  ('dessert', '디저트', array[]::text[], 'food'),
  ('riverside', '강가', array[]::text[], 'place'),
  ('cookbook', '요리책', array[]::text[], 'object'),
  ('course-meal', '코스 요리', array[]::text[], 'story'),
  ('noodles', '국수', array[]::text[], 'food'),
  ('slot-game', '슬롯 게임', array[]::text[], 'story'),
  ('slot-machine', '슬롯머신', array[]::text[], 'object'),
  ('arcade', '게임센터', array[]::text[], 'place'),
  ('mirror', '거울', array[]::text[], 'object'),
  ('rice', '밥', array[]::text[], 'food'),
  ('usagi-house', '우사기의 집', array[]::text[], 'place'),
  ('photo-book', '사진집', array[]::text[], 'object');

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
  (201, '치이카와'), (201, '하치와레'), (201, '우사기'), (201, '코스 요리'), (201, '요리책'), (201, '국수'), (201, '디저트'), (201, '동굴'),
  (202, '치이카와'), (202, '하치와레'), (202, '우사기'), (202, '슬롯 게임'), (202, '슬롯머신'), (202, '게임센터'),
  (203, '치이카와'), (203, '우사기'), (203, '슬롯 게임'), (203, '거울'), (203, '밥'), (203, '음료'), (203, '우사기의 집'), (203, '동굴'),
  (204, '치이카와'), (204, '하치와레'), (204, '우사기'), (204, '슬롯 게임'), (204, '라멘'), (204, '로우식당'),
  (205, '치이카와'), (205, '하치와레'), (205, '우사기'), (205, '갑옷'), (205, '슬롯 게임'), (205, '강가'), (205, '노래'),
  (206, '치이카와'), (206, '하치와레'), (206, '우사기'), (206, '슬롯 게임'), (206, '제초검정'), (206, '푸딩'), (206, '자격증'), (206, '우사기의 집'),
  (207, '치이카와'), (207, '하치와레'), (207, '우사기'), (207, '슬롯 게임'), (207, '사진집'), (207, '자격증'), (207, '수프'), (207, '동굴'),
  (208, '치이카와'), (208, '하치와레'), (208, '우사기'), (208, '모몽가'), (208, '슬롯 게임'), (208, '눈물'), (208, '숲'), (208, '게임센터'),
  (209, '치이카와'), (209, '하치와레'), (209, '우사기'), (209, '슬롯 게임'), (209, '슬롯머신'), (209, '게임센터'),
  (210, '치이카와'), (210, '하치와레'), (210, '우사기'), (210, '슬롯 게임'), (210, '슬롯머신'), (210, '게임센터'), (210, '노래');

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
where e.anime_ep between 201 and 210
group by e.anime_ep
order by e.anime_ep;
