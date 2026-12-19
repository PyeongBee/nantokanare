-- 난토카나레 태그: 121~130화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('forest', '숲', array[]::text[], 'place'),
  ('certificate', '자격증', array[]::text[], 'object'),
  ('computer', '컴퓨터', array[]::text[], 'object'),
  ('golden-armor', '황금갑옷', array[]::text[], 'cameo'),
  ('autumn-leaf-trip', '단풍놀이', array[]::text[], 'story'),
  ('maple-forest', '단풍숲', array[]::text[], 'place'),
  ('guitar', '기타', array[]::text[], 'object'),
  ('dango', '경단', array[]::text[], 'food'),
  ('maple-leaf', '단풍잎', array[]::text[], 'object'),
  ('shisa', '시사', array[]::text[], 'character'),
  ('super-part-timer', '슈퍼 아르바이터', array[]::text[], 'story'),
  ('sweet-potato-bread', '고구마빵', array[]::text[], 'food'),
  ('gray-friend', '회색친구', array[]::text[], 'cameo'),
  ('workshop', '작업장', array[]::text[], 'place'),
  ('snacks', '과자', array[]::text[], 'food'),
  ('frog-pouch', '개구리지갑', array[]::text[], 'object'),
  ('big-subjugation', '커다란 토벌', array[]::text[], 'story'),
  ('propeller', '프로펠러', array[]::text[], 'object'),
  ('white-beast', '흰괴수', array[]::text[], 'cameo'),
  ('frog', '개구리', array[]::text[], 'cameo');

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
  (121, '치이카와'), (121, '하치와레'), (121, '우사기'), (121, '갑옷'), (121, '단풍놀이'), (121, '단풍숲'), (121, '기타'), (121, '경단'), (121, '피크닉'),
  (122, '치이카와'), (122, '하치와레'), (122, '우사기'), (122, '갑옷'), (122, '단풍놀이'), (122, '단풍숲'), (122, '단풍잎'), (122, '경단'),
  (123, '시사'), (123, '갑옷'), (123, '슈퍼 아르바이터'), (123, '황금갑옷'), (123, '로우식당'),
  (124, '시사'), (124, '갑옷'), (124, '슈퍼 아르바이터'), (124, '황금갑옷'), (124, '로우식당'), (124, '자격증'), (124, '숲'),
  (125, '치이카와'), (125, '하치와레'), (125, '우사기'), (125, '시사'), (125, '갑옷'), (125, '피시방'), (125, '컴퓨터'), (125, '로우식당'), (125, '라멘'), (125, '고구마빵'), (125, '동굴'),
  (126, '치이카와'), (126, '회색친구'), (126, '작업장'), (126, '과자'), (126, '개구리지갑'),
  (127, '갑옷'), (127, '회색친구'), (127, '잠옷'), (127, '시장'),
  (128, '치이카와'), (128, '하치와레'), (128, '회색친구'), (128, '잠옷'), (128, '작업장'),
  (129, '치이카와'), (129, '하치와레'), (129, '우사기'), (129, '커다란 토벌'), (129, '토벌'), (129, '토벌봉'), (129, '프로펠러'), (129, '숲'), (129, '눈물'),
  (130, '치이카와'), (130, '하치와레'), (130, '우사기'), (130, '커다란 토벌'), (130, '흰괴수'), (130, '개구리'), (130, '토벌'), (130, '토벌봉'), (130, '도망'), (130, '숲');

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
where e.anime_ep between 121 and 130
group by e.anime_ep
order by e.anime_ep;
