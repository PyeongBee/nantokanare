"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { toYoutubeEmbedUrl } from "@/lib/episodes";
import WatchButtons from "./WatchButtons";

type Lang = "ko" | "jp";

export default function VideoTabs({
  koUrl,
  jpUrl,
  title,
}: {
  koUrl: string | null;
  jpUrl: string | null;
  title: string;
}) {
  const [lang, setLang] = useState<Lang>(koUrl ? "ko" : "jp");
  const url = lang === "ko" ? koUrl : jpUrl;
  const embed = toYoutubeEmbedUrl(url);

  // cacheComponents 에서는 다른 화로 이동해도 이전 페이지가 <Activity> 로 display:none 상태로 남고,
  // iframe 영상은 숨겨져도 재생이 계속된다. 페이지가 숨겨질 때(또는 언마운트될 때) effect 정리 함수에서
  // iframe 주소를 about:blank 로 바꿔 소리를 즉시 끊고, 다시 보이면 원래 주소를 복구한다.
  // (상태 변경 → 재렌더에 맡기면 숨겨진 트리는 낮은 우선순위로 처리돼 소리가 한동안 이어질 수 있다)
  const iframeRef = useRef<HTMLIFrameElement>(null);
  useLayoutEffect(() => {
    const el = iframeRef.current;
    if (!el || !embed) return;
    if (el.src !== embed) el.src = embed;
    return () => {
      el.src = "about:blank";
    };
  }, [embed]);

  return (
    <section aria-label="영상" className="flex flex-col gap-3">
      <div role="tablist" className="inline-flex w-fit rounded-full border-2 border-ink bg-chip p-0.5">
        {(
          [
            ["ko", "한국판", koUrl, "bg-yellow"],
            ["jp", "일본판", jpUrl, "bg-sky"],
          ] as const
        ).map(([value, label, link, activeColor]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={lang === value}
            disabled={!link}
            onClick={() => setLang(value)}
            className={`rounded-full px-4 py-1.5 font-display text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
              lang === value ? activeColor : "text-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {embed ? (
        <div className="sticker aspect-video overflow-hidden rounded-3xl bg-black">
          <iframe
            ref={iframeRef}
            src={embed}
            title={`${title} (${lang === "ko" ? "한국판" : "일본판"})`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
            className="h-full w-full"
          />
        </div>
      ) : (
        <p className="rounded-3xl border-2 border-dashed border-ink/40 bg-white/60 py-16 text-center text-muted">
          아직 연결된 영상 링크가 없어요.
        </p>
      )}

      <WatchButtons koUrl={koUrl} jpUrl={jpUrl} />
    </section>
  );
}
