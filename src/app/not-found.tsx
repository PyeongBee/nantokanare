import Link from "next/link";

export default function NotFound() {
  return (
    <section className="sticker mx-auto max-w-lg rounded-3xl bg-panel px-6 py-16 text-center">
      <h1 className="font-display text-3xl">앗, 찾을 수 없어요</h1>
      <p className="mt-2 text-muted">존재하지 않는 에피소드이거나 주소가 바뀌었어요.</p>
      <Link href="/" className="pill-btn mt-6 bg-primary !px-6 !py-2">
        목록으로
      </Link>
    </section>
  );
}
