"use client";

import { Play } from "lucide-react";
import { useState } from "react";

/** 누르기 전에는 썸네일만, 누르면 유튜브 플레이어를 불러온다 */
export default function VideoCard({ youtubeId, title }: { youtubeId: string; title: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <figure className="sticker overflow-hidden rounded-3xl">
      <div className="relative aspect-video bg-ink/10">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1`}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 size-full"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`${title} 재생`}
            className="absolute inset-0 grid place-items-center bg-cover bg-center"
            style={{ backgroundImage: `url(https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg)` }}
          >
            <span className="grid size-14 place-items-center rounded-full border-2 border-ink bg-primary">
              <Play aria-hidden size={24} />
            </span>
          </button>
        )}
      </div>
      <figcaption className="px-4 py-2 text-sm">{title}</figcaption>
    </figure>
  );
}
