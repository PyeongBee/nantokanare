import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import FoodBrowser from "@/components/food/FoodBrowser";
import { getFoods } from "@/lib/foods";

export const metadata: Metadata = { title: "치이카와 먹방" };

export default function FoodPage() {
  return (
    <div className="flex flex-col gap-6">
      <section className="py-2 text-center">
        <h1 className="font-display text-3xl sm:text-4xl">치이카와 먹방</h1>
        <p className="mx-auto mt-3 w-fit max-w-full rounded-2xl bg-panel/70 px-4 py-1 text-sm text-muted sm:text-base">
          작중에 나온 음식이 몇 화에 나왔는지 찾고, 일본에서는 어떻게 먹는지 알아보세요.
        </p>
      </section>
      <Suspense fallback={<p className="py-20 text-center font-display text-muted">불러오는 중…</p>}>
        <Foods />
      </Suspense>
    </div>
  );
}

async function Foods() {
  // 다른 목록과 마찬가지로 요청 때마다 DB 를 읽는다
  await connection();
  return <FoodBrowser foods={await getFoods()} />;
}
