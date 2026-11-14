export const metadata = { title: "관리자" };

/**
 * TODO: 에피소드/태그 등록·수정 폼 (한국판/일본판 유튜브 URL, 태그 다중 선택)
 * Supabase 연동 시 인증(관리자만 접근) 필요.
 */
export default function AdminPage() {
  return (
    <section className="sticker mx-auto max-w-lg rounded-3xl bg-panel px-6 py-16 text-center">
      <h1 className="font-display text-2xl">관리자 페이지</h1>
      <p className="mt-2 text-muted">준비 중입니다. 지금은 Supabase Table Editor에서 직접 수정해 주세요.</p>
    </section>
  );
}
