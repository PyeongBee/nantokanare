-- 난토카나레 태그: 161~170화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('forest', '숲', array[]::text[], 'place'),
  ('rakko', '랏코', array['라코', '해달']::text[], 'character'),
  ('knife', '칼', array[]::text[], 'object'),
  ('rice-ball', '주먹밥', array[]::text[], 'food'),
  ('knuckle-duster', '너클더스터', array[]::text[], 'object'),
  ('report-office', '보고소', array[]::text[], 'place'),
  ('vase', '꽃병', array[]::text[], 'object'),
  ('guitar', '기타', array[]::text[], 'object'),
  ('shisa', '시사', array[]::text[], 'character'),
  ('yakisoba', '야키소바', array[]::text[], 'food'),
  ('white-bird', '흰새', array[]::text[], 'cameo'),
  ('broom', '빗자루', array[]::text[], 'object'),
  ('praised-ribbon', '칭찬받은 리본', array[]::text[], 'story'),
  ('ribbon', '리본', array[]::text[], 'object'),
  ('cookie', '쿠키', array[]::text[], 'food'),
  ('donut', '도넛', array[]::text[], 'food'),
  ('jasmine-tea', '재스민차', array[]::text[], 'food'),
  ('three-eyed-beast', '세눈괴물', array[]::text[], 'cameo'),
  ('red-mushroom', '빨간버섯', array[]::text[], 'object'),
  ('capsule-beast', '캡슐괴물', array[]::text[], 'cameo');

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
  (161, '하치와레'), (161, '흰새'), (161, '칭찬받은 리본'), (161, '리본'), (161, '빗자루'), (161, '꽃병'), (161, '동굴'),
  (162, '치이카와'), (162, '하치와레'), (162, '칭찬받은 리본'), (162, '리본'), (162, '시장'), (162, '탕후루'), (162, '쿠키'), (162, '푸딩'),
  (163, '치이카와'), (163, '하치와레'), (163, '칭찬받은 리본'), (163, '리본'), (163, '푸딩'), (163, '쿠키'), (163, '눈물'), (163, '동굴'),
  (164, '치이카와'), (164, '하치와레'), (164, '칭찬받은 리본'), (164, '리본'), (164, '꽃병'), (164, '동굴'),
  (165, '치이카와'), (165, '하치와레'), (165, '시사'), (165, '도넛'), (165, '재스민차'), (165, '숲'),
  (166, '치이카와'), (166, '하치와레'), (166, '시사'), (166, '갑옷'), (166, '랏코'), (166, '로우식당'), (166, '칼'),
  (167, '치이카와'), (167, '하치와레'), (167, '세눈괴물'), (167, '토벌'), (167, '토벌봉'), (167, '보고소'), (167, '야키소바'),
  (168, '치이카와'), (168, '하치와레'), (168, '우사기'), (168, '피크닉'), (168, '숲'), (168, '빨간버섯'),
  (169, '치이카와'), (169, '하치와레'), (169, '우사기'), (169, '피크닉'), (169, '기타'), (169, '노래'),
  (170, '치이카와'), (170, '하치와레'), (170, '우사기'), (170, '갑옷'), (170, '캡슐괴물'), (170, '피크닉'), (170, '토벌'), (170, '주먹밥'), (170, '너클더스터'), (170, '숲');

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
where e.anime_ep between 161 and 170
group by e.anime_ep
order by e.anime_ep;
