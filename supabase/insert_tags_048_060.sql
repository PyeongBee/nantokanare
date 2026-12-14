-- 난토카나레 태그: 48~60화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('wish', '소원', array[]::text[], 'action'),
  ('beam', '빔', array[]::text[], 'situation'),
  ('forest', '숲', array[]::text[], 'place'),
  ('sauna', '사우나', array[]::text[], 'place'),
  ('bath', '욕탕', array[]::text[], 'place'),
  ('sweat', '땀', array[]::text[], 'situation'),
  ('plum-soda', '매실소다', array[]::text[], 'food'),
  ('citric-acid', '구연산', array[]::text[], 'food'),
  ('acorn', '도토리', array[]::text[], 'object'),
  ('selling', '판매', array[]::text[], 'action'),
  ('rakko', '랏코', array['라코', '해달']::text[], 'character'),
  ('get-stronger', '강해져라', array[]::text[], 'story'),
  ('caterpillar-monster', '애벌레괴물', array[]::text[], 'cameo'),
  ('mushroom-cap-monster', '버섯갓괴물', array[]::text[], 'cameo'),
  ('car', '자동차', array[]::text[], 'object'),
  ('restaurant', '식당', array[]::text[], 'place'),
  ('hamburg-steak', '함박스테이크', array[]::text[], 'food'),
  ('eating', '식사', array[]::text[], 'action'),
  ('subjugation-ranking', '토벌랭킹', array[]::text[], 'situation'),
  ('imagination', '상상', array[]::text[], 'situation'),
  ('knife', '칼', array[]::text[], 'object'),
  ('face-mark', '얼굴마크', array[]::text[], 'object'),
  ('cloudy-sky', '흐린하늘', array[]::text[], 'situation'),
  ('tea-house', '찻집', array[]::text[], 'place'),
  ('parfait', '파르페', array[]::text[], 'food'),
  ('usagi-weapon', '우사기무기', array[]::text[], 'object'),
  ('fat-net', '지방그물', array[]::text[], 'situation'),
  ('explosion', '폭발', array[]::text[], 'situation'),
  ('fish-monster', '물고기괴물', array[]::text[], 'cameo'),
  ('coconut', '야자열매', array[]::text[], 'food'),
  ('stone', '돌', array[]::text[], 'object'),
  ('rolling', '뒹굴기', array[]::text[], 'action'),
  ('weeding-exam', '제초검정', array[]::text[], 'story'),
  ('book', '책', array[]::text[], 'object'),
  ('studying', '공부', array[]::text[], 'action'),
  ('house', '집', array[]::text[], 'place'),
  ('used-bookstore', '헌책방', array[]::text[], 'place'),
  ('rice-ball', '주먹밥', array[]::text[], 'food'),
  ('mushroom-noodles', '버섯국수', array[]::text[], 'food'),
  ('lantern', '등불', array[]::text[], 'object'),
  ('exam-hall', '시험장', array[]::text[], 'place'),
  ('certificate', '자격증', array[]::text[], 'object'),
  ('exam', '시험', array[]::text[], 'action');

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
  (48, '치이카와'), (48, '하치와레'), (48, '우사기'), (48, '데카츠요'), (48, '별똥별'), (48, '잠옷'), (48, '눈물'), (48, '소원'), (48, '빔'), (48, '숲'), (48, '밤하늘'), (48, '빛나는눈'),
  (49, '치이카와'), (49, '하치와레'), (49, '쿠리만쥬'), (49, '사우나'), (49, '욕탕'), (49, '땀'), (49, '매실소다'), (49, '구연산'),
  (50, '치이카와'), (50, '하치와레'), (50, '갑옷'), (50, '우사기'), (50, '도토리'), (50, '포쉐트'), (50, '잠옷'), (50, '판매'),
  (51, '치이카와'), (51, '하치와레'), (51, '랏코'), (51, '강해져라'), (51, '토벌봉'), (51, '토벌'), (51, '눈물'), (51, '애벌레괴물'), (51, '버섯갓괴물'), (51, '시장'), (51, '자동차'),
  (52, '치이카와'), (52, '하치와레'), (52, '랏코'), (52, '강해져라'), (52, '식당'), (52, '함박스테이크'), (52, '식사'),
  (53, '치이카와'), (53, '하치와레'), (53, '랏코'), (53, '강해져라'), (53, '토벌봉'), (53, '토벌랭킹'), (53, '상상'), (53, '시장'),
  (54, '치이카와'), (54, '하치와레'), (54, '랏코'), (54, '칼'), (54, '얼굴마크'), (54, '흐린하늘'), (54, '찻집'), (54, '파르페'),
  (55, '치이카와'), (55, '하치와레'), (55, '우사기'), (55, '토벌봉'), (55, '우사기무기'), (55, '지방그물'), (55, '폭발'), (55, '물고기괴물'),
  (56, '치이카와'), (56, '하치와레'), (56, '모몽가'), (56, '야자열매'), (56, '돌'), (56, '뒹굴기'), (56, '눈물'), (56, '숲'),
  (57, '치이카와'), (57, '하치와레'), (57, '제초검정'), (57, '책'), (57, '공부'), (57, '집'), (57, '헌책방'),
  (58, '치이카와'), (58, '하치와레'), (58, '우사기'), (58, '제초검정'), (58, '책'), (58, '공부'), (58, '주먹밥'), (58, '상상'), (58, '집'),
  (59, '치이카와'), (59, '하치와레'), (59, '제초검정'), (59, '버섯국수'), (59, '등불'), (59, '책'), (59, '공부'), (59, '동굴'), (59, '시험장'),
  (60, '치이카와'), (60, '하치와레'), (60, '우사기'), (60, '제초검정'), (60, '자격증'), (60, '시험'), (60, '시험장'), (60, '숲');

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
where e.anime_ep between 48 and 60
group by e.anime_ep
order by e.anime_ep;
