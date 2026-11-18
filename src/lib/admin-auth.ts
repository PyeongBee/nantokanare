import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * 관리자 인증 (서버 전용). ADMIN_PASSWORD 환경변수 하나로 동작하는 단순한 방식.
 * 로그인하면 httpOnly 쿠키에 HMAC(비밀번호) 값을 저장하고, 요청마다 다시 계산해 비교한다.
 * 비밀번호를 바꾸면 기존 세션은 모두 무효가 된다.
 */

export const ADMIN_COOKIE = "nk_admin";
export const ADMIN_COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7일

export const isAdminConfigured = () => Boolean(process.env.ADMIN_PASSWORD);

function sessionToken(password: string) {
  return createHmac("sha256", password).update("nantokanare-admin-session").digest("hex");
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** 입력한 비밀번호가 맞으면 쿠키에 넣을 토큰을, 틀리면 null 을 돌려준다 */
export function checkPassword(input: string): string | null {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return null; // 미설정이면 항상 거부 (fail closed)
  return safeEqual(input, password) ? sessionToken(password) : null;
}

export async function isAdmin(): Promise<boolean> {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return false;
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  return Boolean(token) && safeEqual(token!, sessionToken(password));
}

export async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("관리자 로그인이 필요합니다.");
}
