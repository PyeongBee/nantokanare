import type { NextRequest } from "next/server";
import { getEpisodePage, getTags } from "@/lib/data";
import { EPISODE_PAGE_SIZE, parseEpisodeQuery } from "@/lib/episodes";

/**
 * 에피소드 목록의 다음 페이지 ("더 보기" 가 호출한다).
 *   GET /api/episodes?tags=hachiware,usagi&mode=and&q=카메라&sort=desc&offset=100
 * 조건 파라미터는 홈 화면의 URL 쿼리스트링과 같고, offset 만 추가로 받는다. 한 번에 EPISODE_PAGE_SIZE(100)개를 돌려준다.
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const rawOffset = Number(sp.get("offset") ?? 0);
  const offset = Number.isSafeInteger(rawOffset) && rawOffset > 0 ? rawOffset : 0;

  try {
    const tags = await getTags();
    const query = parseEpisodeQuery((key) => sp.get(key), new Set(tags.map((t) => t.id)));
    const page = await getEpisodePage(query, offset, EPISODE_PAGE_SIZE);
    return Response.json(page);
  } catch (e) {
    console.error("[api/episodes]", e instanceof Error ? e.message : e);
    return Response.json({ error: "에피소드를 불러오지 못했어요." }, { status: 500 });
  }
}
