"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, ADMIN_COOKIE_MAX_AGE, checkPassword, requireAdmin } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import type { TagCategory, TagRole } from "@/types";

export type ActionResult = { ok: true } | { ok: false; error: string };

// ─────────────── 로그인 / 로그아웃 ───────────────

export async function login(_prev: string | null, formData: FormData): Promise<string | null> {
  const token = checkPassword(String(formData.get("password") ?? ""));
  if (!token) return "비밀번호가 올바르지 않습니다.";
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: ADMIN_COOKIE_MAX_AGE,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete({ name: ADMIN_COOKIE, path: "/admin" });
  redirect("/admin");
}

// ─────────────── 입력 검증 ───────────────

const ROLES: TagRole[] = ["main", "support", "cameo"];
const CATEGORIES: TagCategory[] = ["character", "place", "situation", "action", "food", "cameo", "object", "story"];

function parseEpisodeId(v: unknown): number {
  const s = String(v);
  if (!/^\d+$/.test(s)) throw new Error("잘못된 에피소드 ID");
  return Number(s);
}

function parseTagId(v: unknown): string {
  const s = String(v ?? "").trim();
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(s)) {
    throw new Error("태그 ID는 영문 소문자·숫자·-·_ 만 쓸 수 있습니다. (예: hachiware)");
  }
  return s;
}

function parseRole(v: unknown): TagRole | null {
  return ROLES.includes(v as TagRole) ? (v as TagRole) : null;
}

function parseTimestamp(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0) throw new Error("시점(초)은 0 이상의 정수여야 합니다.");
  return n;
}

async function run(fn: () => Promise<void>): Promise<ActionResult> {
  try {
    await requireAdmin();
    await fn();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

function dbError(error: { code?: string; message: string } | null) {
  if (!error) return;
  if (error.code === "23505") throw new Error("이미 이 에피소드에 붙어 있는 태그입니다.");
  throw new Error(error.message);
}

// ─────────────── 에피소드 태그 CUD ───────────────

export interface EpisodeTagInput {
  episodeId: string;
  tagId: string;
  role?: string | null;
  timestampSec?: number | string | null;
}

/** 기존 태그를 에피소드에 붙인다 */
export async function addEpisodeTag(input: EpisodeTagInput): Promise<ActionResult> {
  return run(async () => {
    const { error } = await getSupabaseAdmin()
      .from("episode_tags")
      .insert({
        episode_id: parseEpisodeId(input.episodeId),
        tag_id: parseTagId(input.tagId),
        role: parseRole(input.role),
        timestamp_sec: parseTimestamp(input.timestampSec),
      });
    dbError(error);
  });
}

/** 에피소드에 붙은 태그의 역할/시점을 수정한다 */
export async function updateEpisodeTag(input: EpisodeTagInput): Promise<ActionResult> {
  return run(async () => {
    const { error, count } = await getSupabaseAdmin()
      .from("episode_tags")
      .update(
        { role: parseRole(input.role), timestamp_sec: parseTimestamp(input.timestampSec) },
        { count: "exact" },
      )
      .eq("episode_id", parseEpisodeId(input.episodeId))
      .eq("tag_id", parseTagId(input.tagId));
    dbError(error);
    if (count === 0) throw new Error("수정할 태그 연결을 찾지 못했습니다. 새로고침해 주세요.");
  });
}

/** 에피소드에서 태그를 뗀다 (tags 테이블의 태그 자체는 남는다) */
export async function removeEpisodeTag(episodeId: string, tagId: string): Promise<ActionResult> {
  return run(async () => {
    const { error } = await getSupabaseAdmin()
      .from("episode_tags")
      .delete()
      .eq("episode_id", parseEpisodeId(episodeId))
      .eq("tag_id", parseTagId(tagId));
    dbError(error);
  });
}

export interface NewTagInput {
  id: string;
  nameKo: string;
  nameJp?: string;
  aliases?: string;
  category: string;
}

/** 새 태그를 만들고 바로 에피소드에 붙인다 */
export async function createTagForEpisode(
  episodeId: string,
  tag: NewTagInput,
  role?: string | null,
): Promise<ActionResult> {
  return run(async () => {
    const epId = parseEpisodeId(episodeId);
    const id = parseTagId(tag.id);
    const nameKo = tag.nameKo.trim();
    if (!nameKo) throw new Error("한국어 이름을 입력해 주세요.");
    if (!CATEGORIES.includes(tag.category as TagCategory)) throw new Error("잘못된 분류");

    const supabase = getSupabaseAdmin();
    const { error: tagError } = await supabase.from("tags").insert({
      id,
      name_ko: nameKo,
      name_jp: tag.nameJp?.trim() || null,
      aliases: (tag.aliases ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      category: tag.category,
      sort_order: 100,
    });
    if (tagError?.code === "23505") throw new Error(`태그 ID '${id}' 가 이미 있습니다. 기존 태그에서 골라 주세요.`);
    dbError(tagError);

    const { error } = await supabase
      .from("episode_tags")
      .insert({ episode_id: epId, tag_id: id, role: parseRole(role) });
    dbError(error);
  });
}
