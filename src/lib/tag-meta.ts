import type { Tag } from "@/types";

export const TAG_CATEGORY_LABEL: Record<Tag["category"], string> = {
  character: "캐릭터",
  place: "장소",
  situation: "상황",
  action: "행동",
  food: "음식",
  cameo: "카메오",
  object: "물건",
  story: "스토리",
};

export const TAG_CATEGORY_ICON: Record<Tag["category"], string> = {
  character: "🐾",
  place: "📍",
  situation: "💭",
  action: "🏃",
  food: "🍙",
  cameo: "👀",
  object: "🧸",
  story: "📖",
};
