import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { syncYoutubeEpisodes } from "@/lib/youtube-sync";

/**
 * Vercel Cron 이 호출하는 엔드포인트 (vercel.json 의 crons 참고).
 * Vercel 은 프로젝트에 CRON_SECRET 환경변수가 있으면 `Authorization: Bearer <CRON_SECRET>` 헤더를 붙여 호출한다.
 * 수동 확인: GET /api/cron/sync-youtube?dryRun=1  (같은 헤더 필요, DB 에 쓰지 않고 삽입 예정 목록만 반환)
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  // CRON_SECRET 이 없으면 누구나 호출할 수 있게 되므로 항상 거부한다 (fail closed)
  const authorized =
    Boolean(secret) && auth.length === expected.length && timingSafeEqual(Buffer.from(auth), Buffer.from(expected));
  if (!authorized) return new Response("Unauthorized", { status: 401 });

  const dryRun = request.nextUrl.searchParams.get("dryRun") === "1";

  try {
    const result = await syncYoutubeEpisodes({ dryRun });
    if (result.inserted.length > 0 && !dryRun) revalidateTag("episodes", "max");
    return Response.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("[sync-youtube]", message);
    return Response.json({ error: message }, { status: 500 });
  }
}
