import { createClient } from "@supabase/supabase-js";
import { classifyEpisodeTags, type TagVocabEntry } from "./episode-tagger";

/**
 * 한국판 유튜브 재생목록(AniBox)에서 새 에피소드를 찾아 Supabase episodes 에 삽입한다. (서버 전용)
 *
 * 제목 형식:  "[전편공개]먼작귀(먼가 작고 귀여운 녀석) 98화_정말로 있었던 무서운 이야기 3"
 *   → anime_ep = 98, title_ko = "정말로 있었던 무서운 이야기 3"
 * '화_' 패턴이 없는 영상(혼잣말 1시간 ver., 성우 인터뷰 등 특집)은 자동으로 건너뛴다.
 *
 * 이미 DB 에 있는 화수는 건드리지 않는다(수동으로 채운 태그/요약/일본판 링크 보존). 새 화수만 추가한다.
 * 새 에피소드의 태그는 영상 제목·설명란에서 기존 태그 이름/별칭을 찾아 자동으로 붙인다(episode-tagger.ts).
 * 태그 자체(tags 테이블)는 만들지 않는다. 새 캐릭터/주제는 tags 에 먼저 추가해야 이후 영상부터 붙는다.
 * 쓰기는 RLS 를 우회하는 service_role 키가 필요하므로 이 파일을 클라이언트 코드에서 import 하면 안 된다.
 */

const DEFAULT_PLAYLIST_ID = "PLsmaUhkCwW3q5q46uc9So2b4D-pZqVZOV";
const TITLE_RE = /(\d+)화_(.+)$/;

interface PlaylistItem {
  snippet?: { title?: string; description?: string; resourceId?: { videoId?: string } };
}

interface NewEpisodeRow {
  id: number;
  anime_ep: number;
  title_ko: string;
  thumbnail_url: string;
  youtube_ko_url: string;
}

export interface SyncResult {
  playlistItems: number;
  parsed: number;
  existing: number;
  inserted: { animeEp: number; titleKo: string; url: string; tags: string[] }[];
  dryRun: boolean;
}

/** playlistItems.list 를 끝까지 페이지네이션 (호출당 1 쿼터, 50개씩) */
async function fetchPlaylistItems(apiKey: string, playlistId: string): Promise<PlaylistItem[]> {
  const items: PlaylistItem[] = [];
  let pageToken: string | undefined;
  do {
    const params = new URLSearchParams({ part: "snippet", playlistId, maxResults: "50", key: apiKey });
    if (pageToken) params.set("pageToken", pageToken);
    const res = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?${params}`, { cache: "no-store" });
    if (!res.ok) {
      // 요청 URL 에 키가 들어 있으므로 URL 은 에러에 포함하지 않고 상태 코드와 API 메시지만 남긴다
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      throw new Error(`YouTube API ${res.status}: ${body?.error?.message ?? res.statusText}`);
    }
    const json = (await res.json()) as { items: PlaylistItem[]; nextPageToken?: string };
    items.push(...json.items);
    pageToken = json.nextPageToken;
  } while (pageToken);
  return items;
}

interface Candidate {
  row: NewEpisodeRow;
  videoTitle: string;
  description: string;
}

function toCandidate(item: PlaylistItem): Candidate | null {
  const title = item.snippet?.title;
  const videoId = item.snippet?.resourceId?.videoId;
  const m = title ? TITLE_RE.exec(title) : null;
  if (!title || !videoId || !m) return null;
  const animeEp = Number(m[1]);
  return {
    row: {
      id: animeEp, // 시드와 동일하게 id = anime_ep
      anime_ep: animeEp,
      title_ko: m[2].trim(),
      thumbnail_url: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      youtube_ko_url: `https://www.youtube.com/watch?v=${videoId}`,
    },
    videoTitle: title,
    description: item.snippet?.description ?? "",
  };
}

function requireEnv(...names: string[]): string {
  for (const n of names) {
    const v = process.env[n];
    if (v) return v;
  }
  throw new Error(`환경변수 ${names.join(" / ")} 가 설정되지 않았습니다.`);
}

export async function syncYoutubeEpisodes({ dryRun = false }: { dryRun?: boolean } = {}): Promise<SyncResult> {
  const apiKey = requireEnv("YOUTUBE_API_KEY");
  const playlistId = process.env.YOUTUBE_PLAYLIST_ID || DEFAULT_PLAYLIST_ID;
  const supabase = createClient(
    requireEnv("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const items = await fetchPlaylistItems(apiKey, playlistId);
  if (items.length === 0) {
    throw new Error("재생목록에서 영상을 하나도 읽지 못했습니다. 재생목록 ID/공개 여부를 확인하세요.");
  }

  // 같은 화수가 재생목록에 둘 이상이면 먼저 나온 것만 쓴다
  const candidates = new Map<number, Candidate>();
  for (const item of items) {
    const c = toCandidate(item);
    if (c && !candidates.has(c.row.anime_ep)) candidates.set(c.row.anime_ep, c);
  }

  const { data: existing, error: selectError } = await supabase.from("episodes").select("id, anime_ep");
  if (selectError) throw new Error(`episodes 조회 실패: ${selectError.message}`);
  const known = new Set(existing.flatMap((e) => [e.anime_ep as number, e.id as number]));

  const fresh = [...candidates.values()]
    .filter((c) => !known.has(c.row.anime_ep))
    .sort((a, b) => a.row.anime_ep - b.row.anime_ep);

  // 태그 어휘는 DB 의 tags 테이블(이름 + 별칭)을 그대로 쓴다
  const { data: vocab, error: tagError } = await supabase.from("tags").select("id, name_ko, aliases");
  if (tagError) throw new Error(`tags 조회 실패: ${tagError.message}`);
  const tagsByEp = new Map(
    fresh.map((c) => [c.row.anime_ep, [...classifyEpisodeTags(c.videoTitle, c.description, vocab as TagVocabEntry[])].sort()]),
  );

  if (fresh.length > 0 && !dryRun) {
    // ignoreDuplicates: 동시에 실행돼도 기존 행을 덮어쓰지 않는다
    const { error } = await supabase
      .from("episodes")
      .upsert(
        fresh.map((c) => c.row),
        { onConflict: "id", ignoreDuplicates: true },
      );
    if (error) throw new Error(`episodes 삽입 실패: ${error.message}`);

    // episode_tags 는 episodes 에 FK 이므로 에피소드를 먼저 넣은 뒤에 넣는다
    const tagRows = [...tagsByEp].flatMap(([ep, ids]) => ids.map((tag_id) => ({ episode_id: ep, tag_id })));
    if (tagRows.length > 0) {
      const { error: etError } = await supabase
        .from("episode_tags")
        .upsert(tagRows, { onConflict: "episode_id,tag_id", ignoreDuplicates: true });
      if (etError) throw new Error(`episode_tags 삽입 실패: ${etError.message}`);
    }
  }

  return {
    playlistItems: items.length,
    parsed: candidates.size,
    existing: existing.length,
    inserted: fresh.map((c) => ({
      animeEp: c.row.anime_ep,
      titleKo: c.row.title_ko,
      url: c.row.youtube_ko_url,
      tags: tagsByEp.get(c.row.anime_ep) ?? [],
    })),
    dryRun,
  };
}
