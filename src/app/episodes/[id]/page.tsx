import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import VideoTabs from "@/components/VideoTabs";
import { getAdjacentEpisodes, getEpisode, getEpisodeIds, getTags } from "@/lib/data";
import { toTagMap } from "@/lib/episodes";

export async function generateStaticParams() {
  // id 만 가볍게 읽는다 (태그까지 붙은 전체 에피소드를 읽지 않는다)
  return (await getEpisodeIds()).map((id) => ({ id }));
}

export async function generateMetadata(props: PageProps<"/episodes/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const ep = await getEpisode(id);
  return { title: ep ? `${ep.animeEp}화 ${ep.titleKo}` : "에피소드" };
}

export default function EpisodePage(props: PageProps<"/episodes/[id]">) {
  // 데이터는 캐시하지 않고 요청 때마다 읽는다. 그래서 params 와 DB 조회를 Suspense 안에서 await 한다.
  return (
    <Suspense fallback={<p className="py-20 text-center font-display text-muted">불러오는 중…</p>}>
      <EpisodeContent params={props.params} />
    </Suspense>
  );
}

async function EpisodeContent({ params }: Pick<PageProps<"/episodes/[id]">, "params">) {
  const { id } = await params;
  const episode = await getEpisode(id);
  if (!episode) notFound();

  // 이전/다음 화는 양옆 한 건씩만 조회한다 (전체 목록을 읽지 않는다)
  const [{ prev, next }, tags] = await Promise.all([getAdjacentEpisodes(episode.animeEp), getTags()]);
  const tagMap = toTagMap(tags);

  return (
    <article className="sticker flex flex-col gap-6 rounded-3xl bg-panel p-5 sm:p-8">
      <Link href="/" className="pill-btn w-fit bg-white !py-1 !text-xs">
        <ChevronLeft size={16} aria-hidden /> 목록으로
      </Link>

      <header>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border-2 border-ink bg-primary px-3 py-0.5 font-display">
            {episode.animeEp}화
          </span>
          {episode.arcName && <span className="text-sm text-muted">{episode.arcName}</span>}
        </div>
        <h1 className="mt-2 font-display text-3xl leading-snug sm:text-4xl">{episode.titleKo}</h1>
        {episode.titleJp && <p className="mt-1 text-muted">{episode.titleJp}</p>}
      </header>

      <VideoTabs koUrl={episode.youtubeKoUrl} jpUrl={episode.youtubeJpUrl} title={episode.titleKo} />

      {episode.summary && (
        <section>
          <h2 className="mb-2 font-display text-xl">줄거리</h2>
          <p className="leading-relaxed">{episode.summary}</p>
        </section>
      )}

      <section>
        <h2 className="mb-2 font-display text-xl">등장 태그</h2>
        <ul className="flex flex-wrap gap-2">
          {episode.tags.map((et) => {
            const tag = tagMap.get(et.tagId);
            if (!tag) return null;
            return (
              <li key={tag.id}>
                <Link
                  href={`/?tags=${tag.id}`}
                  className="pill-btn bg-chip hover:bg-primary"
                >
                  {tag.nameKo}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <nav aria-label="이전/다음 화" className="flex justify-between gap-3 border-t-2 border-dashed border-ink/25 pt-4">
        {prev ? (
          <Link href={`/episodes/${prev.id}`} className="inline-flex items-center gap-1 text-sm hover:text-rose">
            <ChevronLeft size={16} aria-hidden /> {prev.animeEp}화 {prev.titleKo}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/episodes/${next.id}`} className="inline-flex items-center gap-1 text-sm hover:text-rose">
            {next.animeEp}화 {next.titleKo} <ChevronRight size={16} aria-hidden />
          </Link>
        )}
      </nav>
    </article>
  );
}
