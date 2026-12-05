"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import {
  Bell, BellOff, Heart, MessageCircle, UserPlus, Repeat2, Coins, Crown,
  ShoppingBag, Package, Truck, CheckCircle2, Trash2,
  BadgeDollarSign, Sparkles, type LucideIcon,
} from "lucide-react";
import TopBar from "@/components/TopBar";
import MobileBottomNav from "@/components/MobileBottomNav";
import { getCachedUser } from "@/lib/cache";
import { createClient } from "@/utils/supabase/client";

type TabKey = "activity" | "money" | "market";

// Renamed from `Notification` so it no longer shares a name with the browser's global Notification API.
type AppNotification = {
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

const TABS: {
  key: TabKey; label: string; icon: LucideIcon; desc: string; accent: string;
  emptyTitle: string; emptyText: string; cta: string; ctaHref: string;
}[] = [
  {
    key: "activity", label: "Activity", icon: Heart, accent: "#FF3B5C",
    desc: "Likes, comments, reposts & followers",
    emptyTitle: "No activity yet",
    emptyText: "Likes, comments, reposts and new followers will show up here.",
    cta: "Explore the feed", ctaHref: "/feed",
  },
  {
    key: "money", label: "Tips & Subs", icon: Coins, accent: "#FFC933",
    desc: "Tips and subscriptions",
    emptyTitle: "No tips or subs yet",
    emptyText: "Tips you send or receive and subscription activity will show up here.",
    cta: "Open your wallet", ctaHref: "/wallet",
  },
  {
    key: "market", label: "Marketplace", icon: ShoppingBag, accent: "#22D3A6",
    desc: "Orders and marketplace updates",
    emptyTitle: "No marketplace updates yet",
    emptyText: "Order confirmations, sales and shipping updates will show up here.",
    cta: "Browse the Market", ctaHref: "/merchandise",
  },
];

function haptic() {
  try { (navigator as any).vibrate?.(10); } catch {}
}

function getTabForNotification(n: AppNotification): TabKey {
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

type Meta = { Icon: LucideIcon; color: string; fill?: boolean; label?: string };

function getMeta(n: AppNotification): Meta {
  const t = (n.type || "").toLowerCase();
  const tab = getTabForNotification(n);
  if (t === "like") return { Icon: Heart, color: "#FF3B5C", fill: true };
  if (t === "comment") return { Icon: MessageCircle, color: "#38BDF8" };
  if (t === "repost") return { Icon: Repeat2, color: "#34D399" };
  if (t === "follow") return { Icon: UserPlus, color: "#A78BFA" };
  if (t === "tip_received" || t === "tip") return { Icon: Coins, color: "#FFC933", label: "Tip received" };
  if (t === "tip_sent") return { Icon: BadgeDollarSign, color: "#FCD34D", label: "Tip sent" };
  if (t === "subscription_received" || t === "subscription") return { Icon: Crown, color: "#E879F9", label: "New subscriber" };
  if (t === "subscription_started") return { Icon: Sparkles, color: "#F0ABFC", label: "Subscribed" };
  if (t === "order_placed") return { Icon: ShoppingBag, color: "#22D3EE", label: "Order placed" };
  if (t === "order_received") return { Icon: Package, color: "#FB923C", label: "New sale" };
  if (t === "order_shipped") return { Icon: Truck, color: "#4ADE80", label: "Shipped" };
  if (tab === "money") return { Icon: Coins, color: "#FFC933" };
  if (tab === "market") return { Icon: ShoppingBag, color: "#22D3EE" };
  return { Icon: Bell, color: "#94A3B8" };
}

function getHref(n: AppNotification) {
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
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
  return d.toLocaleDateString();
}

function bucketLabel(dateString: string) {
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const t = new Date(dateString).getTime();
  if (t >= startToday) return "Today";
  if (t >= startToday - 86400000) return "Yesterday";
  if (t >= startToday - 6 * 86400000) return "This week";
  return "Earlier";
}

/** Best-effort: pulls "120 TrooCoins" / "50 coins" / "25 TC" out of the text, since notifications have no amount field. */
function parseAmount(n: AppNotification): string | null {
  const m = `${n.title || ""} ${n.message || ""}`.match(/(\d[\d.,]*)\s*(?:troo\s?coins?|coins?|tc)\b/i);
  if (!m) return null;
  const sign = (n.type || "").toLowerCase() === "tip_sent" ? "−" : "+";
  return `${sign}${m[1]} TC`;
}

/* ───────────────────────── Row ───────────────────────── */

function NotificationRow({
  n, index, tab, reduceMotion, onOpen, onRead, onDelete,
}: {
  n: AppNotification;
  index: number;
  tab: TabKey;
  reduceMotion: boolean;
  onOpen: (n: AppNotification) => void;
  onRead: (id: string | number) => void;
  onDelete: (id: string | number) => void;
}) {
  const { Icon, color, fill, label } = getMeta(n);
  const unread = !n.is_read;
  const x = useMotionValue(0);
  const readOpacity = useTransform(x, [0, 90], [0, 1]);
  const deleteOpacity = useTransform(x, [-90, 0], [1, 0]);
  const dragging = useRef(false);

  const amount = tab === "money" ? parseAmount(n) : null;
  const chipText = amount ?? (tab !== "activity" ? label : undefined);
  const iconFill = fill ? "currentColor" : "none";

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, transition: { duration: 0.25 } }}
      transition={{ type: "spring", stiffness: 420, damping: 34, delay: reduceMotion ? 0 : Math.min(index, 10) * 0.04 }}
      className="group relative overflow-hidden border-b border-white/[0.07]"
    >
      {/* swipe action layers */}
      <motion.div style={{ opacity: readOpacity }} className="pointer-events-none absolute inset-0 flex items-center bg-emerald-500/20 pl-6">
        {unread && (
          <span className="flex items-center gap-2 text-sm font-bold text-emerald-300">
            <CheckCircle2 size={18} /> Read
          </span>
        )}
      </motion.div>
      <motion.div style={{ opacity: deleteOpacity }} className="pointer-events-none absolute inset-0 flex items-center justify-end bg-red-500/25 pr-6">
        <span className="flex items-center gap-2 text-sm font-bold text-red-300">
          Delete <Trash2 size={18} />
        </span>
      </motion.div>

      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0.5, right: unread ? 0.5 : 0.05 }}
        style={{ x, touchAction: "pan-y" }}
        onDragStart={() => { dragging.current = true; }}
        onDragEnd={(_, info) => {
          if (info.offset.x < -90 || (info.offset.x < -40 && info.velocity.x < -600)) {
            haptic();
            onDelete(n.id);
          } else if (unread && (info.offset.x > 90 || (info.offset.x > 40 && info.velocity.x > 600))) {
            haptic();
            onRead(n.id);
          }
          setTimeout(() => { dragging.current = false; }, 60);
        }}
        className="relative bg-[#09090B]"
      >
        {unread && (
          <>
            <span aria-hidden className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(90deg, ${color}1f 0%, ${color}0a 45%, transparent 85%)` }} />
            <span aria-hidden className="absolute inset-y-0 left-0 w-[3px]" style={{ background: `linear-gradient(180deg, ${color}, ${color}55)`, boxShadow: `0 0 14px ${color}` }} />
          </>
        )}

        <button
          type="button"
          onClick={() => { if (!dragging.current) { haptic(); onOpen(n); } }}
          className="relative flex w-full items-start gap-3.5 px-4 py-4 text-left transition-colors active:bg-white/[0.03] md:hover:bg-white/[0.02]"
        >
          {/* avatar with story-style ring when unread */}
          <div className="relative mt-0.5 h-12 w-12 shrink-0">
            <div
              className="h-full w-full rounded-full p-[2px]"
              style={{ background: unread ? `linear-gradient(135deg, ${color}, ${color}55)` : "rgba(255,255,255,0.08)" }}
            >
              <div className="grid h-full w-full place-items-center overflow-hidden rounded-full bg-[#09090B] ring-2 ring-[#09090B]">
                {n.sender_avatar ? (
                  <img src={n.sender_avatar} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="grid h-full w-full place-items-center" style={{ background: `${color}1f`, color }}>
                    <Icon size={20} strokeWidth={2.2} fill={iconFill} />
                  </span>
                )}
              </div>
            </div>
            {n.sender_avatar && (
              <span
                className="absolute -bottom-1 -right-1 grid h-[22px] w-[22px] place-items-center rounded-full text-white ring-2 ring-[#09090B]"
                style={{ background: `linear-gradient(135deg, ${color}, ${color}cc)`, boxShadow: `0 2px 8px ${color}88` }}
              >
                <Icon size={12} strokeWidth={2.6} fill={iconFill} />
              </span>
            )}
          </div>

          {/* text */}
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <p className={`text-[15px] leading-snug ${unread ? "font-bold text-white" : "font-semibold text-white/80"}`}>
                {n.title || "Notification"}
              </p>
              <span className="mt-0.5 flex shrink-0 items-center gap-1.5 text-[11px] font-semibold" style={{ color: unread ? color : "rgba(255,255,255,0.35)" }}>
                {timeAgo(n.created_at)}
                {unread && <span className="h-1.5 w-1.5 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />}
              </span>
            </div>
            {n.message && (
              <p className={`mt-0.5 line-clamp-2 text-[13.5px] leading-snug ${unread ? "text-white/70" : "text-white/45"}`}>{n.message}</p>
            )}
            {chipText && (
              <span
                className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
                style={{ color, background: `${color}1c`, border: `1px solid ${color}33` }}
              >
                {amount && <Coins size={11} strokeWidth={2.4} />}
                {chipText}
              </span>
            )}
          </div>
        </button>

        {/* desktop-only hover delete (mobile uses swipe) */}
        <button
          type="button"
          onClick={() => onDelete(n.id)}
          aria-label="Delete notification"
          title="Delete"
          className="absolute bottom-3 right-3 z-10 hidden h-8 w-8 place-items-center rounded-full text-white/30 opacity-0 transition hover:bg-red-500/15 hover:text-red-400 focus-visible:opacity-100 group-hover:opacity-100 md:grid"
        >
          <Trash2 size={15} />
        </button>
      </motion.div>
    </motion.div>
  );
}

/* ───────────────────────── Page ───────────────────────── */

export default function NotificationsPage() {
  const router = useRouter();
  const reduceMotion = !!useReducedMotion();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>("activity");
  const [userId, setUserId] = useState<string | null>(null);
  const [pushStatus, setPushStatus] = useState<"checking"|"unsupported"|"default"|"granted"|"denied"|"subscribed">("checking");
  const [pushBusy, setPushBusy] = useState(false);

  // push capability + current subscription state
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

  const totalUnread = counts.activity.unread + counts.money.unread + counts.market.unread;
  const tabInfo = TABS.find((t) => t.key === activeTab)!;

  // newest first, grouped into Today / Yesterday / This week / Earlier
  const groups = useMemo(() => {
    const items = notifications
      .filter((n) => getTabForNotification(n) === activeTab)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    const out: { label: string; items: AppNotification[] }[] = [];
    for (const n of items) {
      const label = bucketLabel(n.created_at);
      const last = out[out.length - 1];
      if (last && last.label === label) last.items.push(n);
      else out.push({ label, items: [n] });
    }
    return out;
  }, [notifications, activeTab]);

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

  const openNotification = async (n: AppNotification) => {
    if (!n.is_read) markOneRead(n.id);
    const t = (n.type || "").toLowerCase();
    if (t === "follow" && n.actor_id) {
      const username = await resolveProfileUsername(n.actor_id);
      router.push((username ? `/profile/${encodeURIComponent(username)}` : "/notifications") as any);
      return;
    }
    router.push(getHref(n) as any);
  };

  let rowIndex = 0;

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#09090B] pb-24 text-white">
      <style>{`
        @keyframes notifShimmer { from { background-position: -200% 0; } to { background-position: 200% 0; } }
        .notif-shimmer {
          background: linear-gradient(90deg, rgba(255,255,255,0.05) 25%, rgba(255,255,255,0.11) 50%, rgba(255,255,255,0.05) 75%);
          background-size: 200% 100%;
          animation: notifShimmer 1.6s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) { .notif-shimmer { animation: none; } }
      `}</style>

      <TopBar />

      {/* ambient glow that changes colour with the active tab */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[420px] overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0"
            style={{ background: `radial-gradient(ellipse 70% 100% at 50% 0%, ${tabInfo.accent}30 0%, transparent 70%)` }}
          />
        </AnimatePresence>
      </div>

      <div className="relative mx-auto max-w-3xl px-4 pt-[calc(env(safe-area-inset-top)+5.5rem)] lg:max-w-5xl lg:px-8">
        {/* header */}
        <div className="mb-5 flex items-center gap-3">
          <div className="flex-1">
            <h1 className="bg-gradient-to-b from-white to-white/70 bg-clip-text text-[28px] font-black leading-none tracking-tight text-transparent">
              Notifications
            </h1>
            <p className="mt-1.5 text-xs font-medium text-white/50">
              {totalUnread > 0 ? `${totalUnread > 99 ? "99+" : totalUnread} new` : "You're all caught up"}
            </p>
          </div>

          {pushStatus !== "checking" && pushStatus !== "unsupported" && (
            <button
              type="button"
              role="switch"
              aria-checked={pushOn}
              aria-label="Push notifications"
              onClick={() => { haptic(); togglePush(); }}
              disabled={pushBusy || pushStatus === "denied"}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition active:scale-95 disabled:opacity-50 ${
                pushOn
                  ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300 shadow-[0_0_20px_-6px_rgba(52,211,153,0.6)]"
                  : "border-white/10 bg-white/[0.05] text-white/60 hover:bg-white/[0.09]"
              }`}
            >
              {pushOn ? <Bell size={14} strokeWidth={2.4} /> : <BellOff size={14} strokeWidth={2.4} />}
              {pushOn ? "Push on" : "Push off"}
            </button>
          )}
        </div>

        {pushStatus === "denied" && (
          <p className="mb-4 rounded-xl border border-amber-400/20 bg-amber-400/10 px-3.5 py-2.5 text-xs leading-snug text-amber-200/90">
            Push notifications are blocked in your browser settings. Allow notifications for this site to turn them on.
          </p>
        )}

        {/* tabs: glass pill with one sliding highlight */}
        <div className="relative mb-3 grid grid-cols-3 gap-1 rounded-[20px] border border-white/10 bg-white/[0.04] p-1 backdrop-blur-xl">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            const unread = counts[tab.key].unread;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => { if (!active) haptic(); setActiveTab(tab.key); }}
                aria-pressed={active}
                className="relative flex flex-col items-center gap-1 rounded-2xl px-2 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-white/50"
              >
                {active && (
                  <motion.span
                    layoutId="notif-tab-pill"
                    transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-2xl"
                    style={{
                      background: `linear-gradient(160deg, ${tab.accent}38 0%, ${tab.accent}14 100%)`,
                      border: `1px solid ${tab.accent}59`,
                      boxShadow: `0 8px 24px -8px ${tab.accent}99, inset 0 1px 0 rgba(255,255,255,0.14)`,
                    }}
                  />
                )}
                <span
                  className="relative grid h-8 w-8 place-items-center rounded-xl transition-colors duration-200"
                  style={{ color: active ? tab.accent : "rgba(255,255,255,0.55)", background: active ? `${tab.accent}26` : "transparent" }}
                >
                  <Icon size={18} strokeWidth={2.2} fill={active && tab.key === "activity" ? "currentColor" : "none"} />
                </span>
                <span className={`relative text-[12px] font-bold leading-none transition-colors duration-200 ${active ? "text-white" : "text-white/55"}`}>
                  {tab.label}
                </span>
                <AnimatePresence>
                  {unread > 0 && (
                    <motion.span
                      key={unread}
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.4, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 500, damping: 22 }}
                      className="absolute right-1.5 top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-black text-black shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
                      style={{ background: tab.accent }}
                    >
                      {unread > 99 ? "99+" : unread}
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            );
          })}
        </div>

        {/* active tab description + mark all read */}
        <div className="mb-4 flex min-h-[32px] items-center justify-between gap-3 px-1">
          <AnimatePresence mode="wait">
            <motion.p
              key={activeTab}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="text-xs font-medium text-white/50"
            >
              {tabInfo.desc}
            </motion.p>
          </AnimatePresence>
          <AnimatePresence>
            {counts[activeTab].unread > 0 && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={() => { haptic(); markAllRead(); }}
                className="flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95"
                style={{ color: tabInfo.accent, background: `${tabInfo.accent}1a`, border: `1px solid ${tabInfo.accent}33` }}
              >
                <CheckCircle2 size={13} strokeWidth={2.4} /> Mark all read
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* content (edge to edge) */}
        {loading ? (
          <div className="-mx-4 border-t border-white/[0.07]">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="flex items-center gap-3.5 border-b border-white/[0.07] px-4 py-4">
                <div className="notif-shimmer h-12 w-12 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2.5">
                  <div className="notif-shimmer h-3.5 w-40 rounded-md" />
                  <div className="notif-shimmer h-3 w-56 max-w-full rounded-md" />
                </div>
              </div>
            ))}
          </div>
        ) : groups.length === 0 ? (
          <motion.div
            key={`empty-${activeTab}`}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative -mx-4 overflow-hidden border-y border-white/[0.07] px-6 py-20 text-center"
          >
            <div aria-hidden className="absolute left-1/2 top-8 h-44 w-44 -translate-x-1/2 rounded-full opacity-30 blur-3xl" style={{ background: tabInfo.accent }} />
            <div
              className="relative mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl"
              style={{
                color: tabInfo.accent,
                background: `linear-gradient(145deg, ${tabInfo.accent}33, ${tabInfo.accent}0d)`,
                border: `1px solid ${tabInfo.accent}40`,
                boxShadow: `0 10px 30px -10px ${tabInfo.accent}99, inset 0 1px 0 rgba(255,255,255,0.12)`,
              }}
            >
              <tabInfo.icon size={28} strokeWidth={2} />
            </div>
            <h2 className="relative mb-1.5 text-lg font-extrabold">{tabInfo.emptyTitle}</h2>
            <p className="relative mx-auto mb-6 max-w-xs text-sm leading-relaxed text-white/50">{tabInfo.emptyText}</p>
            <button
              type="button"
              onClick={() => { haptic(); router.push(tabInfo.ctaHref as any); }}
              className="relative rounded-full px-5 py-2.5 text-sm font-bold text-black transition active:scale-95"
              style={{ background: tabInfo.accent, boxShadow: `0 8px 24px -8px ${tabInfo.accent}` }}
            >
              {tabInfo.cta}
            </button>
          </motion.div>
        ) : (
          <motion.div
            key={activeTab}
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="-mx-4 border-t border-white/[0.07]"
          >
            <AnimatePresence>
              {groups.map((g) => (
                <motion.section key={g.label} exit={{ opacity: 0 }}>
                  <h3 className="border-b border-white/[0.07] bg-white/[0.02] px-4 pb-2 pt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-white/40">
                    {g.label}
                  </h3>
                  <AnimatePresence initial>
                    {g.items.map((n) => (
                      <NotificationRow
                        key={String(n.id)}
                        n={n}
                        index={rowIndex++}
                        tab={activeTab}
                        reduceMotion={reduceMotion}
                        onOpen={openNotification}
                        onRead={markOneRead}
                        onDelete={deleteOne}
                      />
                    ))}
                  </AnimatePresence>
                </motion.section>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {!loading && groups.length > 0 && (
          <p className="mt-6 text-center text-[11px] font-medium text-white/25">Swipe right to mark as read · swipe left to delete</p>
        )}
      </div>

      <MobileBottomNav />
    </main>
  );
}
