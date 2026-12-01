"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell, Heart, MessageCircle, UserPlus, Repeat2, Coins, Crown,
  ShoppingBag, Package, Truck, CheckCircle2, Trash2, ArrowLeft,
  BadgeDollarSign, Sparkles
} from "lucide-react";
import TopBar from "@/components/TopBar";
import MobileBottomNav from "@/components/MobileBottomNav";
import { getCachedUser } from "@/lib/cache";
import { createClient } from "@/utils/supabase/client";

type TabKey = "activity" | "money" | "market";

type Notification = {
  id: string | number;
  type: string;
  title?: string;
  message?: string;
  is_read?: boolean;
  created_at: string;
  sender_avatar?: string | null;
  actor_id?: string | null;
  actor_name?: string | null;
  post_id?: number | null;
};

const TABS: { key: TabKey; label: string; icon: any; desc: string; accent: string }[] = [
  { key: "activity", label: "Activity", icon: Heart, desc: "Likes, comments, reposts & followers", accent: "#E53945" },
  { key: "money", label: "Tips & Subs", icon: Coins, desc: "Tips and subscriptions", accent: "#F5C451" },
  { key: "market", label: "Marketplace", icon: ShoppingBag, desc: "Orders and marketplace updates", accent: "#22c55e" },
];

function getTabForNotification(n: Notification): TabKey {
  const t = (n.type || "").toLowerCase();
  const title = (n.title || "").toLowerCase();
  const msg = (n.message || "").toLowerCase();
  if (["like", "comment", "repost", "follow"].includes(t)) return "activity";
  if (["tip", "tip_received", "tip_sent", "subscription", "subscription_received", "subscription_started"].includes(t)) return "money";
  if (["order_placed", "order_received", "order_shipped"].includes(t)) return "market";
  // Legacy/fallbacks
  if (t === "purchase") {
    if (title.includes("subscriber") || msg.includes("subscribed")) return "money";
    if (title.includes("order") || msg.includes("bought") || msg.includes("order")) return "market";
    return "market";
  }
  if (t === "report_update" || t === "system") {
    if (msg.includes("order") || msg.includes("shipped") || msg.includes("tracking")) return "market";
    return "activity";
  }
  return "activity";
}

function getIcon(n: Notification) {
  const t = (n.type || "").toLowerCase();
  const tab = getTabForNotification(n);
  if (t === "like") return <Heart size={18} className="text-[#E53945]" fill="currentColor" />;
  if (t === "comment") return <MessageCircle size={18} className="text-sky-400" />;
  if (t === "repost") return <Repeat2 size={18} className="text-emerald-400" />;
  if (t === "follow") return <UserPlus size={18} className="text-violet-400" />;
  if (t === "tip_received" || t === "tip") return <Coins size={18} className="text-yellow-400" />;
  if (t === "tip_sent") return <BadgeDollarSign size={18} className="text-amber-300" />;
  if (t === "subscription_received" || t === "subscription") return <Crown size={18} className="text-fuchsia-400" />;
  if (t === "subscription_started") return <Sparkles size={18} className="text-fuchsia-300" />;
  if (t === "order_placed") return <ShoppingBag size={18} className="text-cyan-400" />;
  if (t === "order_received") return <Package size={18} className="text-orange-400" />;
  if (t === "order_shipped") return <Truck size={18} className="text-green-400" />;
  if (tab === "money") return <Coins size={18} className="text-yellow-400" />;
  if (tab === "market") return <ShoppingBag size={18} className="text-cyan-400" />;
  return <Bell size={18} className="text-white/60" />;
}

function getHref(n: Notification) {
  const t = (n.type || "").toLowerCase();
  if (t === "order_placed") return "/orders";
  if (t === "order_received" || t === "purchase" && (n.title || "").toLowerCase().includes("order received")) return "/orders?tab=sold";
  if (t === "order_shipped") return "/orders";
  if (t === "subscription_received" || t === "subscription") return "/creator-dashboard/subscriptions";
  if (t === "subscription_started") return "/subscriptions";
  if ((t === "like" || t === "comment" || t === "repost") && n.post_id) return `/feed?reel=${n.post_id}`;
  if (t === "follow" && n.actor_id) return `/profile/${n.actor_id}`;
  if (t === "tip_received" || t === "tip_sent" || t === "tip") return "/wallet";
  return "/notifications";
}

async function resolveProfileUsername(actorId: string): Promise<string | null> {
  try {
    const supabase = createClient();
    const { data } = await supabase.from("profiles").select("username").eq("user_id", actorId).maybeSingle();
    return (data as any)?.username || null;
  } catch {
    return null;
  }
}

function timeAgo(dateString: string) {
  const d = new Date(dateString);
  const now = Date.now();
  const diff = Math.max(0, Math.floor((now - d.getTime()) / 1000));
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return d.toLocaleDateString();
}

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>("activity");
  const [userId, setUserId] = useState<string | null>(null);
  const [pushStatus, setPushStatus] = useState<"checking"|"unsupported"|"default"|"granted"|"denied"|"subscribed">("checking");
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    (async () => {
      if (typeof window === "undefined") return;
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) { setPushStatus("unsupported"); return; }
      const perm = Notification.permission;
      if (perm === "denied") { setPushStatus("denied"); return; }
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub && perm === "granted") setPushStatus("subscribed");
        else if (perm === "granted") setPushStatus("granted");
        else setPushStatus("default");
      } catch { setPushStatus("default"); }
    })();
  }, []);

  const urlBase64ToUint8Array = (base64String: string) => {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
    return outputArray;
  };

  const enablePush = async () => {
    if (pushBusy) return;
    setPushBusy(true);
    try {
      const user = await getCachedUser();
      if (!user) { setPushBusy(false); return; }
      const registration = await navigator.serviceWorker.register("/sw.js");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { setPushStatus(permission === "denied" ? "denied" : "default"); setPushBusy(false); return; }
      const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapid) { setPushStatus("granted"); setPushBusy(false); return; }
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapid) });
      await fetch("/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription, userId: user.id }) });
      setPushStatus("subscribed");
    } catch (e) {
      console.error("Push enable failed", e);
    } finally {
      setPushBusy(false);
    }
  };

  const pushOn = pushStatus === "subscribed" || pushStatus === "granted";

  const disablePush = async () => {
    if (pushBusy) return;
    setPushBusy(true);
    try {
      const user = await getCachedUser();
      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) await sub.unsubscribe().catch(() => {});
      }
      if (user) {
        await fetch("/api/push/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: user.id }),
        }).catch(() => {});
      }
    } finally {
      setPushStatus("default");
      setPushBusy(false);
    }
  };

  const togglePush = () => { if (pushOn) disablePush(); else enablePush(); };

  const load = async () => {
    const user = await getCachedUser();
    if (!user) { setLoading(false); return; }
    setUserId(user.id);
    try {
      const res = await fetch(`/api/notifications?userId=${encodeURIComponent(user.id)}`, { cache: "no-store" });
      const data = await res.json();
      setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const counts = useMemo(() => {
    const c: Record<TabKey, { total: number; unread: number }> = {
      activity: { total: 0, unread: 0 },
      money: { total: 0, unread: 0 },
      market: { total: 0, unread: 0 },
    };
    for (const n of notifications) {
      const tab = getTabForNotification(n);
      c[tab].total += 1;
      if (!n.is_read) c[tab].unread += 1;
    }
    return c;
  }, [notifications]);

  const filtered = useMemo(() => notifications.filter((n) => getTabForNotification(n) === activeTab), [notifications, activeTab]);

  const markAllRead = async () => {
    if (!userId) return;
    setNotifications((prev) => prev.map((n) => getTabForNotification(n) === activeTab ? { ...n, is_read: true } : n));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    }).catch(() => {});
  };

  const markOneRead = async (id: string | number) => {
    if (!userId) return;
    setNotifications((prev) => prev.map((n) => String(n.id) === String(id) ? { ...n, is_read: true } : n));
    fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, id }),
    }).catch(() => {});
  };

  const deleteOne = async (id: string | number) => {
    if (!userId) return;
    const prev = notifications;
    setNotifications((p) => p.filter((n) => String(n.id) !== String(id)));
    const res = await fetch(`/api/notifications?id=${encodeURIComponent(String(id))}&userId=${encodeURIComponent(userId)}`, { method: "DELETE" }).catch(() => null);
    if (!res || !res.ok) setNotifications(prev);
  };

  const openNotification = async (n: Notification) => {
    if (!n.is_read) markOneRead(n.id);
    const t = (n.type || "").toLowerCase();
    if (t === "follow" && n.actor_id) {
      const username = await resolveProfileUsername(n.actor_id);
      router.push((username ? `/profile/${encodeURIComponent(username)}` : "/notifications") as any);
      return;
    }
    router.push(getHref(n) as any);
  };

  return (
    <main className="min-h-screen bg-[#09090B] text-white pb-24">
      <TopBar />

      <div className="max-w-3xl mx-auto px-4 pt-[calc(env(safe-area-inset-top)+5.5rem)]">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex-1">
            <h1 className="text-2xl font-black tracking-tight">Notifications</h1>
            <p className="text-xs text-white/45">Everything important, in one place</p>
          </div>
          {pushStatus !== "checking" && pushStatus !== "unsupported" && (
            <label className="flex items-center gap-2 shrink-0 cursor-pointer select-none">
              <button
                type="button"
                role="switch"
                aria-checked={pushOn}
                aria-label="Notifications"
                onClick={togglePush}
                disabled={pushBusy}
                className={`relative w-11 h-6 rounded-full transition-colors duration-200 disabled:opacity-60 shrink-0 ${pushOn ? "bg-emerald-500" : "bg-white/15"}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.4)] transition-transform duration-200 ${pushOn ? "translate-x-5" : "translate-x-0"}`} />
              </button>
            </label>
          )}
          {counts[activeTab].unread > 0 && (
            <button onClick={markAllRead} className="text-xs font-bold text-[#E53945] hover:text-[#ff5a64] transition px-3 py-2 rounded-full bg-[#E53945]/10 border border-[#E53945]/20">
              Mark all read
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 mb-5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            const unread = counts[tab.key].unread;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                style={active ? { borderColor: `${tab.accent}66`, background: `${tab.accent}14`, boxShadow: `inset 0 1px 0 rgba(255,255,255,0.06), 0 8px 24px ${tab.accent}1f` } : undefined}
                className={`group relative overflow-hidden rounded-2xl px-3 py-3 border text-left transition-all duration-200 backdrop-blur-xl ${active ? "text-white" : "bg-white/[0.03] border-white/10 text-white hover:bg-white/[0.06] hover:border-white/20"}`}
              >
                {/* accent top strip */}
                <span className="absolute inset-x-0 top-0 h-0.5 transition-opacity duration-200" style={{ background: tab.accent, opacity: active ? 1 : 0 }} />
                <div className="flex items-center gap-2 mb-1">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg transition-colors duration-200" style={{ background: active ? `${tab.accent}24` : "transparent", color: active ? tab.accent : "rgba(255,255,255,0.6)" }}>
                    <Icon size={15} />
                  </span>
                  <span className="text-sm font-bold leading-none">{tab.label}</span>
                </div>
                <p className={`text-[11px] leading-tight ${active ? "text-white/60" : "text-white/40"}`}>{tab.desc}</p>
                {unread > 0 && (
                  <span className="absolute top-2 right-2 min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-black flex items-center justify-center text-white shadow-[0_2px_6px_rgba(0,0,0,0.4)]" style={{ background: tab.accent }}>
                    {unread > 99 ? "99+" : unread}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="-mx-4 border-t border-white/10">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-4 border-b border-white/10 animate-pulse">
                <div className="w-11 h-11 rounded-full bg-white/[0.06]" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-40 rounded bg-white/[0.06]" />
                  <div className="h-3 w-56 max-w-full rounded bg-white/[0.04]" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 -mx-4 border-y border-white/10 bg-white/[0.02]">
            <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4">
              {activeTab === "activity" ? <Heart size={28} className="text-white/25" /> : activeTab === "money" ? <Coins size={28} className="text-white/25" /> : <ShoppingBag size={28} className="text-white/25" />}
            </div>
            <h2 className="text-lg font-bold mb-1">No {TABS.find(t => t.key === activeTab)?.label.toLowerCase()} yet</h2>
            <p className="text-sm text-white/45 max-w-sm mx-auto px-4">
              {activeTab === "activity" && "Likes, comments, reposts and new followers will show up here."}
              {activeTab === "money" && "Tips you send/receive and subscription activity will show up here."}
              {activeTab === "market" && "Order confirmations, sales, shipping updates and marketplace activity will show up here."}
            </p>
          </div>
        ) : (
          <div className="-mx-4 border-t border-white/10">
            {filtered.map((n) => {
              const unread = !n.is_read;
              return (
                <div key={String(n.id)} className={`group flex items-start gap-3 px-4 py-3.5 border-b border-white/10 transition ${unread ? "bg-white/[0.03]" : "bg-transparent hover:bg-white/[0.02]"}`}>
                  <button onClick={() => openNotification(n)} className="flex items-start gap-3 flex-1 min-w-0 text-left">
                    <div className="relative w-11 h-11 shrink-0 mt-0.5">
                      <div className="w-full h-full rounded-full bg-white/[0.06] overflow-hidden flex items-center justify-center">
                        {n.sender_avatar ? <img src={n.sender_avatar} alt="" className="w-full h-full object-cover" /> : getIcon(n)}
                      </div>
                      {n.sender_avatar && (
                        <span className="absolute -bottom-0.5 -right-0.5 z-10 flex items-center justify-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] [&_svg]:w-[15px] [&_svg]:h-[15px]">
                          {getIcon(n)}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-[15px] leading-snug ${unread ? "text-white" : "text-white/75"}`}>
                        <span className="font-semibold">{n.title || "Notification"}</span>
                        {n.message ? <span className={`${unread ? "text-white/75" : "text-white/55"}`}> — {n.message}</span> : null}
                      </p>
                      <p className="text-xs text-white/40 mt-1">{timeAgo(n.created_at)}</p>
                    </div>
                    {unread && <span className="w-2 h-2 rounded-full bg-[#E53945] mt-2.5 shrink-0" />}
                  </button>
                  <button
                    onClick={() => deleteOne(n.id)}
                    className="p-2 -mr-1 rounded-full text-white/20 hover:text-red-400 hover:bg-red-500/10 transition shrink-0"
                    aria-label="Delete notification"
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <MobileBottomNav />
    </main>
  );
}
