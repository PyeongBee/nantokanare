import Link from "next/link";
import { photoUrl } from "@/data/food-photos";
import { ORIGIN_LABEL } from "@/data/foods";
import type { FoodSummary } from "@/lib/foods";
import Thumb from "./Thumb";

export default function FoodCard({ food }: { food: FoodSummary }) {
  const { tag, count, origin, guide, photos } = food;
  return (
    <Link
      href={`/food/${tag.id}`}
      className="sticker flex h-full w-full flex-col gap-2 rounded-3xl p-4 transition hover:-translate-y-0.5"
    >
      <span className="relative block">
        <Thumb
          url={photos[0] && photoUrl(photos[0], 500)}
          emoji={guide?.emoji ?? "🍽️"}
          className="aspect-[4/3] rounded-2xl border-2 border-ink"
        />
        <span className="absolute right-2 top-2 rounded-full border-2 border-ink bg-yellow px-2.5 py-0.5 font-display text-xs">
          {count}개 화
        </span>
      </span>
      <span className="font-display text-xl">{tag.nameKo}</span>
      {guide && <span className="text-sm">{guide.hook}</span>}
      <span className="mt-auto flex flex-wrap items-center gap-1.5 pt-1 text-xs text-muted">
        {origin !== "unsorted" && (
          <span className="rounded-full border-[1.5px] border-ink bg-chip px-2 py-0.5 text-ink">{ORIGIN_LABEL[origin]}</span>
        )}
        {!guide && "소개 준비 중"}
      </span>
    </Link>
  );
}
