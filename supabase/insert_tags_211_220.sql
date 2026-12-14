-- 난토카나레 태그: 211~220화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('rakko', '랏코', array['라코', '해달']::text[], 'character'),
  ('bread', '빵', array[]::text[], 'food'),
  ('field', '들판', array[]::text[], 'place'),
  ('noodles', '국수', array[]::text[], 'food'),
  ('slot-game', '슬롯 게임', array[]::text[], 'story'),
  ('slot-machine', '슬롯머신', array[]::text[], 'object'),
  ('arcade', '게임센터', array[]::text[], 'place'),
  ('playing-cards', '트럼프 카드', array[]::text[], 'object'),
  ('breadstick', '막대빵', array[]::text[], 'food'),
  ('rock-paper-scissors', '가위바위보', array[]::text[], 'action'),
  ('black-meteor', '검은 별똥별', array[]::text[], 'story'),
  ('noodle-stand', '국수집', array[]::text[], 'place'),
  ('morning-roll', '모닝빵', array[]::text[], 'food'),
  ('alarm-clock', '알람시계', array[]::text[], 'object'),
  ('shopping-street', '상점가', array[]::text[], 'place'),
  ('choco-snack', '초코과자', array[]::text[], 'food'),
  ('cape', '망토', array[]::text[], 'object'),
  ('milk', '우유', array[]::text[], 'food'),
  ('eraser', '지우개', array[]::text[], 'object');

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
  (211, '치이카와'), (211, '하치와레'), (211, '우사기'), (211, '모몽가'), (211, '슬롯 게임'), (211, '슬롯머신'), (211, '트럼프 카드'), (211, '게임센터'),
  (212, '치이카와'), (212, '하치와레'), (212, '우사기'), (212, '토벌봉'), (212, '막대빵'), (212, '가위바위보'), (212, '시장'), (212, '들판'),
  (213, '치이카와'), (213, '하치와레'), (213, '랏코'), (213, '검은 별똥별'), (213, '빵'), (213, '국수'), (213, '국수집'), (213, '동굴'),
  (214, '치이카와'), (214, '하치와레'), (214, '모닝빵'), (214, '들판'), (214, '밤하늘'),
  (215, '치이카와'), (215, '하치와레'), (215, '검은 별똥별'), (215, '알람시계'), (215, '상점가'), (215, '낮잠'),
  (216, '치이카와'), (216, '하치와레'), (216, '우사기'), (216, '검은 별똥별'), (216, '카메라'), (216, '초코과자'), (216, '들판'),
  (217, '치이카와'), (217, '하치와레'), (217, '우사기'), (217, '랏코'), (217, '검은 별똥별'), (217, '토벌봉'), (217, '망토'), (217, '우유'), (217, '지우개'), (217, '들판'),
  (218, '치이카와'), (218, '하치와레'), (218, '우사기'), (218, '검은 별똥별'), (218, '잠옷'), (218, '알람시계'), (218, '카메라'), (218, '낮잠'), (218, '들판'),
  (219, '치이카와'), (219, '하치와레'), (219, '우사기'), (219, '검은 별똥별'), (219, '카메라'), (219, '초코과자'), (219, '들판'),
  (220, '치이카와'), (220, '하치와레'), (220, '우사기'), (220, '검은 별똥별'), (220, '토벌봉'), (220, '망토'), (220, '우유'), (220, '지우개'), (220, '동굴'), (220, '들판');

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
where e.anime_ep between 211 and 220
group by e.anime_ep
order by e.anime_ep;
