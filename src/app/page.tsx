import { Suspense } from "react";
import EpisodeBrowser from "@/components/EpisodeBrowser";
import MukbangTeaser from "@/components/food/MukbangTeaser";
import { connection } from "next/server";
import { getEpisodePage, getTagCounts, getTags } from "@/lib/data";
import { parseEpisodeQuery } from "@/lib/episodes";

export default function Home(props: PageProps<"/">) {
  return (
    <div className="flex flex-col gap-6">
      <section className="py-2 text-center sm:py-4">
        <h1 className="font-display text-3xl leading-snug sm:text-4xl">
          몇 화에 누가 나올까?
        </h1>
        <p className="mx-auto mt-3 w-fit max-w-full rounded-2xl bg-panel/70 px-4 py-1 text-sm text-muted sm:text-base">
          캐릭터 태그로 에피소드를 찾고, 한국판·일본판 유튜브로 바로 보세요.
        </p>
      </section>
      <Suspense fallback={null}>
        <Teaser />
      </Suspense>
      {/* 데이터는 캐시하지 않고 요청 때마다 읽는다. 그래서 searchParams 와 DB 조회를 Suspense 안에서 await 한다.
          (EpisodeBrowser 의 useSearchParams 도 이 경계가 받는다) */}
      <Suspense fallback={<p className="py-20 text-center font-display text-muted">불러오는 중…</p>}>
        <Episodes searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Teaser() {
  await connection();
  return <MukbangTeaser />;
}

async function Episodes({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const sp = await searchParams;
  const get = (key: string) => {
    const v = sp[key];
    return Array.isArray(v) ? v[0] : v;
  };

  const tags = await getTags();
  const query = parseEpisodeQuery(get, new Set(tags.map((t) => t.id)));
  // 첫 100개만 읽는다. 나머지는 "더 보기" 가 /api/episodes 로 이어서 가져온다
  const [page, counts] = await Promise.all([getEpisodePage(query, 0), getTagCounts()]);

  return <EpisodeBrowser tags={tags} counts={counts} initialEpisodes={page.episodes} total={page.total} />;
}
