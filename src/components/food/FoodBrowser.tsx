"use client";

import { useState } from "react";
import { photoPage } from "@/data/food-photos";
import { ORIGIN_LABEL, type FoodOrigin } from "@/data/foods";
import type { FoodSummary } from "@/lib/foods";
import FoodCard from "./FoodCard";

const FILTERS: (FoodOrigin | "all")[] = ["all", "japanese", "adopted", "foreign"];

export default function FoodBrowser({ foods }: { foods: FoodSummary[] }) {
  const [filter, setFilter] = useState<FoodOrigin | "all">("all");
  const shown = filter === "all" ? foods : foods.filter((f) => f.origin === filter);

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="음식 분류" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`pill-btn ${filter === f ? "bg-primary" : "bg-chip"}`}
          >
            {f === "all" ? "전체" : ORIGIN_LABEL[f]}
            <span className="font-sans text-xs">
              {f === "all" ? foods.length : foods.filter((x) => x.origin === f).length}
            </span>
          </button>
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {shown.map((food) => (
          <li key={food.tag.id} className="flex">
            <FoodCard food={food} />
          </li>
        ))}
      </ul>
      <details className="rounded-3xl bg-panel/80 px-5 py-3 text-xs">
        <summary className="cursor-pointer font-display text-sm">사진 출처 (위키미디어 커먼스)</summary>
        <ul className="mt-2 flex flex-col gap-1">
          {foods.flatMap((f) =>
            f.photos.slice(0, 1).map((p) => (
              <li key={p.file}>
                {f.tag.nameKo}:{" "}
                <a href={photoPage(p)} target="_blank" rel="noopener noreferrer" className="underline">
                  {p.author} · {p.license}
                </a>
              </li>
            )),
          )}
        </ul>
      </details>
    </div>
  );
}
