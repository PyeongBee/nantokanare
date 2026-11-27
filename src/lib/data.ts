import { episodes as mockEpisodes } from "@/data/episodes";
import { tags as mockTags } from "@/data/tags";
import type { Episode, EpisodeNeighbor, EpisodeQuery, Tag, TagCategory, TagRole } from "@/types";
import {
  countEpisodesByTag,
  EPISODE_PAGE_SIZE,
  filterEpisodes,
  normalize,
  tagSearchTerms,
  toTagMap,
} from "./episodes";
import { getSupabase } from "./supabase";

/**
 * 데이터 접근 계층. Supabase 환경변수가 없으면 src/data 의 Mock 으로 대체한다.
 * 지금은 캐시하지 않는다(요청 때마다 DB 를 읽는다). 호출하는 페이지는 <Suspense> 안에서 await 해야 한다.
 * 에피소드 목록은 전체를 한 번에 읽지 않고 getEpisodePage 로 EPISODE_PAGE_SIZE(100)개씩 읽는다.
 * 캐시를 다시 켜려면 각 함수 맨 위에 "use cache" + cacheLife(...) + cacheTag("episodes" | "tags" | `episode-${id}`) 를 넣는다.
 * (/api/cron/sync-youtube 가 삽입 후 revalidateTag("episodes", "max") 를 호출하므로 태그 이름을 맞춰야 한다)
 */

// PostgREST 기본 최대 행 수(1000). 이보다 많을 수 있는 가벼운 조회(태그 집계 등)는 이 단위로 나눠 읽는다
const DB_MAX_ROWS = 1000;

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

/**
 * 에피소드 전체(태그 포함, 회차 오름차순). 관리자 화면처럼 전체 목록이 꼭 필요한 곳에서만 쓴다.
 * 공개 목록은 getEpisodePage 로 100개씩 읽는다.
 */
export async function getEpisodes(): Promise<Episode[]> {
  const supabase = getSupabase();
  if (!supabase) return mockEpisodes;

  const all: Episode[] = [];
  for (let from = 0; ; from += DB_MAX_ROWS) {
    const { data, error } = await supabase
      .from("episodes")
      .select(EPISODE_SELECT)
      .order("anime_ep")
      .order("id")
      .range(from, from + DB_MAX_ROWS - 1)
      .overrideTypes<EpisodeRow[], { merge: false }>();
    if (error) throw new Error(`Supabase episodes 조회 실패: ${error.message}`);
    all.push(...data.map(toEpisode));
    if (data.length < DB_MAX_ROWS) break;
  }
  return all;
}

export interface EpisodePage {
  episodes: Episode[];
  /** 조건에 맞는 전체 개수 (이번에 돌려준 개수가 아니다) */
  total: number;
}

/** 한 컬럼만 가져오는 가벼운 조회를 DB 최대 행 수 단위로 끝까지 읽는다 */
async function fetchAllRows<T>(
  read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  what: string,
): Promise<T[]> {
  const all: T[] = [];
  for (let from = 0; ; from += DB_MAX_ROWS) {
    const { data, error } = await read(from, from + DB_MAX_ROWS - 1);
    if (error) throw new Error(`Supabase ${what} 조회 실패: ${error.message}`);
    all.push(...(data ?? []));
    if (!data || data.length < DB_MAX_ROWS) return all;
  }
}

/** PostgREST or() 필터 문법을 깨는 문자를 제거하고, 공백은 와일드카드로 바꾼다 ("단단한 푸딩" → "단단한*푸딩") */
const toLikePattern = (text: string) =>
  text
    .replace(/[,()*%"\\]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join("*");

/**
 * 조건에 맞는 에피소드를 한 페이지(기본 100개)만 가져온다. 필터·검색·정렬은 모두 DB 에서 처리한다.
 *  1) 조건에 맞는 id 를 정렬해서 offset/limit 만큼 + 전체 개수 조회 (가벼운 쿼리)
 *  2) 그 id 들의 전체 정보(태그 포함)만 조회
 */
export async function getEpisodePage(
  q: EpisodeQuery,
  offset = 0,
  limit = EPISODE_PAGE_SIZE,
): Promise<EpisodePage> {
  const supabase = getSupabase();
  if (!supabase) {
    const all = filterEpisodes(mockEpisodes, q, toTagMap(mockTags), q.sort);
    return { episodes: all.slice(offset, offset + limit), total: all.length };
  }

  // 태그 필터: 태그 N개를 모두 가진(AND) / 하나라도 가진(OR) 에피소드. 같은 관계를 별칭으로 여러 번 inner join 한다
  const andTags = q.mode === "and" ? q.tagIds : [];
  const orTags = q.mode === "or" ? q.tagIds : [];
  const embeds = [
    ...andTags.map((_, i) => `t${i}:episode_tags!inner(tag_id)`),
    ...(orTags.length ? ["episode_tags!inner(tag_id)"] : []),
  ];
  let idQuery = supabase
    .from("episodes")
    .select(["id", ...embeds].join(", "), { count: "exact" })
    .order("anime_ep", { ascending: q.sort === "asc" })
    .order("id", { ascending: q.sort === "asc" });
  andTags.forEach((tagId, i) => {
    idQuery = idQuery.eq(`t${i}.tag_id`, tagId);
  });
  if (orTags.length) idQuery = idQuery.in("episode_tags.tag_id", orTags);

  // 검색: 제목/일본어 제목/편 이름, 정확한 화수, 이름이나 별칭이 검색어를 포함하는 태그가 붙은 에피소드
  const text = q.query.trim();
  if (text) {
    const conds: string[] = [];
    const like = toLikePattern(text);
    if (like) conds.push(`title_ko.ilike.*${like}*`, `title_jp.ilike.*${like}*`, `arc_name.ilike.*${like}*`);
    const num = /^(\d+)\s*화?$/.exec(text);
    if (num) conds.push(`anime_ep.eq.${Number(num[1])}`);

    const needle = normalize(text);
    const tagIds = (await getTags())
      .filter((t) => tagSearchTerms(t).some((term) => term.includes(needle)))
      .map((t) => t.id);
    if (tagIds.length) {
      const rows = await fetchAllRows<{ episode_id: number }>(
        (from, to) => supabase.from("episode_tags").select("episode_id").in("tag_id", tagIds).range(from, to),
        "episode_tags",
      );
      const ids = [...new Set(rows.map((r) => r.episode_id))];
      if (ids.length) conds.push(`id.in.(${ids.join(",")})`);
    }
    // 조건이 하나도 없으면(특수문자만 입력 등) 아무것도 일치하지 않게 한다
    idQuery = idQuery.or(conds.length ? conds.join(",") : "id.eq.-1");
  }

  const { data: idRows, count, error } = await idQuery
    .range(offset, offset + limit - 1)
    .overrideTypes<{ id: number }[], { merge: false }>();
  if (error) {
    // 범위가 전체 개수를 넘으면(더 보기 중에 데이터가 줄어든 경우) 빈 페이지로 본다
    if (error.code === "PGRST103") return { episodes: [], total: offset };
    throw new Error(`Supabase episodes 조회 실패: ${error.message}`);
  }
  const ids = idRows.map((r) => r.id);
  if (ids.length === 0) return { episodes: [], total: count ?? 0 };

  const { data, error: fullError } = await supabase
    .from("episodes")
    .select(EPISODE_SELECT)
    .in("id", ids)
    .overrideTypes<EpisodeRow[], { merge: false }>();
  if (fullError) throw new Error(`Supabase episodes 조회 실패: ${fullError.message}`);
  const byId = new Map(data.map((r) => [r.id, r]));
  return {
    episodes: ids.flatMap((id) => {
      const row = byId.get(id);
      return row ? [toEpisode(row)] : [];
    }),
    total: count ?? ids.length,
  };
}

/** 태그별 에피소드 수 전체 (필터 칩 숫자용). episode_tags 의 tag_id 한 컬럼만 읽는다 */
export async function getTagCounts(): Promise<Record<string, number>> {
  const supabase = getSupabase();
  if (!supabase) return countEpisodesByTag(mockEpisodes);

  const rows = await fetchAllRows<{ tag_id: string }>(
    (from, to) => supabase.from("episode_tags").select("tag_id").order("episode_id").order("tag_id").range(from, to),
    "episode_tags",
  );
  const counts: Record<string, number> = {};
  for (const r of rows) counts[r.tag_id] = (counts[r.tag_id] ?? 0) + 1;
  return counts;
}

/** 정적 경로 생성용: 에피소드 id 만 가볍게 읽는다 */
export async function getEpisodeIds(): Promise<string[]> {
  const supabase = getSupabase();
  if (!supabase) return mockEpisodes.map((e) => e.id);

  const rows = await fetchAllRows<{ id: number }>(
    (from, to) => supabase.from("episodes").select("id").order("anime_ep").order("id").range(from, to),
    "episodes",
  );
  return rows.map((r) => String(r.id));
}

export async function getEpisode(id: string): Promise<Episode | undefined> {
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

/** 이전화 / 다음화 (anime_ep 순). 전체 목록을 읽지 않고 양옆 한 건씩만 조회한다 */
export async function getAdjacentEpisodes(
  animeEp: number,
): Promise<{ prev?: EpisodeNeighbor; next?: EpisodeNeighbor }> {
  const supabase = getSupabase();
  if (!supabase) {
    const sorted = [...mockEpisodes].sort((a, b) => a.animeEp - b.animeEp);
    const i = sorted.findIndex((e) => e.animeEp === animeEp);
    const pick = (e?: Episode): EpisodeNeighbor | undefined =>
      e && { id: e.id, animeEp: e.animeEp, titleKo: e.titleKo };
    return { prev: i > 0 ? pick(sorted[i - 1]) : undefined, next: i >= 0 ? pick(sorted[i + 1]) : undefined };
  }

  type Row = { id: number; anime_ep: number; title_ko: string };
  const near = async (dir: "prev" | "next") => {
    const base = supabase.from("episodes").select("id, anime_ep, title_ko");
    const { data, error } = await (dir === "prev" ? base.lt("anime_ep", animeEp) : base.gt("anime_ep", animeEp))
      .order("anime_ep", { ascending: dir === "next" })
      .limit(1)
      .maybeSingle()
      .overrideTypes<Row, { merge: false }>();
    if (error) throw new Error(`Supabase 인접 에피소드 조회 실패: ${error.message}`);
    return data ? { id: String(data.id), animeEp: data.anime_ep, titleKo: data.title_ko } : undefined;
  };
  const [prev, next] = await Promise.all([near("prev"), near("next")]);
  return { prev, next };
}
