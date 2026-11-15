import { Suspense } from "react";
import EpisodeBrowser from "@/components/EpisodeBrowser";
import { getEpisodes, getTags } from "@/lib/data";

export default function Home() {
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
      {/* 데이터는 캐시하지 않고 요청 때마다 읽는다. 그래서 Suspense 안에서 await 한다. (EpisodeBrowser 의 useSearchParams 도 이 경계가 받는다) */}
      <Suspense fallback={<p className="py-20 text-center font-display text-muted">불러오는 중…</p>}>
        <Episodes />
      </Suspense>
    </div>
  );
}

async function Episodes() {
  const [episodes, tags] = await Promise.all([getEpisodes(), getTags()]);
  return <EpisodeBrowser episodes={episodes} tags={tags} />;
}
