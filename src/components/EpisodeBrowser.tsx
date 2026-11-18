"use client";

import { LoaderCircle, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { EPISODE_PAGE_SIZE, toTagMap, type TagMap } from "@/lib/episodes";
import type { Episode, FilterMode, SortOrder, Tag } from "@/types";
import EpisodeCard from "./EpisodeCard";
import TagFilter from "./TagFilter";

interface Props {
  tags: Tag[];
  /** 태그별 전체 에피소드 수 (필터 칩 숫자) */
  counts: Record<string, number>;
  /** 서버가 조건대로 필터·정렬해서 내려준 첫 페이지(최대 100개) */
  initialEpisodes: Episode[];
  /** 조건에 맞는 전체 개수 */
  total: number;
}

/** 칩/모드/정렬처럼 클릭 즉시 화면에 보여줘야 하는 조건 (검색어는 입력창이 따로 들고 있다) */
interface Controls {
  tags: string[];
  mode: FilterMode;
  sort: SortOrder;
}

const SEARCH_DEBOUNCE_MS = 300;

/**
 * 필터/검색/정렬 상태는 URL 쿼리스트링이 단일 진실 원천:
 *   /?tags=hachiware,usagi&mode=and&q=카메라&sort=asc   (sort 기본값은 desc = 최신 화 먼저)
 * 조건이 바뀌면 URL 이 바뀌고, 서버가 그 조건으로 첫 100개를 다시 읽어 내려준다.
 * 이후 페이지는 "더 보기" 가 /api/episodes 로 이어서 가져온다.
 *
 * 서버 응답을 기다리는 동안 느려 보이지 않도록:
 *  - 칩/모드/정렬은 useOptimistic 으로 클릭 즉시 바뀐다 (응답이 오면 서버 상태와 맞춰진다)
 *  - 검색창에 스피너, 목록 위에 "불러오는 중…" 표시. 응답이 빠르면 보이지 않도록 0.2초 지연을 둔다
 */
export default function EpisodeBrowser({ tags, counts, initialEpisodes, total }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const validTagIds = useMemo(() => new Set(tags.map((t) => t.id)), [tags]);
  const selected = (params.get("tags") ?? "")
    .split(",")
    .filter((id) => validTagIds.has(id));
  const mode: FilterMode = params.get("mode") === "or" ? "or" : "and";
  const sort: SortOrder = params.get("sort") === "asc" ? "asc" : "desc";
  const query = params.get("q") ?? "";

  // 화면에 보이는 조건. 전환(transition) 중에는 클릭한 값을 바로 보여 주고, 끝나면 URL 의 값으로 돌아온다
  const urlControls: Controls = { tags: selected, mode, sort };
  const [view, setView] = useOptimistic(urlControls);
  // URL 을 만들 때 쓰는 "가장 최근에 의도한 조건". 응답을 기다리는 중에 연달아 누른 클릭이 서로 덮어쓰지 않게 한다
  const intent = useRef<Controls>(urlControls);
  useEffect(() => {
    if (!isPending) intent.current = urlControls;
  });

  // 입력창은 로컬 상태로 두어 한글 IME 조합이 끊기지 않게 한다
  const [input, setInput] = useState(query);
  const inputRef = useRef(query);
  const [typing, setTyping] = useState(false); // 입력 후 디바운스를 기다리는 중
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(debounce.current), []);

  function navigate(next: Controls, q: string) {
    const sp = new URLSearchParams();
    if (next.tags.length) sp.set("tags", next.tags.join(","));
    if (next.mode !== "and") sp.set("mode", next.mode);
    if (q) sp.set("q", q);
    if (next.sort !== "desc") sp.set("sort", next.sort);
    const qs = sp.toString();
    startTransition(() => {
      setView(next);
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  function update({ q, ...controls }: Partial<Controls> & { q?: string }) {
    clearTimeout(debounce.current);
    setTyping(false);
    const merged: Controls = { ...intent.current, ...controls };
    intent.current = merged;
    // 칩을 누를 때도 아직 반영 전인 검색어가 함께 가도록 입력창의 현재 값을 쓴다
    navigate(merged, (q ?? inputRef.current).trim());
  }

  const tagMap = useMemo(() => toTagMap(tags), [tags]);
  const hasFilter = view.tags.length > 0 || input.trim() !== "";
  const busy = typing || isPending;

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
            const value = e.target.value;
            setInput(value);
            inputRef.current = value;
            setTyping(true);
            clearTimeout(debounce.current);
            debounce.current = setTimeout(() => update({ q: value }), SEARCH_DEBOUNCE_MS);
          }}
          placeholder="제목, 캐릭터, 별칭으로 검색 (예: 하치와레, 토끼, 11화)"
          aria-label="에피소드 검색"
          className="sticker w-full rounded-full py-3.5 pl-13 pr-12 text-base outline-none focus-visible:outline-none! transition placeholder:text-muted/70 focus:bg-panel"
        />
        {/* 입력 중이거나 결과를 기다리는 동안 돌아가는 스피너 */}
        <LoaderCircle
          size={20}
          aria-hidden
          className={`pointer-events-none absolute right-5 top-1/2 -mt-2.5 animate-spin text-rose transition-opacity ${
            busy ? "opacity-100" : "opacity-0"
          }`}
        />
        <span role="status" className="sr-only">
          {busy ? "검색 중" : ""}
        </span>
      </div>

      <TagFilter
        tags={tags}
        counts={counts}
        selected={view.tags}
        mode={view.mode}
        onToggle={(id) =>
          update({
            tags: view.tags.includes(id) ? view.tags.filter((t) => t !== id) : [...view.tags, id],
          })
        }
        onClear={() => update({ tags: [] })}
        onModeChange={(m) => update({ mode: m })}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="rounded-full bg-panel/80 px-3 py-1 text-sm" aria-live="polite">
          <strong className={`font-display text-base text-rose transition-opacity ${busy ? "opacity-40" : ""}`}>
            {total.toLocaleString()}
          </strong>
          개의 에피소드
        </p>
        {/* 개수 표시와 정렬 사이 가운데에 뜨는 로딩 알림. 응답이 빠르면 보이지 않도록 0.2초 지연한다 */}
        <div className="flex min-w-0 flex-1 justify-center" aria-hidden>
          <span
            className={`sticker inline-flex items-center gap-2 rounded-full bg-panel px-4 py-1 font-display text-sm transition-opacity duration-200 ${
              busy ? "opacity-100 delay-200" : "opacity-0"
            }`}
          >
            <LoaderCircle size={16} className="animate-spin text-rose" /> 불러오는 중…
          </span>
        </div>
        <div className="flex items-center gap-2">
          {hasFilter && (
            <button
              type="button"
              onClick={() => {
                clearTimeout(debounce.current);
                setTyping(false);
                setInput("");
                inputRef.current = "";
                const reset: Controls = { tags: [], mode: "and", sort: "desc" };
                intent.current = reset;
                navigate(reset, "");
              }}
              className="pill-btn bg-white !py-1 !text-xs"
            >
              <X size={14} aria-hidden /> 필터 초기화
            </button>
          )}
          <select
            value={view.sort}
            onChange={(e) => update({ sort: e.target.value as SortOrder })}
            aria-label="정렬"
            className="rounded-full border-2 border-ink bg-white px-3 py-1 font-display text-sm shadow-[0_2px_0_0_var(--ink)]"
          >
            <option value="desc">회차 내림차순</option>
            <option value="asc">회차 오름차순</option>
          </select>
        </div>
      </div>

      {/* 조건(URL)이 바뀌면 key 가 바뀌어 "더 보기" 로 붙인 목록이 초기화된다 */}
      <EpisodeList
        key={params.toString()}
        initialEpisodes={initialEpisodes}
        total={total}
        queryString={params.toString()}
        tagMap={tagMap}
        selected={selected}
        pending={busy}
      />
    </div>
  );
}

function EpisodeList({
  initialEpisodes,
  total,
  queryString,
  tagMap,
  selected,
  pending,
}: {
  initialEpisodes: Episode[];
  total: number;
  queryString: string;
  tagMap: TagMap;
  selected: string[];
  pending: boolean;
}) {
  const [extra, setExtra] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [exhausted, setExhausted] = useState(false);

  // 더 보기 도중에 새 에피소드가 올라오면 offset 이 밀려 같은 항목이 다시 올 수 있어 id 로 중복을 거른다
  const episodes = useMemo(() => {
    const seen = new Set<string>();
    return [...initialEpisodes, ...extra].filter((e) => !seen.has(e.id) && seen.add(e.id));
  }, [initialEpisodes, extra]);

  const loaded = initialEpisodes.length + extra.length;
  const hasMore = !exhausted && loaded < total;
  const remaining = Math.max(0, total - loaded);

  async function loadMore() {
    setLoading(true);
    setFailed(false);
    try {
      const sp = new URLSearchParams(queryString);
      sp.set("offset", String(loaded));
      const res = await fetch(`/api/episodes?${sp}`);
      if (!res.ok) throw new Error(String(res.status));
      const page = (await res.json()) as { episodes: Episode[] };
      if (page.episodes.length === 0) setExhausted(true);
      else setExtra((prev) => [...prev, ...page.episodes]);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  if (total === 0) {
    return (
      <p
        className={`rounded-3xl border-2 border-dashed border-ink/40 bg-panel/70 px-4 py-16 text-center transition-opacity duration-200 ${
          pending ? "opacity-40 delay-200" : ""
        }`}
      >
        조건에 맞는 에피소드가 없어요. 필터를 줄이거나 &lsquo;하나라도 나오는 회차&rsquo;로 바꿔 보세요.
      </p>
    );
  }

  // transition-delay 는 "도착할 상태"의 값을 따른다. 대기 시작(→pending)에만 delay-200 이 걸리므로
  // 응답이 0.2초 안에 오면 흐려짐·알림이 아예 보이지 않고, 끝날 때(pending→)는 지연 없이 바로 걷힌다
  return (
    <div className="flex flex-col gap-6" aria-busy={pending}>
      <ul
        className={`grid gap-4 transition-opacity duration-200 sm:grid-cols-2 lg:grid-cols-3 ${
          pending ? "opacity-40 delay-200" : ""
        }`}
      >
        {episodes.map((ep) => (
          <li key={ep.id} className="flex">
            <EpisodeCard episode={ep} tagMap={tagMap} activeTagIds={selected} />
          </li>
        ))}
      </ul>

      {(hasMore || failed) && (
        <div className="flex flex-col items-center gap-2">
          <button type="button" onClick={loadMore} disabled={loading} className="pill-btn bg-primary disabled:opacity-60">
            {loading && <LoaderCircle size={16} aria-hidden className="animate-spin" />}
            {loading ? "불러오는 중…" : `더 보기 (${Math.min(EPISODE_PAGE_SIZE, remaining).toLocaleString()}개)`}
          </button>
          {failed && (
            <p role="alert" className="text-sm text-rose">
              불러오지 못했어요. 다시 시도해 주세요.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
