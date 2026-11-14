"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { countEpisodesByTag, filterEpisodes, toTagMap } from "@/lib/episodes";
import type { Episode, FilterMode, SortOrder, Tag } from "@/types";
import EpisodeCard from "./EpisodeCard";
import TagFilter from "./TagFilter";

interface Props {
  episodes: Episode[];
  tags: Tag[];
}

/**
 * 필터/검색 상태는 URL 쿼리스트링이 단일 진실 원천:
 *   /?tags=hachiware,usagi&mode=and&q=카메라&sort=desc
 */
export default function EpisodeBrowser({ episodes, tags }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const validTagIds = useMemo(() => new Set(tags.map((t) => t.id)), [tags]);
  const selected = (params.get("tags") ?? "")
    .split(",")
    .filter((id) => validTagIds.has(id));
  const mode: FilterMode = params.get("mode") === "or" ? "or" : "and";
  const sort: SortOrder = params.get("sort") === "desc" ? "desc" : "asc";
  const query = params.get("q") ?? "";

  // 입력창은 로컬 상태로 두어 한글 IME 조합이 끊기지 않게 한다
  const [input, setInput] = useState(query);

  function update(next: { tags?: string[]; mode?: FilterMode; q?: string; sort?: SortOrder }) {
    const sp = new URLSearchParams(params.toString());
    const set = (key: string, value: string | undefined, dflt = "") => {
      if (value && value !== dflt) sp.set(key, value);
      else sp.delete(key);
    };
    if (next.tags !== undefined) set("tags", next.tags.join(","));
    if (next.mode !== undefined) set("mode", next.mode, "and");
    if (next.q !== undefined) set("q", next.q.trim());
    if (next.sort !== undefined) set("sort", next.sort, "asc");
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const counts = useMemo(() => countEpisodesByTag(episodes), [episodes]);
  const tagMap = useMemo(() => toTagMap(tags), [tags]);
  const results = filterEpisodes(episodes, { tagIds: selected, mode, query }, tagMap, sort);

  const hasFilter = selected.length > 0 || query !== "";

  return (
    <div className="flex flex-col gap-6">
      <div className="relative">
        <Search
          size={20}
          aria-hidden
          className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-ink"
        />
        <input
          type="search"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            update({ q: e.target.value });
          }}
          placeholder="제목, 캐릭터, 별칭으로 검색 (예: 하치와레, 토끼, 11화)"
          aria-label="에피소드 검색"
          className="sticker w-full rounded-full py-3.5 pl-13 pr-5 text-base outline-none transition placeholder:text-muted/70 focus:bg-panel"
        />
      </div>

      <TagFilter
        tags={tags}
        counts={counts}
        selected={selected}
        mode={mode}
        onToggle={(id) =>
          update({
            tags: selected.includes(id) ? selected.filter((t) => t !== id) : [...selected, id],
          })
        }
        onClear={() => update({ tags: [] })}
        onModeChange={(m) => update({ mode: m })}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="rounded-full bg-panel/80 px-3 py-1 text-sm" aria-live="polite">
          <strong className="font-display text-base text-rose">{results.length}</strong>개의 에피소드
        </p>
        <div className="flex items-center gap-2">
          {hasFilter && (
            <button
              type="button"
              onClick={() => {
                setInput("");
                router.replace(pathname, { scroll: false });
              }}
              className="pill-btn bg-white !py-1 !text-xs"
            >
              <X size={14} aria-hidden /> 필터 초기화
            </button>
          )}
          <select
            value={sort}
            onChange={(e) => update({ sort: e.target.value as SortOrder })}
            aria-label="정렬"
            className="rounded-full border-2 border-ink bg-white px-3 py-1 font-display text-sm shadow-[0_2px_0_0_var(--ink)]"
          >
            <option value="asc">회차 오름차순</option>
            <option value="desc">회차 내림차순</option>
          </select>
        </div>
      </div>

      {results.length === 0 ? (
        <p className="rounded-3xl border-2 border-dashed border-ink/40 bg-panel/70 px-4 py-16 text-center">
          조건에 맞는 에피소드가 없어요. 필터를 줄이거나 &lsquo;하나라도 나오는 회차&rsquo;로 바꿔 보세요.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((ep) => (
            <li key={ep.id} className="flex">
              <EpisodeCard episode={ep} tagMap={tagMap} activeTagIds={selected} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
