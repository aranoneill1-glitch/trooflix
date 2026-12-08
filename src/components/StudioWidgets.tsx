"use client";

import Link from "next/link";
import { Plus, ShoppingBag } from "lucide-react";

export function CollaborateIcon({ size = 24, className, style }: { size?: number; strokeWidth?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style}>
      {/* left avatar */}
      <circle cx="4.6" cy="9.9" r="1.9" fill="currentColor" />
      <path d="M1.3 16.9c0-2.05 1.45-3.5 3.3-3.5s3.3 1.45 3.3 3.5" fill="currentColor" />
      {/* right avatar */}
      <circle cx="19.4" cy="9.9" r="1.9" fill="currentColor" />
      <path d="M16.1 16.9c0-2.05 1.45-3.5 3.3-3.5s3.3 1.45 3.3 3.5" fill="currentColor" />
      {/* divider line */}
      <path d="M12 3.1v5.2M12 15.7v5.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      {/* video camera */}
      <rect x="8.3" y="9.6" width="4.9" height="4.8" rx="1.3" fill="currentColor" />
      <path d="M13.2 11.2l2.1-1.25v5.1l-2.1-1.25z" fill="currentColor" />
    </svg>
  );
}

export function DashboardHeartIcon({ size = 24, className, style }: { size?: number; strokeWidth?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style}>
      <rect width="7" height="9" x="3" y="3" rx="1.5" fill="currentColor" />
      <rect width="7" height="5" x="14" y="3" rx="1.5" fill="currentColor" />
      <rect width="7" height="5" x="3" y="16" rx="1.5" fill="currentColor" />
      <path d="M20.8 14.6c-.8-.8-2.1-.8-2.9 0l-.4.4-.4-.4c-.8-.8-2.1-.8-2.9 0-.8.8-.8 2.1 0 2.9l3.3 3.3 3.3-3.3c.8-.8.8-2.1 0-2.9Z" fill="#E53945" />
    </svg>
  );
}

function TrooBankIcon({ size = 24, className, style }: { size?: number; strokeWidth?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style}>
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-9Z" fill="currentColor" />
      <path d="M14 10h6v4h-6a2 2 0 1 1 0-4Z" fill="#111111" />
      <circle cx="15.5" cy="12" r="1.1" fill="#E53945" />
    </svg>
  );
}

function ProfileIcon({ size = 24, className, style }: { size?: number; strokeWidth?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style}>
      <circle cx="12" cy="8" r="4" fill="currentColor" />
      <path d="M4 20c0-4.418 3.582-7 8-7s8 2.582 8 7" fill="currentColor" />
      <circle cx="18" cy="18" r="3.2" fill="#E53945" />
      <path d="M18 16.5v3M16.5 18h3" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function TrooChatIcon({ size = 24, className, style }: { size?: number; strokeWidth?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style}>
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H9l-4.2 3.1c-.5.4-1.3 0-1.3-.6V17A2.5 2.5 0 0 1 4 14.5v-8Z" fill="currentColor" />
      <circle cx="17.5" cy="6.5" r="2.5" fill="#E53945" />
    </svg>
  );
}

export default function StudioWidgets({
  active,
  onViewChange,
  dashboardLocked = false,
  className = "mb-6",
  compact = false,
  replaceChatWithLogout = false,
  onLogout,
}: {
  active: "profile" | "dashboard" | "mytrooflix" | "bank";
  onViewChange?: (section: "profile" | "dashboard") => void;
  dashboardLocked?: boolean;
  className?: string;
  compact?: boolean;
  /** Only for callers like the top-bar arrow dropdown; does not change the real dashboard. */
  replaceChatWithLogout?: boolean;
  onLogout?: () => void;
}) {
  const allItems = [
    { id: "add" as const, label: "Add content", icon: Plus, href: "/creator-dashboard/upload", accent: "#34D399" },
    { id: "collaborate" as const, label: "Collaborate", icon: CollaborateIcon, href: "/collaborate", accent: "#E53945" },
    { id: "market" as const, label: "Marketplace", icon: ShoppingBag, href: "/merchandise", accent: "#FBBF24" },
    { id: "bank" as const, label: "TrooBank", icon: TrooBankIcon, href: "/wallet", accent: "#F5C518" },
  ];

  // Creator profile page: a compact two-up row. Everywhere else: all four.
  const items = active === "profile"
    ? allItems.filter((item) => item.id === "collaborate" || item.id === "bank")
    : allItems;

  const cols = items.length === 2 ? "grid-cols-2" : items.length === 3 ? "grid-cols-3" : "grid-cols-4";

  return (
    <div className={className}>
      <div className={`grid ${cols} ${compact ? "gap-3 max-w-[240px]" : "gap-4 sm:gap-5 max-w-lg"} mx-auto`}>
        {items.map((item) => {
          const Icon = item.icon;
          const selected = active === item.id;
          const inner = (
            <>
              <div className="group relative mx-auto transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0">
                {/* coloured ambient glow */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute -inset-2 rounded-[28px] opacity-80"
                  style={{ background: `radial-gradient(circle at 50% 32%, ${(item as any).accent}55, transparent 68%)` }}
                />
                {/* 3D tile */}
                <div
                  className={[
                    "relative flex items-center justify-center overflow-hidden",
                    compact ? "h-[58px] w-[58px] rounded-[18px]" : "h-[68px] w-[68px] rounded-[22px]",
                    "bg-gradient-to-b from-[#2c2c34] via-[#17171c] to-[#0a0a0d]",
                    "shadow-[0_16px_28px_-14px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-10px_18px_rgba(0,0,0,0.6)]",
                    "transition-all duration-200 active:scale-[0.95]",
                    selected ? "ring-2 ring-[#E53945]/50" : "ring-1 ring-white/[0.07]",
                  ].join(" ")}
                >
                  {/* glossy top highlight */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-x-1 top-1 h-1/2 rounded-[18px] bg-gradient-to-b from-white/[0.16] to-transparent"
                  />
                  <span
                    className="relative z-10 flex items-center justify-center"
                    style={{ color: (item as any).accent, filter: `drop-shadow(0 3px 7px ${(item as any).accent}66)` }}
                  >
                    <Icon size={compact ? 26 : 31} strokeWidth={1.9} />
                  </span>
                </div>
                {selected && <div className="pointer-events-none absolute -bottom-1.5 left-1/2 h-[3px] w-5 -translate-x-1/2 rounded-full bg-[#E53945]" />}
              </div>
              <span className={`mt-2.5 block text-center text-[11px] sm:text-[12px] font-medium tracking-tight ${selected ? "text-white" : "text-white/70"}`}>
                {item.label}
              </span>
              {(item as any).tagline && !compact && (
                <span className="mt-1 block max-w-[88px] text-center text-[8.5px] font-medium leading-[1.3] text-white/40">
                  {(item as any).tagline}
                </span>
              )}
            </>
          );

          return (
            <Link key={item.id} href={item.href || "/creator-dashboard"} className="group flex flex-col items-center">
              {inner}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
