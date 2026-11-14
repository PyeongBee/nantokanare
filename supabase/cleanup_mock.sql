-- 예전 seed.sql(Mock 시드)이 DB에 남긴 값을 정리한다. 한 번만 실행한다.
-- 다시 실행하면 1~12화에 직접 입력한 일본어 제목·장편 구분·줄거리·일본판 링크도 지워지므로 주의.

-- 1~12화에 남은 Mock 값 (title_ko / thumbnail_url / youtube_ko_url 은 seed_episodes_ko.sql 이 이미 실제 값으로 바꿨다)
update public.episodes
set title_jp = null, arc_name = null, summary = null, youtube_jp_url = null
where id between 1 and 12;

-- Mock 에서만 쓰던 태그 (episode_tags 는 on delete cascade 로 같이 지워진다)
delete from public.tags where id in ('shisa', 'anoko', 'katsuyo', 'honeybee');
