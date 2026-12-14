-- 난토카나레 태그: 241~250화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('forest', '숲', array[]::text[], 'place'),
  ('rakko', '랏코', array['라코', '해달']::text[], 'character'),
  ('restaurant', '식당', array[]::text[], 'place'),
  ('tea-house', '찻집', array[]::text[], 'place'),
  ('book', '책', array[]::text[], 'object'),
  ('certificate', '자격증', array[]::text[], 'object'),
  ('computer', '컴퓨터', array[]::text[], 'object'),
  ('drink', '음료', array[]::text[], 'food'),
  ('golden-armor', '황금갑옷', array[]::text[], 'cameo'),
  ('shisa', '시사', array[]::text[], 'character'),
  ('snacks', '과자', array[]::text[], 'food'),
  ('field', '들판', array[]::text[], 'place'),
  ('pc-cafe', 'PC방', array[]::text[], 'place'),
  ('beer', '맥주', array[]::text[], 'food'),
  ('oden-soup', '어묵탕', array[]::text[], 'food'),
  ('salad', '샐러드', array[]::text[], 'food'),
  ('tofu', '두부', array[]::text[], 'food'),
  ('bucket-list', '하고 싶은 일 리스트', array[]::text[], 'story'),
  ('sticker', '스티커', array[]::text[], 'object'),
  ('shisa-license', '시사의 자격증', array[]::text[], 'story'),
  ('sausage', '소시지', array[]::text[], 'food'),
  ('pink-monster', '분홍괴물', array[]::text[], 'cameo');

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
  (241, '치이카와'), (241, '하치와레'), (241, '쿠리만쥬'), (241, '음료'), (241, '맥주'), (241, '과자'), (241, '들판'),
  (242, '치이카와'), (242, '하치와레'), (242, '쿠리만쥬'), (242, '어묵탕'), (242, '음료'), (242, '들판'),
  (243, '치이카와'), (243, '하치와레'), (243, '쿠리만쥬'), (243, '자격증'), (243, '음료'), (243, '식당'),
  (244, '치이카와'), (244, '하치와레'), (244, '쿠리만쥬'), (244, '샐러드'), (244, '두부'), (244, '식당'), (244, '들판'),
  (245, '치이카와'), (245, '하치와레'), (245, '하고 싶은 일 리스트'), (245, '책'),
  (246, '치이카와'), (246, '하치와레'), (246, '시사'), (246, '갑옷'), (246, '하고 싶은 일 리스트'), (246, '황금갑옷'), (246, '책'), (246, '들판'),
  (247, '치이카와'), (247, '하치와레'), (247, '우사기'), (247, '랏코'), (247, '시사'), (247, '하고 싶은 일 리스트'), (247, '황금갑옷'), (247, '토벌봉'), (247, '스티커'), (247, '음료'), (247, '시장'),
  (248, '하치와레'), (248, '랏코'), (248, '하고 싶은 일 리스트'), (248, '스티커'), (248, '컴퓨터'), (248, 'PC방'), (248, '동굴'),
  (249, '하치와레'), (249, '랏코'), (249, '시사'), (249, '쿠리만쥬'), (249, '하고 싶은 일 리스트'), (249, '시사의 자격증'), (249, '자격증'), (249, '소시지'), (249, '찻집'),
  (250, '시사'), (250, '갑옷'), (250, '시사의 자격증'), (250, '황금갑옷'), (250, '분홍괴물'), (250, '책'), (250, '찻집'), (250, '숲');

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
where e.anime_ep between 241 and 250
group by e.anime_ep
order by e.anime_ep;
