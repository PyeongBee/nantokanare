import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import AdminEpisodeTags from "@/components/admin/AdminEpisodeTags";
import LoginForm from "@/components/admin/LoginForm";
import { isAdmin, isAdminConfigured } from "@/lib/admin-auth";
import { getEpisodes, getTags } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase";
import { logout } from "./actions";

export const metadata: Metadata = {
  title: "관리자",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className="flex flex-col gap-6">
      {/* 쿠키와 DB 를 요청마다 읽으므로 Suspense 안에서 await 한다 */}
      <Suspense fallback={<p className="py-20 text-center font-display text-muted">불러오는 중…</p>}>
        <AdminGate />
      </Suspense>
    </div>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="sticker mx-auto max-w-lg rounded-3xl bg-panel px-6 py-12 text-center">
      <h1 className="font-display text-2xl">{title}</h1>
      <div className="mt-2 text-sm text-muted">{children}</div>
    </section>
  );
}

async function AdminGate() {
  // 환경변수 확인보다 먼저 요청 시점으로 넘긴다 (빌드 때 env 가 없으면 "미설정" 화면이 정적으로 굳어 버리는 것 방지)
  await connection();
  if (!isAdminConfigured()) {
    return (
      <Notice title="관리자 페이지">
        서버 환경변수 <code>ADMIN_PASSWORD</code> 를 설정해야 사용할 수 있습니다.
      </Notice>
    );
  }
  if (!(await isAdmin())) return <LoginForm />;

  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return (
      <Notice title="관리자 페이지">
        Supabase 가 연결되어 있지 않습니다. <code>NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
        <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>, <code>SUPABASE_SERVICE_ROLE_KEY</code> 를
        설정해 주세요.
      </Notice>
    );
  }

  const [episodes, tags] = await Promise.all([getEpisodes(), getTags()]);
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">관리자</h1>
          <p className="text-sm text-muted">
            에피소드 {episodes.length}개 · 태그 {tags.length}개
          </p>
        </div>
        <form action={logout}>
          <button type="submit" className="pill-btn bg-chip hover:bg-yellow/60">
            로그아웃
          </button>
        </form>
      </header>
      <AdminEpisodeTags episodes={episodes} tags={tags} />
    </>
  );
}
