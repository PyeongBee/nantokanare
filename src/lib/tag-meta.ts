import type { Tag } from "@/types";

export const TAG_CATEGORY_LABEL: Record<Tag["category"], string> = {
  character: "캐릭터",
  object: "사물·장소",
  theme: "상황·주제",
};

export const TAG_CATEGORY_ICON: Record<Tag["category"], string> = {
  character: "🐾",
  object: "🍯",
  theme: "🏷️",
};
