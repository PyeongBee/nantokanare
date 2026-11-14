import Link from "next/link";
import type { TagMap } from "@/lib/episodes";
import type { Episode } from "@/types";
import WatchButtons from "./WatchButtons";

export default function EpisodeCard({
  episode,
  tagMap,
  activeTagIds = [],
}: {
  episode: Episode;
  tagMap: TagMap;
  activeTagIds?: string[];
}) {
  // 선택된 태그의 시점이 있으면 그 지점부터 재생
  const startSec = episode.tags.find(
    (t) => activeTagIds.includes(t.tagId) && t.timestampSec,
  )?.timestampSec;

  return (
    <article className="sticker flex w-full flex-col gap-3 rounded-3xl p-4 transition hover:-translate-y-0.5">
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border-2 border-ink bg-primary px-2.5 py-0.5 font-display text-sm">
            {episode.animeEp}화
          </span>
          {episode.arcName && <span className="text-xs text-muted">{episode.arcName}</span>}
        </div>
        <h3 className="mt-2 font-display text-xl leading-snug">
          <Link href={`/episodes/${episode.id}`} className="hover:text-rose hover:underline">
            {episode.titleKo}
          </Link>
        </h3>
        {episode.titleJp && <p className="text-xs text-muted">{episode.titleJp}</p>}
      </header>

      <ul className="flex flex-wrap gap-1.5">
        {episode.tags.map((et) => {
          const tag = tagMap.get(et.tagId);
          if (!tag) return null;
          const active = activeTagIds.includes(tag.id);
          return (
            <li
              key={tag.id}
              className={`rounded-full border-[1.5px] border-ink px-2.5 py-0.5 text-xs ${
                active ? "bg-primary" : "bg-chip"
              }`}
            >
              {tag.nameKo}
            </li>
          );
        })}
      </ul>

      <div className="mt-auto pt-1">
        <WatchButtons
          koUrl={episode.youtubeKoUrl}
          jpUrl={episode.youtubeJpUrl}
          startSec={startSec}
        />
      </div>
    </article>
  );
}
