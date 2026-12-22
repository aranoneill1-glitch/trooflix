"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Video,
  Users,
  ShoppingBag,
  Flag,
  Mic,
  Banknote,
  PlayCircle,
  Inbox,
  Settings,
  Home,
  LogOut,
  Trash2,
  AlertTriangle,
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

export default function OverviewPage() {
  const [stats, setStats] = useState<{ uniqueVisitors: number; today: number } | null>(null);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [wipeConfirm, setWipeConfirm] = useState("");
  const [wiping, setWiping] = useState(false);
  const [wipeResult, setWipeResult] = useState("");

  useEffect(() => {
    fetch("/api/track-visit").then((r) => r.json()).then(setStats).catch(() => {});
  }, []);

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

  return (
    <div className="min-h-[calc(100vh-56px)] md:min-h-screen px-4 py-8 md:px-8 md:py-10 bg-[radial-gradient(ellipse_at_top,_rgba(255,255,255,0.06),_transparent_55%),linear-gradient(to_bottom,#101014,#09090c)]">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8 md:mb-10 text-center md:text-left">
          <p className="text-[11px] font-bold tracking-[0.3em] text-white/35 uppercase mb-2">Trooflix Admin</p>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white">Home</h1>
          <p className="text-white/45 text-sm mt-2">
            {stats ? `${stats.uniqueVisitors ?? 0} visitors · ${stats.today ?? 0} today` : "Quick access to everything"}
          </p>
        </div>

        <div className="rounded-[32px] border border-white/10 bg-white/[0.04] backdrop-blur-xl p-5 md:p-8 shadow-2xl shadow-black/30">
          <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-6 gap-y-7 gap-x-3 md:gap-x-6">
            {ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.path} href={item.path} className="flex flex-col items-center gap-2 group">
                  <div className={`w-[64px] h-[64px] md:w-[72px] md:h-[72px] rounded-[20px] md:rounded-[22px] bg-gradient-to-br ${item.color} flex items-center justify-center shadow-lg shadow-black/35 transition-transform duration-150 group-hover:scale-[1.05] group-active:scale-95`}>
                    <Icon size={30} className="text-white drop-shadow-sm" strokeWidth={2.1} />
                  </div>
                  <span className="text-[11px] md:text-xs leading-tight text-center font-medium text-white/85 max-w-[76px]">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="mt-8 pt-7 border-t border-white/10">
            <p className="text-[10px] tracking-[0.22em] text-white/30 font-bold mb-5">QUICK ACTIONS</p>
            <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-6 gap-y-7 gap-x-3 md:gap-x-6">
              <button onClick={() => { setWipeOpen(true); setWipeResult(""); setWipeConfirm(""); }} className="flex flex-col items-center gap-2 group">
                <div className="w-[64px] h-[64px] md:w-[72px] md:h-[72px] rounded-[20px] md:rounded-[22px] bg-gradient-to-br from-red-600 to-red-900 flex items-center justify-center shadow-lg shadow-black/35 transition-transform duration-150 group-hover:scale-[1.05] group-active:scale-95">
                  <Trash2 size={30} className="text-white" strokeWidth={2.1} />
                </div>
                <span className="text-[11px] md:text-xs leading-tight text-center font-medium text-red-300/90 max-w-[76px]">Wipe Feed</span>
              </button>

              <Link href="/" className="flex flex-col items-center gap-2 group">
                <div className="w-[64px] h-[64px] md:w-[72px] md:h-[72px] rounded-[20px] md:rounded-[22px] bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center shadow-lg shadow-black/35 transition-transform duration-150 group-hover:scale-[1.05] group-active:scale-95">
                  <Home size={30} className="text-white" strokeWidth={2.1} />
                </div>
                <span className="text-[11px] md:text-xs leading-tight text-center font-medium text-white/85 max-w-[76px]">View Site</span>
              </Link>

              <button onClick={logout} className="flex flex-col items-center gap-2 group">
                <div className="w-[64px] h-[64px] md:w-[72px] md:h-[72px] rounded-[20px] md:rounded-[22px] bg-gradient-to-br from-zinc-600 to-zinc-800 flex items-center justify-center shadow-lg shadow-black/35 transition-transform duration-150 group-hover:scale-[1.05] group-active:scale-95">
                  <LogOut size={30} className="text-white" strokeWidth={2.1} />
                </div>
                <span className="text-[11px] md:text-xs leading-tight text-center font-medium text-white/85 max-w-[76px]">Log Out</span>
              </button>
            </div>
          </div>
        </div>
      </div>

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
                onClick={() => { setWipeOpen(false); setWipeConfirm(""); setWipeResult(""); }}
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
    </div>
  );
}
