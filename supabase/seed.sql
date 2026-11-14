-- Mock 시드 데이터 (src/data/*.ts 에서 생성). 실제 데이터 입력 전 UI 확인용.
-- 여러 번 실행해도 안전하도록 upsert 로 작성.

insert into public.tags (id, name_ko, name_jp, aliases, category, sort_order) values
  ('chiikawa', '치이카와', 'ちいかわ', array[]::text[], 'character', 0),
  ('hachiware', '하치와레', 'ハチワレ', array[]::text[], 'character', 1),
  ('usagi', '우사기', 'うさぎ', array['토끼']::text[], 'character', 2),
  ('momonga', '모몬가', 'モモンガ', array[]::text[], 'character', 3),
  ('kurimanju', '쿠리만쥬', 'くりまんじゅう', array['쿠리 만주']::text[], 'character', 4),
  ('shisa', '시서', 'シーサー', array[]::text[], 'character', 5),
  ('rakko', '라코', 'ラッコ', array[]::text[], 'character', 6),
  ('anoko', '아노코', 'あのこ', array[]::text[], 'character', 7),
  ('katsuyo', '가츠요', 'かつよ', array[]::text[], 'character', 8),
  ('armor-poset', '갑옷(포세트)', '鎧さん', array['갑옷']::text[], 'character', 9),
  ('honeybee', '꿀벌', 'ミツバチ', array[]::text[], 'object', 10),
  ('old-bookstore', '옛 서점', '古本屋', array[]::text[], 'object', 11)
on conflict (id) do update set name_ko = excluded.name_ko, name_jp = excluded.name_jp,
  aliases = excluded.aliases, category = excluded.category, sort_order = excluded.sort_order;

insert into public.episodes (id, anime_ep, title_ko, title_jp, arc_name, summary, thumbnail_url, youtube_ko_url, youtube_jp_url) values
  (1, 1, '딱딱한 푸딩', 'かたいプリン', '일상', '치이카와와 하치와레, 우사기의 첫 만남. 푸딩을 둘러싼 소동.', null, 'https://www.youtube.com/watch?v=MOCK_KO_0001', 'https://www.youtube.com/watch?v=MOCK_JP_0001'),
  (2, 2, '(Mock) 제초 도전', '(Mock) 草むしり', '제초 자격증 편', '제초 일에 도전하는 치이카와와 하치와레.', null, 'https://www.youtube.com/watch?v=MOCK_KO_0002', 'https://www.youtube.com/watch?v=MOCK_JP_0002'),
  (3, 3, '(Mock) 우사기의 하루', '(Mock) うさぎの一日', '일상', null, null, 'https://www.youtube.com/watch?v=MOCK_KO_0003', null),
  (4, 4, '(Mock) 모몬가 등장', '(Mock) モモンガ登場', '일상', null, null, null, 'https://www.youtube.com/watch?v=MOCK_JP_0004'),
  (5, 5, '(Mock) 쿠리만쥬의 맛', '(Mock) くりまんじゅうの味', '일상', null, null, 'https://www.youtube.com/watch?v=MOCK_KO_0005', 'https://www.youtube.com/watch?v=MOCK_JP_0005'),
  (6, 6, '(Mock) 옛 서점의 비밀', '(Mock) 古本屋の秘密', '일상', null, null, null, null),
  (7, 7, '(Mock) 꿀벌 소동', '(Mock) ミツバチ騒動', '일상', null, null, 'https://www.youtube.com/watch?v=MOCK_KO_0007', 'https://www.youtube.com/watch?v=MOCK_JP_0007'),
  (8, 8, '(Mock) 시서와 라코', '(Mock) シーサーとラッコ', '인어 섬 편', null, null, 'https://www.youtube.com/watch?v=MOCK_KO_0008', null),
  (9, 9, '(Mock) 아노코의 수상한 미소', '(Mock) あのこの怪しい笑顔', '감옥 편', null, null, 'https://www.youtube.com/watch?v=MOCK_KO_0009', 'https://www.youtube.com/watch?v=MOCK_JP_0009'),
  (10, 10, '(Mock) 갑옷의 노동', '(Mock) 鎧さんの労働', '감옥 편', null, null, 'https://www.youtube.com/watch?v=MOCK_KO_0010', 'https://www.youtube.com/watch?v=MOCK_JP_0010'),
  (11, 11, '차리메라', 'チャリメラ', '일상', '하치와레가 카메라를 손에 넣는 에피소드.', null, 'https://www.youtube.com/watch?v=MOCK_KO_0011', 'https://www.youtube.com/watch?v=MOCK_JP_0011'),
  (12, 12, '(Mock) 가츠요의 한 마디', '(Mock) かつよのひとこと', '일상', null, null, null, 'https://www.youtube.com/watch?v=MOCK_JP_0012')
on conflict (id) do update set anime_ep = excluded.anime_ep, title_ko = excluded.title_ko,
  title_jp = excluded.title_jp, arc_name = excluded.arc_name, summary = excluded.summary,
  thumbnail_url = excluded.thumbnail_url, youtube_ko_url = excluded.youtube_ko_url,
  youtube_jp_url = excluded.youtube_jp_url;

insert into public.episode_tags (episode_id, tag_id, role, timestamp_sec) values
  (1, 'chiikawa', 'main', null),
  (1, 'hachiware', 'main', null),
  (1, 'usagi', 'support', null),
  (2, 'chiikawa', 'main', null),
  (2, 'hachiware', 'main', null),
  (2, 'kurimanju', 'cameo', null),
  (3, 'usagi', 'main', null),
  (3, 'chiikawa', 'support', null),
  (4, 'momonga', 'main', null),
  (4, 'chiikawa', 'support', null),
  (4, 'hachiware', 'support', null),
  (5, 'kurimanju', 'main', null),
  (5, 'usagi', 'support', null),
  (5, 'momonga', 'cameo', null),
  (6, 'old-bookstore', 'main', null),
  (6, 'hachiware', 'main', null),
  (6, 'shisa', 'support', null),
  (7, 'honeybee', 'main', null),
  (7, 'chiikawa', 'main', null),
  (7, 'usagi', 'support', null),
  (8, 'shisa', 'main', null),
  (8, 'rakko', 'main', null),
  (8, 'chiikawa', 'support', null),
  (9, 'anoko', 'main', null),
  (9, 'katsuyo', 'support', null),
  (9, 'armor-poset', 'cameo', null),
  (10, 'armor-poset', 'main', null),
  (10, 'chiikawa', 'support', null),
  (10, 'hachiware', 'support', null),
  (10, 'usagi', 'cameo', null),
  (11, 'hachiware', 'main', 30),
  (11, 'chiikawa', 'main', null),
  (11, 'usagi', 'support', 140),
  (11, 'momonga', 'cameo', null),
  (12, 'katsuyo', 'main', null),
  (12, 'rakko', 'support', null),
  (12, 'kurimanju', 'cameo', null)
on conflict (episode_id, tag_id) do update set role = excluded.role, timestamp_sec = excluded.timestamp_sec;

-- 명시적 id 로 넣었으므로 identity 시퀀스를 맞춰 둔다
select setval(pg_get_serial_sequence('public.episodes', 'id'), (select max(id) from public.episodes));
