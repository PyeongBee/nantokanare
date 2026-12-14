-- 난토카나레 태그: 171~180화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('forest', '숲', array[]::text[], 'place'),
  ('rakko', '랏코', array['라코', '해달']::text[], 'character'),
  ('tea-house', '찻집', array[]::text[], 'place'),
  ('weeding-exam', '제초검정', array[]::text[], 'story'),
  ('reward-pouch', '보수주머니', array[]::text[], 'object'),
  ('drink', '음료', array[]::text[], 'food'),
  ('golden-armor', '황금갑옷', array[]::text[], 'cameo'),
  ('shisa', '시사', array[]::text[], 'character'),
  ('white-beast', '흰괴수', array[]::text[], 'cameo'),
  ('riverside', '강가', array[]::text[], 'place'),
  ('antlion', '개미귀신', array[]::text[], 'cameo'),
  ('mirim', '미르야므', array[]::text[], 'food'),
  ('fishing', '낚시', array[]::text[], 'action'),
  ('antlion-pit', '개미지옥', array[]::text[], 'situation'),
  ('chiikawa-dream', '치이카와의 꿈', array[]::text[], 'story'),
  ('butterfly', '나비', array[]::text[], 'cameo'),
  ('spider-web', '거미줄', array[]::text[], 'object'),
  ('spider', '거미', array[]::text[], 'cameo'),
  ('crow', '까마귀', array[]::text[], 'cameo'),
  ('radio', '라디오', array[]::text[], 'object'),
  ('four-leaf-clover', '네잎클로버', array[]::text[], 'object'),
  ('vienna-coffee', '비엔나커피', array[]::text[], 'food'),
  ('oyster', '생굴', array[]::text[], 'food'),
  ('steak', '스테이크', array[]::text[], 'food');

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
  (171, '치이카와'), (171, '하치와레'), (171, '개미귀신'), (171, '미르야므'), (171, '낚시'), (171, '개미지옥'), (171, '토벌봉'), (171, '보수주머니'), (171, '강가'),
  (172, '치이카와'), (172, '하치와레'), (172, '우사기'), (172, '치이카와의 꿈'), (172, '제초검정'), (172, '나비'),
  (173, '치이카와'), (173, '하치와레'), (173, '우사기'), (173, '치이카와의 꿈'), (173, '개미귀신'), (173, '변신'), (173, '꽃'), (173, '거미줄'),
  (174, '치이카와'), (174, '하치와레'), (174, '우사기'), (174, '갑옷'), (174, '치이카와의 꿈'), (174, '거미'), (174, '까마귀'), (174, '변신'), (174, '거미줄'), (174, '음료'),
  (175, '치이카와'), (175, '하치와레'), (175, '우사기'), (175, '갑옷'), (175, '치이카와의 꿈'), (175, '황금갑옷'), (175, '변신'), (175, '라디오'), (175, '춤'),
  (176, '치이카와'), (176, '하치와레'), (176, '우사기'), (176, '갑옷'), (176, '치이카와의 꿈'), (176, '황금갑옷'), (176, '개미귀신'), (176, '변신'), (176, '포쉐트'),
  (177, '치이카와'), (177, '하치와레'), (177, '우사기'), (177, '갑옷'), (177, '치이카와의 꿈'), (177, '황금갑옷'), (177, '변신'), (177, '숲'),
  (178, '흰괴수'), (178, '토벌'), (178, '밤하늘'), (178, '숲'),
  (179, '치이카와'), (179, '랏코'), (179, '갑옷'), (179, '노래'), (179, '네잎클로버'), (179, '찻집'), (179, '비엔나커피'),
  (180, '치이카와'), (180, '하치와레'), (180, '우사기'), (180, '쿠리만쥬'), (180, '시사'), (180, '갑옷'), (180, '생굴'), (180, '음료'), (180, '스테이크'), (180, '로우식당'), (180, '밤하늘');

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
where e.anime_ep between 171 and 180
group by e.anime_ep
order by e.anime_ep;
