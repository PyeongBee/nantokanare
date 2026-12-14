-- 난토카나레 태그: 191~200화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('forest', '숲', array[]::text[], 'place'),
  ('used-bookstore', '헌책방', array[]::text[], 'place'),
  ('rice-ball', '주먹밥', array[]::text[], 'food'),
  ('iron-bars', '철창', array[]::text[], 'object'),
  ('soup', '수프', array[]::text[], 'food'),
  ('ode', '오데', array[]::text[], 'cameo'),
  ('green-monster', '초록괴물', array[]::text[], 'cameo'),
  ('jail-with-ode', '오데와 함께 감옥', array[]::text[], 'story'),
  ('mushroom', '버섯', array[]::text[], 'food'),
  ('jail', '감옥', array[]::text[], 'place'),
  ('chicken', '치킨', array[]::text[], 'food'),
  ('cookbook', '요리책', array[]::text[], 'object'),
  ('spoon', '숟가락', array[]::text[], 'object'),
  ('letter', '편지', array[]::text[], 'object'),
  ('card-game', '카드게임', array[]::text[], 'object'),
  ('hamburger', '햄버거', array[]::text[], 'food'),
  ('wildflower', '들꽃', array[]::text[], 'object'),
  ('loudspeaker', '확성기', array[]::text[], 'object'),
  ('field', '들판', array[]::text[], 'place'),
  ('course-meal', '코스 요리', array[]::text[], 'story'),
  ('pasta', '파스타', array[]::text[], 'food');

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
  (191, '치이카와'), (191, '하치와레'), (191, '우사기'), (191, '오데'), (191, '초록괴물'), (191, '오데와 함께 감옥'), (191, '감옥'), (191, '철창'), (191, '수프'),
  (192, '치이카와'), (192, '하치와레'), (192, '우사기'), (192, '오데'), (192, '초록괴물'), (192, '오데와 함께 감옥'), (192, '감옥'), (192, '수프'), (192, '치킨'), (192, '요리책'),
  (193, '치이카와'), (193, '하치와레'), (193, '우사기'), (193, '오데'), (193, '초록괴물'), (193, '오데와 함께 감옥'), (193, '감옥'), (193, '철창'), (193, '숟가락'),
  (194, '치이카와'), (194, '하치와레'), (194, '우사기'), (194, '오데'), (194, '초록괴물'), (194, '오데와 함께 감옥'), (194, '감옥'), (194, '철창'), (194, '숲'),
  (195, '치이카와'), (195, '하치와레'), (195, '우사기'), (195, '오데'), (195, '오데와 함께 감옥'), (195, '주먹밥'), (195, '편지'), (195, '숲'), (195, '동굴'),
  (196, '모몽가'), (196, '치이카와'), (196, '하치와레'), (196, '오데'), (196, '초록괴물'), (196, '오데와 함께 감옥'), (196, '버섯'), (196, '수프'), (196, '감옥'),
  (197, '모몽가'), (197, '오데'), (197, '초록괴물'), (197, '오데와 함께 감옥'), (197, '카드게임'), (197, '햄버거'), (197, '수프'), (197, '감옥'),
  (198, '모몽가'), (198, '오데'), (198, '초록괴물'), (198, '오데와 함께 감옥'), (198, '감옥'), (198, '철창'),
  (199, '치이카와'), (199, '하치와레'), (199, '들꽃'), (199, '확성기'), (199, '들판'), (199, '노래'),
  (200, '치이카와'), (200, '하치와레'), (200, '우사기'), (200, '코스 요리'), (200, '요리책'), (200, '파스타'), (200, '헌책방');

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
where e.anime_ep between 191 and 200
group by e.anime_ep
order by e.anime_ep;
