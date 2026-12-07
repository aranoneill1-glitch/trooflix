"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { label: "Explore", href: "/collaborate" },
  { label: "Discover", href: "/collaborate/discover" },
  { label: "Connections", href: "/collaborate/connections" },
];

export default function CollabHubNav({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  return (
    <div className={`grid grid-cols-3 gap-1 rounded-full border border-white/[0.07] bg-white/[0.03] p-1 ${className}`}>
      {TABS.map((t) => {
        const active = t.href === "/collaborate" ? pathname === "/collaborate" : pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`rounded-full py-2 text-center text-[12px] font-bold transition ${
              active ? "bg-white text-black shadow-md" : "text-white/45 hover:text-white"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
