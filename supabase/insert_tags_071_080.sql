-- 난토카나레 태그: 71~80화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('forest', '숲', array[]::text[], 'place'),
  ('sweat', '땀', array[]::text[], 'situation'),
  ('eating', '식사', array[]::text[], 'action'),
  ('reward-pouch', '보수주머니', array[]::text[], 'object'),
  ('three-star-restaurant', '별 3개 레스토랑', array[]::text[], 'place'),
  ('star-monster', '별괴물', array[]::text[], 'cameo'),
  ('chef-monster', '요리사괴물', array[]::text[], 'cameo'),
  ('pot', '냄비', array[]::text[], 'object'),
  ('burrito', '부리토', array[]::text[], 'food'),
  ('about-to-be-cooked', '요리될 위기', array[]::text[], 'situation'),
  ('omurice', '오므라이스', array[]::text[], 'food'),
  ('croquette', '크로켓', array[]::text[], 'food'),
  ('trampoline', '트램펄린', array[]::text[], 'object'),
  ('ground-crack', '땅 갈라짐', array[]::text[], 'situation'),
  ('pink-rabbit', '분홍토끼', array[]::text[], 'cameo'),
  ('iron-ball', '철구', array[]::text[], 'object'),
  ('leaf', '나뭇잎', array[]::text[], 'object'),
  ('taking-photos', '사진촬영', array[]::text[], 'action'),
  ('photo', '사진', array[]::text[], 'object'),
  ('rain', '비', array[]::text[], 'situation');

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
  (71, '치이카와'), (71, '하치와레'), (71, '별 3개 레스토랑'), (71, '토벌봉'), (71, '보수주머니'), (71, '별괴물'),
  (72, '치이카와'), (72, '하치와레'), (72, '별 3개 레스토랑'), (72, '별괴물'), (72, '요리사괴물'), (72, '냄비'), (72, '부리토'), (72, '요리될 위기'),
  (73, '치이카와'), (73, '하치와레'), (73, '별 3개 레스토랑'), (73, '별괴물'), (73, '요리사괴물'), (73, '부리토'), (73, '토벌봉'), (73, '도망'), (73, '눈물'),
  (74, '치이카와'), (74, '하치와레'), (74, '별 3개 레스토랑'), (74, '별괴물'), (74, '요리사괴물'), (74, '토벌봉'), (74, '땀'),
  (75, '치이카와'), (75, '하치와레'), (75, '우사기'), (75, '별괴물'), (75, '오므라이스'), (75, '크로켓'), (75, '식사'), (75, '숲'),
  (76, '치이카와'), (76, '하치와레'), (76, '우사기'), (76, '갑옷'), (76, '트램펄린'), (76, '땅 갈라짐'), (76, '분홍토끼'), (76, '춤'), (76, '땀'),
  (77, '치이카와'), (77, '하치와레'), (77, '갑옷'), (77, '분홍토끼'), (77, '춤'), (77, '철구'), (77, '땅 갈라짐'),
  (78, '치이카와'), (78, '하치와레'), (78, '우사기'), (78, '카메라'), (78, '시장'), (78, '동굴'), (78, '보수주머니'), (78, '나뭇잎'), (78, '숲'),
  (79, '치이카와'), (79, '하치와레'), (79, '카메라'), (79, '사진촬영'), (79, '꽃'),
  (80, '치이카와'), (80, '하치와레'), (80, '우사기'), (80, '카메라'), (80, '사진'), (80, '사진촬영'), (80, '비'), (80, '숲');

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
where e.anime_ep between 71 and 80
group by e.anime_ep
order by e.anime_ep;
