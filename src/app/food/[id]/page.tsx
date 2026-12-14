import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import Thumb from "@/components/food/Thumb";
import VideoCard from "@/components/food/VideoCard";
import WatchButtons from "@/components/WatchButtons";
import { photoPage, photoUrl } from "@/data/food-photos";
import { ORIGIN_LABEL, type FoodOrigin } from "@/data/foods";
import { toTagMap } from "@/lib/episodes";
import { getFood } from "@/lib/foods";

export const metadata: Metadata = { title: "치이카와 먹방" };

const ORIGIN_ANSWER: Record<FoodOrigin, string> = {
  japanese: "네, 일본에서 오래 먹어 온 음식이에요.",
  adopted: "네, 밖에서 들어와 일본식으로 자리 잡았어요.",
  foreign: "일본에서도 먹지만, 뿌리는 다른 나라예요.",
  unsorted: "아직 조사 전이에요.",
};

export default function FoodDetailPage(props: PageProps<"/food/[id]">) {
  return (
    <Suspense fallback={<p className="py-20 text-center font-display text-muted">불러오는 중…</p>}>
      <FoodContent params={props.params} />
    </Suspense>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="sticker rounded-3xl bg-panel p-5 sm:p-6">
      <h2 className="mb-3 font-display text-2xl">{title}</h2>
      {children}
    </section>
  );
}

const Paragraphs = ({ items }: { items: string[] }) => (
  <div className="flex max-w-[65ch] flex-col gap-2 leading-relaxed">
    {items.map((t) => (
      <p key={t}>{t}</p>
    ))}
  </div>
);

async function FoodContent({ params }: Pick<PageProps<"/food/[id]">, "params">) {
  await connection();
  const { id } = await params;
  const food = await getFood(id);
  if (!food) notFound();
  const { tag, tags, episodes, origin, guide, photos } = food;
  const tagMap = toTagMap(tags);
  const emoji = guide?.emoji ?? "🍽️";

  return (
    <article className="flex flex-col gap-5">
      <Link href="/food" className="pill-btn w-fit bg-white !py-1 !text-xs">
        <ChevronLeft size={16} aria-hidden /> 음식 목록
      </Link>

      <header className="sticker flex flex-col gap-3 rounded-3xl bg-panel p-5 sm:flex-row sm:items-center sm:gap-6 sm:p-8">
        <span aria-hidden className="text-7xl">
          {emoji}
        </span>
        <div>
          <h1 className="font-display text-4xl">{tag.nameKo}</h1>
          {guide && (
            <p className="mt-1 text-muted">
              {guide.nameJp} · {guide.reading}
            </p>
          )}
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full border-2 border-ink bg-sky px-3 py-0.5 font-display">{ORIGIN_LABEL[origin]}</span>
            <span>
              <strong className="font-display">일본에서 먹나요?</strong> {ORIGIN_ANSWER[origin]}
            </span>
          </p>
        </div>
      </header>

      {photos.length > 0 && (
        <ul className={`grid gap-3 ${photos.length > 1 ? "sm:grid-cols-2" : ""}`}>
          {photos.map((p) => (
            <li key={p.file}>
              <figure className="sticker overflow-hidden rounded-3xl">
                <div role="img" aria-label={p.caption}>
                  <Thumb url={photoUrl(p, 960)} emoji={emoji} className="aspect-[4/3]" />
                </div>
                <figcaption className="flex flex-wrap justify-between gap-x-3 px-4 py-2 text-sm">
                  <span>{p.caption}</span>
                  <a href={photoPage(p)} target="_blank" rel="noopener noreferrer" className="text-xs text-muted underline">
                    사진: {p.author} · {p.license}
                  </a>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      )}

      <Section title={`치이카와에서는 ${episodes.length}개 화에 나와요`}>
        {guide?.inChiikawa && <p className="mb-4 max-w-[65ch] leading-relaxed">{guide.inChiikawa}</p>}
        <ol className="grid gap-3 md:grid-cols-2">
          {episodes.map((ep) => {
            const together = ep.tags
              .map((t) => tagMap.get(t.tagId))
              .filter((t) => t && t.id !== tag.id && t.category !== "character")
              .slice(0, 5);
            return (
              <li key={ep.id} className="flex gap-3 rounded-2xl border-2 border-ink bg-card p-3">
                <Thumb url={ep.thumbnailUrl} emoji={emoji} className="h-20 w-28 shrink-0 rounded-xl border-2 border-ink" />
                <div className="flex min-w-0 flex-col gap-1">
                  <Link href={`/episodes/${ep.id}`} className="font-display leading-snug hover:text-rose">
                    {ep.animeEp}화 {ep.titleKo}
                  </Link>
                  {together.length > 0 && (
                    <p className="text-xs text-muted">함께 나온 것: {together.map((t) => t!.nameKo).join(", ")}</p>
                  )}
                  <div className="mt-auto">
                    <WatchButtons koUrl={ep.youtubeKoUrl} jpUrl={ep.youtubeJpUrl} />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </Section>

      {!guide && (
        <p className="rounded-3xl border-2 border-dashed border-ink/40 bg-panel/70 px-4 py-10 text-center">
          이 음식의 유래와 먹는 법은 준비 중이에요.
        </p>
      )}

      {guide && (
        <>
          <Section title="어디서 왔을까">
            <Paragraphs items={guide.history} />
          </Section>
          <Section title="요즘은 이렇게 먹어요">
            <Paragraphs items={guide.today} />
            {guide.howTo && (
              <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {guide.howTo.map((step, i) => (
                  <li key={step.title} className="rounded-2xl border-2 border-ink bg-chip p-3">
                    <p className="font-display">
                      {i + 1}. {step.title}
                    </p>
                    <p className="mt-1 text-sm">{step.body}</p>
                  </li>
                ))}
              </ol>
            )}
          </Section>
          {guide.videos.length > 0 && (
            <Section title="먹고 만드는 영상">
              <ul className="grid gap-4 sm:grid-cols-2">
                {guide.videos.map((v) => (
                  <li key={v.youtubeId}>
                    <VideoCard {...v} />
                  </li>
                ))}
              </ul>
            </Section>
          )}
          <div className="rounded-3xl bg-panel/80 px-5 py-4 text-sm">
            <p className="font-display">참고한 글 (일본어)</p>
            <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
              {guide.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-rose">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </article>
  );
}
