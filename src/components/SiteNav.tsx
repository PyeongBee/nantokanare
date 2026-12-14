"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "에피소드", icon: "📺" },
  { href: "/food", label: "치이카와 먹방", icon: "🍜" },
] as const;

export function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="주 메뉴" className="mx-auto flex max-w-6xl gap-2 px-4 pt-2 sm:px-6">
      {ITEMS.map(({ href, label, icon }) => {
        const active =
          pathname !== null &&
          (href === "/" ? pathname === "/" || pathname.startsWith("/episodes") : pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`pill-btn !py-2 ${active ? "bg-primary" : "bg-panel"}`}
          >
            <span aria-hidden>{icon}</span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function SiteNav() {
  return <NavLinks pathname={usePathname()} />;
}
