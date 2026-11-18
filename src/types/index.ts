export type TagCategory = "character" | "place" | "situation" | "action" | "food" | "cameo" | "object" | "story";

export interface Tag {
  id: string;
  nameKo: string;
  nameJp?: string;
  /** 검색용 별칭 (예: 우사기 = 토끼) */
  aliases?: string[];
  category: TagCategory;
}

export type TagRole = "main" | "support" | "cameo";

export interface EpisodeTag {
  tagId: string;
  role?: TagRole;
  /** 해당 태그가 등장하는 시점(초). 유튜브 링크에 &t= 로 점프할 때 사용 */
  timestampSec?: number;
}

export interface Episode {
  id: string;
  animeEp: number;
  titleKo: string;
  titleJp?: string;
  arcName?: string;
  summary?: string;
  thumbnailUrl?: string;
  /** 한국판 유튜브 링크 (없으면 null) */
  youtubeKoUrl: string | null;
  /** 일본판 유튜브 링크 (없으면 null) */
  youtubeJpUrl: string | null;
  tags: EpisodeTag[];
}

export type FilterMode = "and" | "or";

export interface EpisodeFilter {
  tagIds: string[];
  mode: FilterMode;
  query: string;
}

export type SortOrder = "asc" | "desc";

/** 목록 조회 조건 (URL 쿼리스트링과 1:1). 정렬 기본값은 내림차순(최신 화 먼저). */
export interface EpisodeQuery extends EpisodeFilter {
  sort: SortOrder;
}

/** 이전화/다음화 링크에 필요한 최소 정보 */
export type EpisodeNeighbor = Pick<Episode, "id" | "animeEp" | "titleKo">;
