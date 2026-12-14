-- 난토카나레 태그: 91~100화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('forest', '숲', array[]::text[], 'place'),
  ('sweat', '땀', array[]::text[], 'situation'),
  ('house', '집', array[]::text[], 'place'),
  ('lantern', '등불', array[]::text[], 'object'),
  ('photo', '사진', array[]::text[], 'object'),
  ('switch-arc', '스위치', array[]::text[], 'story'),
  ('baby-monkey', '아기원숭이', array[]::text[], 'cameo'),
  ('boiled-egg', '삶은 달걀', array[]::text[], 'food'),
  ('bread', '빵', array[]::text[], 'food'),
  ('green-tea', '녹차', array[]::text[], 'food'),
  ('capsule-machine', '뽑기기계', array[]::text[], 'object'),
  ('golden-jar', '황금 항아리', array[]::text[], 'object'),
  ('gloom', '우울', array[]::text[], 'situation'),
  ('soup', '수프', array[]::text[], 'food'),
  ('true-scary-story', '정말로 있었던 무서운 이야기', array[]::text[], 'story'),
  ('computer', '컴퓨터', array[]::text[], 'object'),
  ('shadow', '그림자', array[]::text[], 'situation');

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
  (91, '치이카와'), (91, '하치와레'), (91, '우사기'), (91, '갑옷'), (91, '스위치'), (91, '아기원숭이'), (91, '숲'),
  (92, '치이카와'), (92, '하치와레'), (92, '우사기'), (92, '갑옷'), (92, '스위치'), (92, '아기원숭이'), (92, '동굴'), (92, '삶은 달걀'), (92, '빵'), (92, '녹차'),
  (93, '치이카와'), (93, '하치와레'), (93, '우사기'), (93, '갑옷'), (93, '스위치'), (93, '아기원숭이'), (93, '변신'), (93, '도망'), (93, '녹차'), (93, '동굴'),
  (94, '치이카와'), (94, '하치와레'), (94, '뽑기기계'), (94, '황금 항아리'), (94, '우울'), (94, '아기원숭이'), (94, '숲'), (94, '집'),
  (95, '치이카와'), (95, '하치와레'), (95, '우사기'), (95, '눈물'), (95, '수프'), (95, '사진'), (95, '아기원숭이'), (95, '집'),
  (96, '치이카와'), (96, '하치와레'), (96, '정말로 있었던 무서운 이야기'), (96, '피시방'), (96, '컴퓨터'), (96, '땀'),
  (97, '치이카와'), (97, '하치와레'), (97, '정말로 있었던 무서운 이야기'), (97, '등불'), (97, '눈물'), (97, '도망'),
  (98, '치이카와'), (98, '하치와레'), (98, '정말로 있었던 무서운 이야기'), (98, '집'), (98, '춤'), (98, '노래'), (98, '그림자'),
  (99, '치이카와'), (99, '하치와레'), (99, '정말로 있었던 무서운 이야기'), (99, '토벌봉'), (99, '그림자'), (99, '집'),
  (100, '치이카와'), (100, '하치와레'), (100, '우사기'), (100, '정말로 있었던 무서운 이야기'), (100, '토벌봉'), (100, '빵'), (100, '그림자'), (100, '눈물'), (100, '집');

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
where e.anime_ep between 91 and 100
group by e.anime_ep
order by e.anime_ep;
