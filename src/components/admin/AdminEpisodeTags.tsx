"use client";

import { useId, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addEpisodeTag,
  createTagForEpisode,
  removeEpisodeTag,
  updateEpisodeTag,
  type ActionResult,
} from "@/app/admin/actions";
import { matchesQuery, toTagMap, type TagMap } from "@/lib/episodes";
import { TAG_CATEGORY_LABEL } from "@/lib/tag-meta";
import type { Episode, EpisodeTag, Tag, TagCategory } from "@/types";

const ROLE_LABEL: Record<string, string> = { "": "역할 없음", main: "주연", support: "조연", cameo: "카메오" };

const inputCls =
  "rounded-xl border-2 border-ink bg-card px-2.5 py-1 text-sm outline-none focus:ring-2 focus:ring-primary";
const smallBtn = "pill-btn !px-3 !py-1 !text-xs disabled:opacity-50";

/** 서버 액션 실행 → 성공 시 서버 컴포넌트 다시 읽기 */
function useMutation() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const mutate = (fn: () => Promise<ActionResult>, onSuccess?: () => void) => {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onSuccess?.();
      router.refresh();
    });
  };
  return { pending, error, mutate };
}

export default function AdminEpisodeTags({ episodes, tags }: { episodes: Episode[]; tags: Tag[] }) {
  const tagMap = useMemo(() => toTagMap(tags), [tags]);
  const [query, setQuery] = useState("");
  const [untaggedOnly, setUntaggedOnly] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const list = useMemo(
    () =>
      episodes.filter(
        (e) => (!untaggedOnly || e.tags.length === 0) && matchesQuery(e, query, tagMap),
      ),
    [episodes, query, untaggedOnly, tagMap],
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="sticker flex flex-wrap items-center gap-3 rounded-3xl bg-panel p-4">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="화수, 제목, 태그로 검색"
          className={`${inputCls} min-w-0 flex-1 !py-2`}
        />
        <label className="flex items-center gap-1.5 text-sm">
          <input type="checkbox" checked={untaggedOnly} onChange={(e) => setUntaggedOnly(e.target.checked)} />
          태그 없는 것만
        </label>
        <span className="text-sm text-muted">{list.length}개</span>
      </div>

      <ul className="flex flex-col gap-2">
        {list.map((ep) => (
          <li key={ep.id} className="sticker rounded-2xl p-3">
            <button
              type="button"
              onClick={() => setOpenId(openId === ep.id ? null : ep.id)}
              aria-expanded={openId === ep.id}
              className="flex w-full flex-wrap items-center gap-2 text-left"
            >
              <span className="rounded-full border-2 border-ink bg-primary px-2.5 py-0.5 font-display text-sm">
                {ep.animeEp}화
              </span>
              <span className="font-display">{ep.titleKo}</span>
              <span className="ml-auto flex flex-wrap gap-1">
                {ep.tags.length === 0 && <span className="text-xs text-rose">태그 없음</span>}
                {ep.tags.map((t) => (
                  <span key={t.tagId} className="rounded-full border-[1.5px] border-ink bg-chip px-2 py-0.5 text-xs">
                    #{tagMap.get(t.tagId)?.nameKo ?? t.tagId}
                  </span>
                ))}
              </span>
            </button>
            {openId === ep.id && (
              // 서버에서 태그 목록이 바뀌면 편집 상태를 초기화한다
              <EpisodeTagEditor
                key={ep.tags.map((t) => `${t.tagId}:${t.role ?? ""}:${t.timestampSec ?? ""}`).join("|")}
                episode={ep}
                tags={tags}
                tagMap={tagMap}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function EpisodeTagEditor({ episode, tags, tagMap }: { episode: Episode; tags: Tag[]; tagMap: TagMap }) {
  const { pending, error, mutate } = useMutation();

  return (
    <div className="mt-3 flex flex-col gap-3 border-t-2 border-dashed border-ink/30 pt-3">
      {episode.tags.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {episode.tags.map((et) => (
            <TagRow key={et.tagId} episodeId={episode.id} et={et} tag={tagMap.get(et.tagId)} pending={pending} mutate={mutate} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">아직 태그가 없습니다.</p>
      )}

      <AddTagForm episode={episode} tags={tags} pending={pending} mutate={mutate} />

      {error && <p className="text-sm text-rose">⚠️ {error}</p>}
    </div>
  );
}

type Mutate = ReturnType<typeof useMutation>["mutate"];

function TagRow({
  episodeId,
  et,
  tag,
  pending,
  mutate,
}: {
  episodeId: string;
  et: EpisodeTag;
  tag?: Tag;
  pending: boolean;
  mutate: Mutate;
}) {
  const [role, setRole] = useState(et.role ?? "");
  const [ts, setTs] = useState(et.timestampSec?.toString() ?? "");
  const [confirming, setConfirming] = useState(false);
  const dirty = role !== (et.role ?? "") || ts !== (et.timestampSec?.toString() ?? "");

  return (
    <li className="flex flex-wrap items-center gap-2">
      <span className="min-w-28 font-display">
        #{tag?.nameKo ?? et.tagId}
        <span className="ml-1 font-sans text-xs text-muted">{et.tagId}</span>
      </span>
      <select value={role} onChange={(e) => setRole(e.target.value)} className={inputCls} aria-label="역할">
        {Object.entries(ROLE_LABEL).map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <input
        type="number"
        min={0}
        value={ts}
        onChange={(e) => setTs(e.target.value)}
        placeholder="시점(초)"
        aria-label="등장 시점(초)"
        className={`${inputCls} w-24`}
      />
      <button
        type="button"
        disabled={!dirty || pending}
        onClick={() => mutate(() => updateEpisodeTag({ episodeId, tagId: et.tagId, role, timestampSec: ts }))}
        className={`${smallBtn} bg-sky`}
      >
        저장
      </button>
      {confirming ? (
        <>
          <button
            type="button"
            disabled={pending}
            onClick={() => mutate(() => removeEpisodeTag(episodeId, et.tagId))}
            className={`${smallBtn} bg-rose text-white`}
          >
            정말 삭제
          </button>
          <button type="button" onClick={() => setConfirming(false)} className={`${smallBtn} bg-chip`}>
            취소
          </button>
        </>
      ) : (
        <button type="button" disabled={pending} onClick={() => setConfirming(true)} className={`${smallBtn} bg-chip`}>
          삭제
        </button>
      )}
    </li>
  );
}

const tagLabel = (t: Tag) => `${t.nameKo} (${t.id})`;

function AddTagForm({
  episode,
  tags,
  pending,
  mutate,
}: {
  episode: Episode;
  tags: Tag[];
  pending: boolean;
  mutate: Mutate;
}) {
  const listId = useId();
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [pick, setPick] = useState("");
  const [role, setRole] = useState("");
  const [ts, setTs] = useState("");
  const [newTag, setNewTag] = useState({ id: "", nameKo: "", nameJp: "", aliases: "", category: "character" });

  const attached = new Set(episode.tags.map((t) => t.tagId));
  const available = tags.filter((t) => !attached.has(t.id));
  // "이름 (id)" 형식, id, 한국어 이름 중 하나로 입력해도 찾는다
  const picked = available.find((t) => pick === tagLabel(t) || pick === t.id || pick === t.nameKo);

  const reset = () => {
    setPick("");
    setRole("");
    setTs("");
    setNewTag({ id: "", nameKo: "", nameJp: "", aliases: "", category: "character" });
  };

  const roleSelect = (
    <select value={role} onChange={(e) => setRole(e.target.value)} className={inputCls} aria-label="역할">
      {Object.entries(ROLE_LABEL).map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );

  return (
    <div className="rounded-2xl bg-panel p-3">
      <div className="mb-2 flex gap-1.5">
        {(["existing", "new"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            aria-pressed={mode === m}
            className={`${smallBtn} ${mode === m ? "bg-primary" : "bg-chip"}`}
          >
            {m === "existing" ? "+ 기존 태그 추가" : "+ 새 태그 만들기"}
          </button>
        ))}
      </div>

      {mode === "existing" ? (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!picked) return;
            mutate(() => addEpisodeTag({ episodeId: episode.id, tagId: picked.id, role, timestampSec: ts }), reset);
          }}
        >
          <input
            list={listId}
            value={pick}
            onChange={(e) => setPick(e.target.value)}
            placeholder="태그 검색"
            className={`${inputCls} min-w-40 flex-1`}
          />
          <datalist id={listId}>
            {available.map((t) => (
              <option key={t.id} value={tagLabel(t)} />
            ))}
          </datalist>
          {roleSelect}
          <input
            type="number"
            min={0}
            value={ts}
            onChange={(e) => setTs(e.target.value)}
            placeholder="시점(초)"
            className={`${inputCls} w-24`}
          />
          <button type="submit" disabled={!picked || pending} className={`${smallBtn} bg-leaf`}>
            추가
          </button>
        </form>
      ) : (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            mutate(() => createTagForEpisode(episode.id, newTag, role), reset);
          }}
        >
          <input
            required
            value={newTag.id}
            onChange={(e) => setNewTag({ ...newTag, id: e.target.value.toLowerCase() })}
            placeholder="ID (예: kurimanju)"
            pattern="[a-z0-9][a-z0-9_\-]*"
            className={`${inputCls} w-40`}
          />
          <input
            required
            value={newTag.nameKo}
            onChange={(e) => setNewTag({ ...newTag, nameKo: e.target.value })}
            placeholder="한국어 이름"
            className={`${inputCls} w-32`}
          />
          <input
            value={newTag.nameJp}
            onChange={(e) => setNewTag({ ...newTag, nameJp: e.target.value })}
            placeholder="일본어 이름"
            className={`${inputCls} w-32`}
          />
          <input
            value={newTag.aliases}
            onChange={(e) => setNewTag({ ...newTag, aliases: e.target.value })}
            placeholder="별칭 (쉼표로 구분)"
            className={`${inputCls} w-40`}
          />
          <select
            value={newTag.category}
            onChange={(e) => setNewTag({ ...newTag, category: e.target.value })}
            className={inputCls}
            aria-label="분류"
          >
            {(Object.keys(TAG_CATEGORY_LABEL) as TagCategory[]).map((c) => (
              <option key={c} value={c}>
                {TAG_CATEGORY_LABEL[c]}
              </option>
            ))}
          </select>
          {roleSelect}
          <button type="submit" disabled={pending} className={`${smallBtn} bg-leaf`}>
            만들고 추가
          </button>
        </form>
      )}
    </div>
  );
}
