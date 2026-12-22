"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Video,
  Mic,
  Inbox,
  Settings,
  LogOut,
  Home,
  Menu,
  X,
  Users,
  Flag,
  Banknote,
  PlayCircle,
  AlertTriangle,
  Trash2,
  ShoppingBag,
} from "lucide-react";

const ITEMS = [
  { label: "Overview", path: "/admin", icon: LayoutDashboard, exact: true, color: "from-zinc-500 to-zinc-700" },
  { label: "Videos", path: "/admin/videos", icon: Video, color: "from-red-500 to-rose-700" },
  { label: "Users", path: "/admin/users", icon: Users, color: "from-blue-500 to-indigo-700" },
  { label: "Sales", path: "/admin/sales", icon: ShoppingBag, color: "from-emerald-500 to-green-700" },
  { label: "Reports", path: "/admin/reports", icon: Flag, color: "from-orange-500 to-amber-700" },
  { label: "Podcasters", path: "/admin/podcasters", icon: Mic, color: "from-purple-500 to-fuchsia-700" },
  { label: "Coin Payouts", path: "/admin/coin-payouts", icon: Banknote, color: "from-yellow-500 to-yellow-700" },
  { label: "WT Payouts", path: "/admin/payouts", icon: Banknote, color: "from-lime-500 to-green-700" },
  { label: "Watch Time", path: "/admin/watch-time", icon: PlayCircle, color: "from-cyan-500 to-sky-700" },
  { label: "Applications", path: "/admin/applications", icon: Inbox, color: "from-pink-500 to-rose-700" },
  { label: "Settings", path: "/admin/settings", icon: Settings, color: "from-slate-500 to-slate-700" },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const [wipeOpen, setWipeOpen] = useState(false);
  const [wipeConfirm, setWipeConfirm] = useState("");
  const [wiping, setWiping] = useState(false);
  const [wipeResult, setWipeResult] = useState<string>("");

  const isActive = (item: { path: string; exact?: boolean }) => {
    if (item.exact) return pathname === item.path;
    return pathname === item.path || pathname.startsWith(item.path + "/");
  };

  const logout = async () => {
    await fetch("/api/admin-logout", { method: "POST" });
    window.location.href = "/admin/login";
  };

  const handleWipe = async () => {
    if (wipeConfirm !== "DELETE") {
      setWipeResult('You must type "DELETE" exactly to confirm.');
      return;
    }
    setWiping(true);
    setWipeResult("");
    try {
      const res = await fetch("/api/admin/wipe-feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: "DELETE" }),
      });
      const text = await res.text();
      let d: any = {};
      try {
        d = text ? JSON.parse(text) : {};
      } catch {
        d = { error: text.slice(0, 300) };
      }
      if (!res.ok || !d.ok) {
        setWipeResult(`❌ ${d.error || `Wipe failed (HTTP ${res.status})`}`);
      } else {
        setWipeResult(`✅ Wiped ${d.deleted ?? 0} posts. Kept ${d.kept ?? 0} (Loose Change).`);
        setWipeConfirm("");
        setTimeout(() => {
          setWipeOpen(false);
          window.location.reload();
        }, 2000);
      }
    } catch (err: any) {
      setWipeResult(`Network error: ${err?.message || "request failed"}`);
    } finally {
      setWiping(false);
    }
  };

  const sidebarContent = (
    <>
      <div className="px-5 py-5 border-b border-white/5 flex items-center justify-between">
        <Link href="/admin" className="block" onClick={() => setMobileOpen(false)}>
          <div className="text-2xl font-black tracking-tight leading-none">
            <span className="text-white">TROO</span>
            <span className="text-red-600">FLIX</span>
          </div>
          <p className="text-[10px] tracking-[0.28em] text-white/35 font-semibold mt-1">ADMIN HOME</p>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="md:hidden text-white/60 hover:text-white"
          aria-label="Close menu"
        >
          <X size={22} />
        </button>
      </div>

      <nav className="flex-1 px-4 py-5 overflow-y-auto">
        <div className="grid grid-cols-3 gap-x-3 gap-y-5">
          {ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.path}
                href={item.path}
                onClick={() => setMobileOpen(false)}
                className="flex flex-col items-center gap-1.5 group"
              >
                <div
                  className={`relative w-[62px] h-[62px] rounded-[18px] bg-gradient-to-br ${item.color} flex items-center justify-center shadow-lg shadow-black/30 transition-transform duration-150 group-hover:scale-[1.04] group-active:scale-95 ${
                    active ? "ring-2 ring-white/80 ring-offset-2 ring-offset-[#0a0a0c]" : ""
                  }`}
                >
                  <Icon size={28} className="text-white drop-shadow-sm" strokeWidth={2.1} />
                  {active && <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-white rounded-full border-2 border-[#0a0a0c]" />}
                </div>
                <span className={`text-[11px] leading-tight text-center font-medium max-w-[72px] ${active ? "text-white" : "text-white/75"}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>

        <div className="mt-8 pt-5 border-t border-white/10">
          <p className="text-[10px] tracking-[0.22em] text-white/30 font-bold mb-4 px-1">QUICK ACTIONS</p>
          <div className="grid grid-cols-3 gap-x-3 gap-y-5">
            <button
              onClick={() => {
                setWipeOpen(true);
                setWipeResult("");
                setWipeConfirm("");
                setMobileOpen(false);
              }}
              className="flex flex-col items-center gap-1.5 group"
            >
              <div className="w-[62px] h-[62px] rounded-[18px] bg-gradient-to-br from-red-600 to-red-900 flex items-center justify-center shadow-lg shadow-black/30 transition-transform duration-150 group-hover:scale-[1.04] group-active:scale-95">
                <Trash2 size={28} className="text-white" strokeWidth={2.1} />
              </div>
              <span className="text-[11px] leading-tight text-center font-medium text-red-300/90">Wipe Feed</span>
            </button>

            <Link href="/" onClick={() => setMobileOpen(false)} className="flex flex-col items-center gap-1.5 group">
              <div className="w-[62px] h-[62px] rounded-[18px] bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center shadow-lg shadow-black/30 transition-transform duration-150 group-hover:scale-[1.04] group-active:scale-95">
                <Home size={28} className="text-white" strokeWidth={2.1} />
              </div>
              <span className="text-[11px] leading-tight text-center font-medium text-white/75">View Site</span>
            </Link>

            <button onClick={logout} className="flex flex-col items-center gap-1.5 group">
              <div className="w-[62px] h-[62px] rounded-[18px] bg-gradient-to-br from-zinc-600 to-zinc-800 flex items-center justify-center shadow-lg shadow-black/30 transition-transform duration-150 group-hover:scale-[1.04] group-active:scale-95">
                <LogOut size={28} className="text-white" strokeWidth={2.1} />
              </div>
              <span className="text-[11px] leading-tight text-center font-medium text-white/75">Log Out</span>
            </button>
          </div>
        </div>
      </nav>
    </>
  );

  return (
    <>
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 bg-[#0a0a0c]/95 border-b border-white/5 flex items-center justify-between px-4 py-3">
        <Link href="/admin" className="text-xl font-black tracking-tight">
          <span className="text-white">TROO</span>
          <span className="text-red-600">FLIX</span>
        </Link>
        <button
          onClick={() => setMobileOpen(true)}
          className="text-white/80 hover:text-white"
          aria-label="Open menu"
        >
          <Menu size={22} />
        </button>
      </div>

      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/70"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="absolute top-0 left-0 h-full w-[320px] max-w-[88vw] bg-[#0a0a0c] border-r border-white/5 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      <aside className="hidden md:flex flex-col w-[300px] shrink-0 h-screen sticky top-0 bg-[#0a0a0c] border-r border-white/5 relative">
        {sidebarContent}
      </aside>

      {wipeOpen && (
        <div className="fixed inset-0 z-[500] bg-black/85 flex items-center justify-center px-4">
          <div className="bg-[#0f0f12] border border-red-600/40 rounded-2xl p-6 max-w-md w-full">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={22} className="text-red-500" />
              <h3 className="text-lg font-bold text-red-400">Wipe Feed?</h3>
            </div>
            <p className="text-sm text-white/70 mb-4">
              This will delete <strong className="text-white">every video</strong>, comment, like, view, repost, and notification. Only <strong className="text-white">Loose Change</strong> will remain.
            </p>
            <p className="text-sm text-white/70 mb-2">
              Type <strong className="text-red-400">DELETE</strong> to confirm:
            </p>
            <input
              type="text"
              value={wipeConfirm}
              onChange={(e) => setWipeConfirm(e.target.value)}
              placeholder="Type DELETE"
              autoFocus
              className="w-full bg-black/60 border border-white/10 rounded px-3 py-2 mb-4 outline-none focus:border-red-600 text-sm"
            />
            {wipeResult && (
              <p className={`text-xs mb-3 ${wipeResult.startsWith("✅") ? "text-emerald-400" : "text-red-300"}`}>{wipeResult}</p>
            )}
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setWipeOpen(false);
                  setWipeConfirm("");
                  setWipeResult("");
                }}
                disabled={wiping}
                className="flex-1 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 font-semibold transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleWipe}
                disabled={wiping || wipeConfirm !== "DELETE"}
                className="flex-1 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-40 font-semibold transition"
              >
                {wiping ? "Wiping…" : "Wipe Feed"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
