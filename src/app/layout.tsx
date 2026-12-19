import type { Metadata } from "next";
import { Gowun_Dodum, Jua } from "next/font/google";
import Link from "next/link";
import { Bush, Butterfly, Flower } from "@/components/Decor";
import GithubIcon from "@/components/GithubIcon";
import SiteNav, { NavLinks } from "@/components/SiteNav";
import { Suspense } from "react";
import "./globals.css";

const jua = Jua({ weight: "400", variable: "--font-jua", preload: false });
const gowun = Gowun_Dodum({ weight: "400", variable: "--font-gowun", preload: false });

export const metadata: Metadata = {
  title: {
    default: "난토카나레 | 치이카와 에피소드 태그 검색",
    template: "%s | 난토카나레",
  },
  description:
    "어떻게든 되겠지! 치이카와(먼작귀) 에피소드를 캐릭터 태그로 검색하고 한국판·일본판 유튜브로 바로 보는 아카이브",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${jua.variable} ${gowun.variable} h-full antialiased`}>
      <body className="relative flex min-h-full flex-col overflow-x-hidden">
        {/* 배경 장식 */}
        <div aria-hidden className="pointer-events-none absolute inset-0 z-0">
          <Flower className="absolute left-3 top-24 w-8 -rotate-12 sm:left-10 sm:w-12" />
          <Flower className="absolute right-4 top-40 hidden w-7 rotate-6 sm:right-16 sm:block sm:w-10" petal="#d9c8f5" />
          <Flower className="absolute right-[18%] top-10 hidden w-8 sm:block" petal="#bcd8f3" />
          <Butterfly className="absolute right-6 top-64 hidden w-14 rotate-12 sm:block lg:right-24" />
        </div>

        <header className="relative z-10">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 pb-2 pt-5 sm:px-6">
            <Link href="/" className="logo font-display text-4xl sm:text-5xl">
              난토카나레
            </Link>
            <p className="sticker hidden rounded-full bg-panel px-4 py-1.5 font-display text-sm sm:block">
              어떻게든 되겠지!
            </p>
          </div>
          {/* usePathname 은 동적 라우트에서 Suspense 경계가 필요하다 */}
          <Suspense fallback={<NavLinks pathname={null} />}>
            <SiteNav />
          </Suspense>
        </header>

        <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>

        <footer className="relative z-10 mt-16">
          <Bush className="pointer-events-none absolute bottom-0 left-0 w-44 sm:w-64" />
          <Bush className="pointer-events-none absolute bottom-0 right-0 w-40 -scale-x-100 sm:w-60" />
          <p className="relative px-4 pb-4 pt-24 text-center text-xs text-muted sm:pt-28">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-panel/90 px-3 py-1">
              비공식 팬 아카이브 by 평비
              <a
                href="https://github.com/PyeongBee/nantokanare"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub 저장소 (새 창)"
                title="GitHub 저장소"
                className="inline-flex text-ink transition-colors hover:text-rose"
              >
                <GithubIcon className="size-4" />
              </a>
            </span>
          </p>
        </footer>
      </body>
    </html>
  );
}
