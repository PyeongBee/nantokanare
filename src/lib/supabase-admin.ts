import { createClient } from "@supabase/supabase-js";

/**
 * 쓰기용 클라이언트 (service_role 키, RLS 우회). 서버 액션/라우트 핸들러에서만 import 할 것.
 * 클라이언트 컴포넌트에서 import 하면 안 된다.
 */
export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY / NEXT_PUBLIC_SUPABASE_URL 환경변수가 필요합니다.");
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
