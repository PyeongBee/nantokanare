import { FOOD_PHOTOS, type FoodPhoto } from "@/data/food-photos";
import { FOOD_GUIDES, originOf, type FoodGuide, type FoodOrigin } from "@/data/foods";
import type { Tag } from "@/types";
import { getEpisodePage, getTagCounts, getTags } from "./data";

export interface FoodSummary {
  tag: Tag;
  count: number;
  origin: FoodOrigin;
  guide?: FoodGuide;
  photos: FoodPhoto[];
}

/** 음식 태그 전체. 소개가 있는 음식이 먼저, 그 안에서는 많이 나온 순 */
export async function getFoods(): Promise<FoodSummary[]> {
  const [tags, counts] = await Promise.all([getTags(), getTagCounts()]);
  return tags
    .filter((t) => t.category === "food" && (counts[t.id] ?? 0) > 0)
    .map((tag) => ({
      tag,
      count: counts[tag.id] ?? 0,
      origin: originOf(tag.nameKo),
      guide: FOOD_GUIDES[tag.nameKo],
      photos: FOOD_PHOTOS[tag.nameKo] ?? [],
    }))
    .sort(
      (a, b) =>
        Number(Boolean(b.guide)) - Number(Boolean(a.guide)) ||
        Number(b.photos.length > 0) - Number(a.photos.length > 0) ||
        b.count - a.count ||
        a.tag.nameKo.localeCompare(b.tag.nameKo, "ko"),
    );
}

export async function getFood(tagId: string) {
  const tags = await getTags();
  const tag = tags.find((t) => t.id === tagId && t.category === "food");
  if (!tag) return undefined;
  const { episodes } = await getEpisodePage({ tagIds: [tag.id], mode: "and", query: "", sort: "asc" });
  return { tag, tags, episodes, origin: originOf(tag.nameKo), guide: FOOD_GUIDES[tag.nameKo], photos: FOOD_PHOTOS[tag.nameKo] ?? [] };
}
