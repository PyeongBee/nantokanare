-- 난토카나레 태그: 101~110화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('forest', '숲', array[]::text[], 'place'),
  ('rakko', '랏코', array['라코', '해달']::text[], 'character'),
  ('car', '자동차', array[]::text[], 'object'),
  ('imagination', '상상', array[]::text[], 'situation'),
  ('weeding-exam', '제초검정', array[]::text[], 'story'),
  ('book', '책', array[]::text[], 'object'),
  ('studying', '공부', array[]::text[], 'action'),
  ('house', '집', array[]::text[], 'place'),
  ('exam-hall', '시험장', array[]::text[], 'place'),
  ('exam-results', '합격발표', array[]::text[], 'situation'),
  ('rain', '비', array[]::text[], 'situation'),
  ('ice-cream', '아이스크림', array[]::text[], 'food'),
  ('bread', '빵', array[]::text[], 'food'),
  ('computer', '컴퓨터', array[]::text[], 'object'),
  ('drive', '드라이브', array[]::text[], 'story'),
  ('rest-area', '휴게소', array[]::text[], 'place'),
  ('vending-machine', '자판기', array[]::text[], 'object'),
  ('drink', '음료', array[]::text[], 'food'),
  ('statue', '동상', array[]::text[], 'object'),
  ('meat', '고기', array[]::text[], 'food'),
  ('cola', '콜라', array[]::text[], 'food'),
  ('jam-toast', '잼토스트', array[]::text[], 'food'),
  ('fan-letter', '팬레터', array[]::text[], 'object'),
  ('fried-chicken', '닭튀김', array[]::text[], 'food'),
  ('lemon', '레몬', array[]::text[], 'food'),
  ('umbrella', '우산', array[]::text[], 'object'),
  ('candy', '사탕', array[]::text[], 'food'),
  ('doodling', '낙서', array[]::text[], 'action'),
  ('vase', '꽃병', array[]::text[], 'object');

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
  (101, '치이카와'), (101, '하치와레'), (101, '랏코'), (101, '드라이브'), (101, '자동차'), (101, '휴게소'), (101, '자판기'), (101, '음료'),
  (102, '치이카와'), (102, '하치와레'), (102, '랏코'), (102, '드라이브'), (102, '자동차'), (102, '휴게소'), (102, '아이스크림'), (102, '동상'),
  (103, '치이카와'), (103, '하치와레'), (103, '우사기'), (103, '쿠리만쥬'), (103, '피시방'), (103, '컴퓨터'), (103, '고기'), (103, '콜라'),
  (104, '우사기'), (104, '모몽가'), (104, '빵'), (104, '잼토스트'), (104, '숲'), (104, '상상'),
  (105, '치이카와'), (105, '하치와레'), (105, '우사기'), (105, '갑옷'), (105, '팬레터'), (105, '잠옷'), (105, '시장'), (105, '닭튀김'), (105, '레몬'),
  (106, '치이카와'), (106, '하치와레'), (106, '포쉐트'), (106, '카메라'), (106, '우산'), (106, '비'), (106, '집'),
  (107, '치이카와'), (107, '하치와레'), (107, '제초검정'), (107, '책'), (107, '공부'), (107, '사탕'), (107, '집'), (107, '시험장'),
  (108, '치이카와'), (108, '하치와레'), (108, '제초검정'), (108, '낙서'), (108, '상상'), (108, '라멘'), (108, '동굴'), (108, '밤하늘'), (108, '꽃병'),
  (109, '치이카와'), (109, '하치와레'), (109, '제초검정'), (109, '합격발표'), (109, '시험장'), (109, '라멘'),
  (110, '치이카와'), (110, '하치와레'), (110, '제초검정'), (110, '탕후루'), (110, '공부'), (110, '낙서'), (110, '라멘'), (110, '집'), (110, '밤하늘');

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
where e.anime_ep between 101 and 110
group by e.anime_ep
order by e.anime_ep;
