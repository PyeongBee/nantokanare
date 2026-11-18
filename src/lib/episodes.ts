import type { Episode, EpisodeFilter, EpisodeQuery, SortOrder, Tag } from "@/types";

/**
 * 데이터 소스와 무관한 순수 함수들 (필터/검색/집계/URL 유틸).
 * 데이터 조회는 lib/data.ts 를 사용한다.
 */

export type TagMap = ReadonlyMap<string, Tag>;

/** 목록은 한 번에 이만큼씩 불러온다 */
export const EPISODE_PAGE_SIZE = 100;

const MAX_QUERY_LENGTH = 100;

/**
 * URL 쿼리스트링(page 의 searchParams, route handler 의 URLSearchParams 모두) → 목록 조회 조건.
 * 알 수 없는 태그 id 는 버리고, 정렬은 기본이 내림차순이다.
 */
export function parseEpisodeQuery(
  get: (key: string) => string | null | undefined,
  validTagIds: ReadonlySet<string>,
): EpisodeQuery {
  return {
    tagIds: (get("tags") ?? "").split(",").filter((id) => validTagIds.has(id)),
    mode: get("mode") === "or" ? "or" : "and",
    query: (get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH),
    sort: get("sort") === "asc" ? "asc" : "desc",
  };
}

export const toTagMap = (tags: Tag[]): TagMap => new Map(tags.map((t) => [t.id, t]));

export const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, "");

/** 태그의 검색 대상 문자열들 (한/일 이름 + 별칭) */
export function tagSearchTerms(tag: Tag): string[] {
  return [tag.nameKo, tag.nameJp, ...(tag.aliases ?? [])]
    .filter((s): s is string => Boolean(s))
    .map(normalize);
}

export function matchesQuery(episode: Episode, query: string, tagMap: TagMap): boolean {
  const q = normalize(query);
  if (!q) return true;
  const haystack = [
    episode.titleKo,
    episode.titleJp,
    episode.arcName,
    `${episode.animeEp}화`,
    String(episode.animeEp),
  ]
    .filter((s): s is string => Boolean(s))
    .map(normalize);
  if (haystack.some((h) => h.includes(q))) return true;
  return episode.tags.some((et) => {
    const tag = tagMap.get(et.tagId);
    return tag ? tagSearchTerms(tag).some((term) => term.includes(q)) : false;
  });
}

export function matchesTags(
  episode: Episode,
  tagIds: string[],
  mode: EpisodeFilter["mode"],
): boolean {
  if (tagIds.length === 0) return true;
  const own = new Set(episode.tags.map((t) => t.tagId));
  return mode === "and"
    ? tagIds.every((id) => own.has(id))
    : tagIds.some((id) => own.has(id));
}

export function filterEpisodes(
  list: Episode[],
  filter: EpisodeFilter,
  tagMap: TagMap,
  sort: SortOrder = "asc",
): Episode[] {
  const result = list.filter(
    (e) =>
      matchesTags(e, filter.tagIds, filter.mode) && matchesQuery(e, filter.query, tagMap),
  );
  result.sort((a, b) => (sort === "asc" ? a.animeEp - b.animeEp : b.animeEp - a.animeEp));
  return result;
}

/** 태그별 에피소드 수 (필터 칩 숫자 표시용) */
export function countEpisodesByTag(list: Episode[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const e of list) {
    for (const t of e.tags) counts[t.tagId] = (counts[t.tagId] ?? 0) + 1;
  }
  return counts;
}

/** 유튜브 링크에 시작 시점(초) 붙이기 */
export function withTimestamp(url: string, sec?: number): string {
  if (!sec) return url;
  try {
    const u = new URL(url);
    u.searchParams.set("t", String(sec));
    return u.toString();
  } catch {
    return url;
  }
}

/** 유튜브 URL → 임베드 URL (유효하지 않으면 null) */
export function toYoutubeEmbedUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    let id: string | null = null;
    if (u.hostname === "youtu.be") id = u.pathname.slice(1);
    else if (u.hostname.endsWith("youtube.com")) id = u.searchParams.get("v");
    return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
  } catch {
    return null;
  }
}
