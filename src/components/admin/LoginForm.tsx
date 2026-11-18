"use client";

import { useActionState } from "react";
import { login } from "@/app/admin/actions";

export default function LoginForm() {
  const [error, formAction, pending] = useActionState(login, null);

  return (
    <form
      action={formAction}
      className="sticker mx-auto flex w-full max-w-sm flex-col gap-3 rounded-3xl bg-panel px-6 py-10"
    >
      <h1 className="text-center font-display text-2xl">관리자 로그인</h1>
      <input
        type="password"
        name="password"
        required
        autoFocus
        autoComplete="current-password"
        placeholder="비밀번호"
        className="rounded-2xl border-2 border-ink bg-card px-4 py-2 outline-none focus:ring-2 focus:ring-primary"
      />
      {error && <p className="text-sm text-rose">{error}</p>}
      <button type="submit" disabled={pending} className="pill-btn justify-center bg-primary disabled:opacity-60">
        {pending ? "확인 중…" : "로그인"}
      </button>
    </form>
  );
}
