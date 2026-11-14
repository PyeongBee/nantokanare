import { cacheLife, cacheTag } from "next/cache";
import { episodes as mockEpisodes } from "@/data/episodes";
import { tags as mockTags } from "@/data/tags";
import type { Episode, Tag, TagCategory, TagRole } from "@/types";
import { getSupabase } from "./supabase";

/**
 * 데이터 접근 계층. Supabase 환경변수가 없으면 src/data 의 Mock 으로 대체한다.
 * 결과는 'use cache' 로 캐시되며, 쓰기 후에는 revalidateTag("episodes" | "tags") 로 갱신한다.
 */

// PostgREST 기본 최대 행 수(1000)를 넘는 데이터를 위해 페이지 단위로 읽는다
const PAGE_SIZE = 1000;

interface TagRow {
  id: string;
  name_ko: string;
  name_jp: string | null;
  aliases: string[] | null;
  category: TagCategory;
}

interface EpisodeRow {
  id: number;
  anime_ep: number;
  title_ko: string;
  title_jp: string | null;
  arc_name: string | null;
  summary: string | null;
  thumbnail_url: string | null;
  youtube_ko_url: string | null;
  youtube_jp_url: string | null;
  episode_tags: { tag_id: string; role: TagRole | null; timestamp_sec: number | null }[];
}

const EPISODE_SELECT =
  "id, anime_ep, title_ko, title_jp, arc_name, summary, thumbnail_url, youtube_ko_url, youtube_jp_url, episode_tags(tag_id, role, timestamp_sec)";

const toTag = (r: TagRow): Tag => ({
  id: r.id,
  nameKo: r.name_ko,
  nameJp: r.name_jp ?? undefined,
  aliases: r.aliases?.length ? r.aliases : undefined,
  category: r.category,
});

const toEpisode = (r: EpisodeRow): Episode => ({
  id: String(r.id),
  animeEp: r.anime_ep,
  titleKo: r.title_ko,
  titleJp: r.title_jp ?? undefined,
  arcName: r.arc_name ?? undefined,
  summary: r.summary ?? undefined,
  thumbnailUrl: r.thumbnail_url ?? undefined,
  youtubeKoUrl: r.youtube_ko_url,
  youtubeJpUrl: r.youtube_jp_url,
  tags: r.episode_tags.map((t) => ({
    tagId: t.tag_id,
    role: t.role ?? undefined,
    timestampSec: t.timestamp_sec ?? undefined,
  })),
});

export async function getTags(): Promise<Tag[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("tags");

  const supabase = getSupabase();
  if (!supabase) return mockTags;

  const { data, error } = await supabase
    .from("tags")
    .select("id, name_ko, name_jp, aliases, category")
    .order("sort_order")
    .order("name_ko")
    .overrideTypes<TagRow[], { merge: false }>();
  if (error) throw new Error(`Supabase tags 조회 실패: ${error.message}`);
  return data.map(toTag);
}

export async function getEpisodes(): Promise<Episode[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("episodes");

  const supabase = getSupabase();
  if (!supabase) return mockEpisodes;

  const all: Episode[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("episodes")
      .select(EPISODE_SELECT)
      .order("anime_ep")
      .order("id")
      .range(from, from + PAGE_SIZE - 1)
      .overrideTypes<EpisodeRow[], { merge: false }>();
    if (error) throw new Error(`Supabase episodes 조회 실패: ${error.message}`);
    all.push(...data.map(toEpisode));
    if (data.length < PAGE_SIZE) break;
  }
  return all;
}

export async function getEpisode(id: string): Promise<Episode | undefined> {
  "use cache";
  cacheLife("minutes");
  cacheTag("episodes", `episode-${id}`);

  const supabase = getSupabase();
  if (!supabase) return mockEpisodes.find((e) => e.id === id);

  // id 는 bigint — 숫자가 아니면 DB 에 묻지 않고 바로 없음 처리
  if (!/^\d+$/.test(id)) return undefined;

  const { data, error } = await supabase
    .from("episodes")
    .select(EPISODE_SELECT)
    .eq("id", id)
    .maybeSingle()
    .overrideTypes<EpisodeRow, { merge: false }>();
  if (error) throw new Error(`Supabase episode 조회 실패: ${error.message}`);
  return data ? toEpisode(data) : undefined;
}

/** 이전화 / 다음화 (anime_ep 순). 목록은 getEpisodes() 결과를 넘긴다 */
export function getAdjacentEpisodes(list: Episode[], id: string) {
  const sorted = [...list].sort((a, b) => a.animeEp - b.animeEp);
  const i = sorted.findIndex((e) => e.id === id);
  return {
    prev: i > 0 ? sorted[i - 1] : undefined,
    next: i >= 0 && i < sorted.length - 1 ? sorted[i + 1] : undefined,
  };
}
