import Link from "next/link";
import { photoUrl } from "@/data/food-photos";
import { getFoods } from "@/lib/foods";
import Thumb from "./Thumb";

/** 메인 화면의 먹방 띠: 소개가 있는 음식 바로가기 */
export default async function MukbangTeaser() {
  const foods = (await getFoods()).filter((f) => f.guide);
  if (foods.length === 0) return null;

  return (
    <section aria-labelledby="mukbang-teaser" className="sticker rounded-3xl bg-panel p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="mukbang-teaser" className="font-display text-xl">
          치이카와 먹방
        </h2>
        <Link href="/food" className="text-sm text-rose hover:underline">
          음식 전체 보기 →
        </Link>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {foods.map(({ tag, guide, count, photos }) => (
          <li key={tag.id}>
            <Link
              href={`/food/${tag.id}`}
              className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-chip px-3 py-2 hover:bg-yellow/60"
            >
              <Thumb
                url={photos[0] && photoUrl(photos[0], 120)}
                emoji={guide!.emoji}
                className="size-12 shrink-0 rounded-xl border-2 border-ink"
              />
              <span className="flex flex-col">
                <span className="font-display">{tag.nameKo}</span>
                <span className="text-xs text-muted">{count}개 화에 등장</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
