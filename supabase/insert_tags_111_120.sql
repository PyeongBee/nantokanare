-- 난토카나레 태그: 111~120화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('rakko', '랏코', array['라코', '해달']::text[], 'character'),
  ('car', '자동차', array[]::text[], 'object'),
  ('eating', '식사', array[]::text[], 'action'),
  ('knife', '칼', array[]::text[], 'object'),
  ('house', '집', array[]::text[], 'place'),
  ('playing', '놀이', array[]::text[], 'action'),
  ('report-office', '보고소', array[]::text[], 'place'),
  ('rain', '비', array[]::text[], 'situation'),
  ('cola', '콜라', array[]::text[], 'food'),
  ('lemon', '레몬', array[]::text[], 'food'),
  ('umbrella', '우산', array[]::text[], 'object'),
  ('beef-hotpot', '소고기 전골', array[]::text[], 'food'),
  ('entry', '응모', array[]::text[], 'action'),
  ('scissors', '가위', array[]::text[], 'object'),
  ('mailbox', '우체통', array[]::text[], 'object'),
  ('winning', '당첨', array[]::text[], 'situation'),
  ('parcel-box', '택배상자', array[]::text[], 'object'),
  ('egg', '계란', array[]::text[], 'food'),
  ('golden-armor', '황금갑옷', array[]::text[], 'cameo'),
  ('pizza-dough', '피자도우', array[]::text[], 'food'),
  ('pizza', '피자', array[]::text[], 'food'),
  ('cheese', '치즈', array[]::text[], 'food'),
  ('parking-lot', '주차장', array[]::text[], 'place'),
  ('dessert', '디저트', array[]::text[], 'food'),
  ('bathing', '목욕', array[]::text[], 'situation'),
  ('flower-crown', '화관', array[]::text[], 'object'),
  ('sunset', '노을', array[]::text[], 'situation');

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
  (111, '치이카와'), (111, '하치와레'), (111, '우사기'), (111, '푸딩'), (111, '소고기 전골'), (111, '응모'), (111, '가위'), (111, '우산'), (111, '우체통'), (111, '비'), (111, '집'),
  (112, '치이카와'), (112, '하치와레'), (112, '우사기'), (112, '갑옷'), (112, '당첨'), (112, '택배상자'), (112, '소고기 전골'), (112, '춤'),
  (113, '치이카와'), (113, '하치와레'), (113, '우사기'), (113, '갑옷'), (113, '소고기 전골'), (113, '계란'), (113, '식사'), (113, '집'),
  (114, '치이카와'), (114, '하치와레'), (114, '우사기'), (114, '갑옷'), (114, '황금갑옷'), (114, '춤'), (114, '소고기 전골'),
  (115, '치이카와'), (115, '하치와레'), (115, '우사기'), (115, '랏코'), (115, '피자도우'), (115, '피자'), (115, '칼'),
  (116, '치이카와'), (116, '하치와레'), (116, '우사기'), (116, '랏코'), (116, '쿠리만쥬'), (116, '피자'), (116, '피자도우'), (116, '치즈'), (116, '콜라'), (116, '레몬'),
  (117, '랏코'), (117, '자동차'), (117, '주차장'), (117, '디저트'),
  (118, '모몽가'), (118, '갑옷'), (118, '보고소'), (118, '변신'), (118, '목욕'),
  (120, '치이카와'), (120, '하치와레'), (120, '우사기'), (120, '화관'), (120, '놀이'), (120, '노을');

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
where e.anime_ep between 111 and 120
group by e.anime_ep
order by e.anime_ep;
