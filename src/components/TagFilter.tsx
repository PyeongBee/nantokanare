"use client";

import { TAG_CATEGORY_ICON, TAG_CATEGORY_LABEL } from "@/lib/tag-meta";
import type { FilterMode, Tag, TagCategory } from "@/types";

interface Props {
  tags: Tag[];
  counts: Record<string, number>;
  selected: string[];
  mode: FilterMode;
  onToggle: (tagId: string) => void;
  onClear: () => void;
  onModeChange: (mode: FilterMode) => void;
}

const CATEGORY_ORDER: TagCategory[] = ["character", "place", "situation", "action", "food", "cameo", "object", "story"];

function Chip({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`pill-btn !px-4 !py-2 ${
        active ? "bg-primary" : "bg-chip hover:bg-yellow/60"
      }`}
    >
      {children}
      {count !== undefined && (
        <span className={`font-sans text-xs ${active ? "text-ink" : "text-muted"}`}>
          {count.toLocaleString()}
        </span>
      )}
    </button>
  );
}

export default function TagFilter({
  tags,
  counts,
  selected,
  mode,
  onToggle,
  onClear,
  onModeChange,
}: Props) {
  const groups = CATEGORY_ORDER.map((category) => ({
    category,
    items: tags.filter((t) => t.category === category),
  })).filter((g) => g.items.length > 0);

  return (
    <section aria-label="태그 필터" className="sticker rounded-3xl bg-panel p-4 sm:p-6">
      <div className="flex flex-col gap-5">
        {groups.map(({ category, items }, idx) => (
          <div key={category} className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
            <h2 className="flex shrink-0 items-center gap-1.5 font-display text-base sm:w-28 sm:pt-2">
              <span aria-hidden>{TAG_CATEGORY_ICON[category]}</span>
              {TAG_CATEGORY_LABEL[category]}
            </h2>
            <div className="flex flex-wrap gap-2.5">
              {idx === 0 && (
                <Chip active={selected.length === 0} onClick={onClear}>
                  모두
                </Chip>
              )}
              {items.map((tag) => (
                <Chip
                  key={tag.id}
                  active={selected.includes(tag.id)}
                  onClick={() => onToggle(tag.id)}
                  count={counts[tag.id] ?? 0}
                >
                  {tag.nameKo}
                </Chip>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3 border-t-2 border-dashed border-ink/25 pt-4 text-sm">
        <span className="font-display">여러 태그 선택 시</span>
        <div
          role="radiogroup"
          aria-label="필터 조건"
          className="inline-flex rounded-full border-2 border-ink bg-chip p-0.5"
        >
          {(
            [
              ["and", "모두 나오는 회차"],
              ["or", "하나라도 나오는 회차"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={mode === value}
              onClick={() => onModeChange(value)}
              className={`rounded-full px-3 py-1 font-display text-xs transition-colors sm:text-sm ${
                mode === value ? "bg-yellow" : "text-muted hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
