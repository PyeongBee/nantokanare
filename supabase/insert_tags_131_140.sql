-- 난토카나레 태그: 131~140화
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣어 실행.
-- 추가만 하고 삭제/수정은 하지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- 태그는 이름/별칭이 이미 있으면 기존 것을 재사용합니다.

begin;

-- 1) 새 태그
create temporary table _new_tags (id text, name_ko text, aliases text[], category text) on commit drop;
insert into _new_tags values
  ('forest', '숲', array[]::text[], 'place'),
  ('taking-photos', '사진촬영', array[]::text[], 'action'),
  ('ice-cream', '아이스크림', array[]::text[], 'food'),
  ('bread', '빵', array[]::text[], 'food'),
  ('drink', '음료', array[]::text[], 'food'),
  ('cheese', '치즈', array[]::text[], 'food'),
  ('gray-friend', '회색친구', array[]::text[], 'cameo'),
  ('workshop', '작업장', array[]::text[], 'place'),
  ('snacks', '과자', array[]::text[], 'food'),
  ('frog-pouch', '개구리지갑', array[]::text[], 'object'),
  ('big-subjugation', '커다란 토벌', array[]::text[], 'story'),
  ('propeller', '프로펠러', array[]::text[], 'object'),
  ('white-beast', '흰괴수', array[]::text[], 'cameo'),
  ('frog', '개구리', array[]::text[], 'cameo'),
  ('acting', '연기', array[]::text[], 'action'),
  ('clam', '바지락', array[]::text[], 'food'),
  ('pajama-gathering', '파자마 모임', array[]::text[], 'situation'),
  ('cheese-stick', '치즈스틱', array[]::text[], 'food'),
  ('octopus-sausage', '문어 비엔나', array[]::text[], 'food'),
  ('sauce', '소스', array[]::text[], 'food'),
  ('snack-village-hill', '과자의 마을언덕', array[]::text[], 'place'),
  ('honey-man-fest', '꿀맛맨 축제', array[]::text[], 'story'),
  ('honey-man', '꿀맛맨', array[]::text[], 'cameo'),
  ('tasting-event', '시식 이벤트', array[]::text[], 'situation'),
  ('yakisoba', '야키소바', array[]::text[], 'food'),
  ('stage', '공연장', array[]::text[], 'place'),
  ('festival', '축제', array[]::text[], 'situation'),
  ('cotton-candy', '솜사탕', array[]::text[], 'food');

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
  (131, '치이카와'), (131, '하치와레'), (131, '우사기'), (131, '커다란 토벌'), (131, '흰괴수'), (131, '개구리'), (131, '토벌'), (131, '토벌봉'), (131, '프로펠러'), (131, '숲'), (131, '작업장'), (131, '개구리지갑'),
  (132, '모몽가'), (132, '갑옷'), (132, '연기'), (132, '눈물'),
  (133, '치이카와'), (133, '하치와레'), (133, '우사기'), (133, '쿠리만쥬'), (133, '갑옷'), (133, '회색친구'), (133, '바지락'), (133, '숲'), (133, '파자마 모임'), (133, '잠옷'), (133, '빵'),
  (134, '치이카와'), (134, '우사기'), (134, '쿠리만쥬'), (134, '치즈'), (134, '치즈스틱'), (134, '음료'), (134, '꽃'),
  (135, '치이카와'), (135, '하치와레'), (135, '우사기'), (135, '갑옷'), (135, '문어 비엔나'), (135, '소스'), (135, '카메라'), (135, '사진촬영'),
  (136, '치이카와'), (136, '하치와레'), (136, '갑옷'), (136, '과자의 마을언덕'), (136, '과자'),
  (137, '치이카와'), (137, '하치와레'), (137, '우사기'), (137, '꿀맛맨 축제'), (137, '꿀맛맨'), (137, '시식 이벤트'), (137, '야키소바'),
  (138, '치이카와'), (138, '하치와레'), (138, '우사기'), (138, '갑옷'), (138, '꿀맛맨 축제'), (138, '꿀맛맨'), (138, '시식 이벤트'), (138, '카메라'), (138, '공연장'),
  (139, '치이카와'), (139, '하치와레'), (139, '갑옷'), (139, '꿀맛맨 축제'), (139, '꿀맛맨'), (139, '카메라'), (139, '공연장'), (139, '사진촬영'),
  (140, '치이카와'), (140, '하치와레'), (140, '우사기'), (140, '갑옷'), (140, '꿀맛맨 축제'), (140, '꿀맛맨'), (140, '카메라'), (140, '축제'), (140, '아이스크림'), (140, '솜사탕');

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
where e.anime_ep between 131 and 140
group by e.anime_ep
order by e.anime_ep;
