-- 난토카나레 태그: 61~70화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('forest', '숲', array[]::text[], 'place'),
  ('eating', '식사', array[]::text[], 'action'),
  ('weeding-exam', '제초검정', array[]::text[], 'story'),
  ('book', '책', array[]::text[], 'object'),
  ('rice-ball', '주먹밥', array[]::text[], 'food'),
  ('exam-hall', '시험장', array[]::text[], 'place'),
  ('certificate', '자격증', array[]::text[], 'object'),
  ('exam-results', '합격발표', array[]::text[], 'situation'),
  ('exam-pass', '합격', array[]::text[], 'situation'),
  ('exam-fail', '불합격', array[]::text[], 'situation'),
  ('exam-ticket', '수험표', array[]::text[], 'object'),
  ('cat-cookie', '고양이쿠키', array[]::text[], 'food'),
  ('celebration', '축하', array[]::text[], 'action'),
  ('grass-sack', '풀자루', array[]::text[], 'object'),
  ('reward-pouch', '보수주머니', array[]::text[], 'object'),
  ('grass-buying-station', '풀매입소', array[]::text[], 'place'),
  ('knuckle-duster', '너클더스터', array[]::text[], 'object'),
  ('rice-cooker', '밥솥', array[]::text[], 'object'),
  ('white-rice', '흰쌀밥', array[]::text[], 'food'),
  ('furikake', '후리카케', array[]::text[], 'food'),
  ('mochi', '찹쌀떡', array[]::text[], 'food'),
  ('curry', '카레', array[]::text[], 'food'),
  ('salmon-jerky', '연어 육포', array[]::text[], 'food'),
  ('foxtail-grass', '강아지풀', array[]::text[], 'object'),
  ('playing', '놀이', array[]::text[], 'action'),
  ('three-star-restaurant', '별 3개 레스토랑', array[]::text[], 'place'),
  ('reward-raise', '보수 인상', array[]::text[], 'situation'),
  ('trudging', '터벅터벅', array[]::text[], 'action'),
  ('danger-grass', '위험초', array['위험한 풀']::text[], 'object'),
  ('surprise', '놀람', array[]::text[], 'situation'),
  ('report-office', '보고소', array[]::text[], 'place');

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
  (61, '치이카와'), (61, '하치와레'), (61, '제초검정'), (61, '합격발표'), (61, '합격'), (61, '불합격'), (61, '수험표'), (61, '시험장'),
  (62, '치이카와'), (62, '하치와레'), (62, '제초검정'), (62, '로우식당'), (62, '동굴'), (62, '터벅터벅'), (62, '주먹밥'), (62, '자격증'),
  (63, '치이카와'), (63, '하치와레'), (63, '제초검정'), (63, '고양이쿠키'), (63, '책'), (63, '축하'), (63, '눈물'), (63, '동굴'),
  (64, '하치와레'), (64, '갑옷'), (64, '풀자루'), (64, '보수주머니'), (64, '풀매입소'), (64, '위험초'), (64, '놀람'),
  (65, '치이카와'), (65, '하치와레'), (65, '우사기'), (65, '갑옷'), (65, '너클더스터'), (65, '포쉐트'), (65, '시장'),
  (66, '우사기'), (66, '모몽가'), (66, '밥솥'), (66, '흰쌀밥'), (66, '숲'),
  (67, '치이카와'), (67, '하치와레'), (67, '우사기'), (67, '후리카케'), (67, '흰쌀밥'), (67, '밥솥'), (67, '식사'), (67, '숲'),
  (68, '치이카와'), (68, '하치와레'), (68, '우사기'), (68, '모몽가'), (68, '갑옷'), (68, '찹쌀떡'), (68, '흰쌀밥'), (68, '밥솥'), (68, '숲'),
  (69, '치이카와'), (69, '우사기'), (69, '모몽가'), (69, '쿠리만쥬'), (69, '흰쌀밥'), (69, '밥솥'), (69, '카레'), (69, '연어 육포'), (69, '강아지풀'), (69, '놀이'), (69, '숲'),
  (70, '치이카와'), (70, '하치와레'), (70, '갑옷'), (70, '별 3개 레스토랑'), (70, '식사'), (70, '보수 인상'), (70, '보수주머니'), (70, '토벌봉'), (70, '보고소');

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
where e.anime_ep between 61 and 70
group by e.anime_ep
order by e.anime_ep;
