begin;

-- (회차, 태그명) 목록 — 여기에 뺄 것만 적기
with to_remove(ep, name) as (
  values (68, '찹쌀떡')
)
delete from public.episode_tags et
using to_remove r, public.episodes e, public.tags t
where e.anime_ep = r.ep
  and t.name_ko = r.name
  and et.episode_id = e.id
  and et.tag_id = t.id;

commit;
