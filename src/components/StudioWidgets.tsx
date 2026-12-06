"use client";

import Link from "next/link";
import { Lock, LogOut } from "lucide-react";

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
    { id: "collaborate" as const, label: "Collaborate", icon: CollaborateIcon, href: "/collaborate", tagline: "Meet creators. Share ideas. Make something great together." },
    { id: "dashboard" as const, label: "Dashboard", icon: DashboardHeartIcon, href: "/creator-dashboard?studioTab=dashboard" },
    { id: "bank" as const, label: "TrooBank", icon: TrooBankIcon, href: "/wallet" },
    replaceChatWithLogout
      ? { id: "logout" as const, label: "Sign out", icon: LogOut, href: null }
      : { id: "chat" as const, label: "TrooChat", icon: TrooChatIcon, href: "/messages" },
  ];

  // Creator profile page: only Dashboard + TrooBank. Dashboard page: keep all four widgets.
  const items = active === "profile"
    ? allItems.filter((item) => item.id === "dashboard" || item.id === "bank")
    : allItems;

  const cols = items.length === 2 ? "grid-cols-2" : items.length === 3 ? "grid-cols-3" : "grid-cols-4";

  return (
    <div className={className}>
      <div className={`grid ${cols} ${compact ? "gap-3 max-w-[240px]" : "gap-4 sm:gap-5 max-w-lg"} mx-auto`}>
        {items.map((item) => {
          const Icon = item.icon;
          const selected = active === item.id;
          const locked = item.id === "dashboard" && dashboardLocked;
          const inner = (
            <>
              <div
                className={[
                  "relative mx-auto flex items-center justify-center transition-all duration-200",
                  compact ? "h-[58px] w-[58px] rounded-[18px]" : "h-[66px] w-[66px] sm:h-[72px] sm:w-[72px] rounded-[20px]",
                  selected
                    ? "bg-white/[0.12] border border-white/25 shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
                    : item.id === "collaborate"
                      ? "border border-[#E53945]/40 bg-[#E53945]/15 shadow-[0_10px_30px_-14px_rgba(229,57,69,0.85)] hover:bg-[#E53945]/25 hover:border-[#E53945]/60"
                      : "bg-white/[0.06] border border-white/10 hover:bg-white/[0.1] hover:border-white/20",
                  "active:scale-[0.97]",
                ].join(" ")}
              >
                <div className={`relative z-10 ${selected ? "text-white" : item.id === "collaborate" ? "text-[#ff6b74]" : "text-white/85"}`}>
                  <Icon size={compact ? 26 : 30} strokeWidth={1.9} />
                </div>
                {selected && <div className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-[3px] rounded-full bg-[#E53945]" />}
                {locked && (
                  <span className="absolute -right-1 -top-1 z-20 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-black/55 border border-white/20 backdrop-blur-sm">
                    <Lock size={9} className="text-white/85" />
                  </span>
                )}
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

          if (item.id === "logout") {
            return (
              <button key={item.id} type="button" onClick={() => onLogout?.()} className="group flex flex-col items-center text-red-400 hover:text-red-300 transition">
                {inner}
              </button>
            );
          }

          if (item.id === "dashboard" && onViewChange) {
            return (
              <button key={item.id} type="button" onClick={() => onViewChange("dashboard")} className="group flex flex-col items-center">
                {inner}
              </button>
            );
          }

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
