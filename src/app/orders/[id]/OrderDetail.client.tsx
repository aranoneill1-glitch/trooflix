"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, Package, Truck, CheckCircle, Clock } from "lucide-react";
import TopBar from "@/components/TopBar";
import MobileBottomNav from "@/components/MobileBottomNav";
import { getCachedUser } from "@/lib/cache";

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const id = String(params?.id || "");
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const user = await getCachedUser();
        if (!user) { setError("Please sign in."); setLoading(false); return; }
        const res = await fetch(`/api/user/orders?userId=${encodeURIComponent(user.id)}&id=${encodeURIComponent(id)}`, { cache: "no-store" });
        const data = await res.json();
        const o = Array.isArray(data.orders) ? data.orders[0] : null;
        if (!o) setError("Order not found.");
        setOrder(o);
      } catch (e: any) {
        setError(e?.message || "Failed to load order.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  return (
    <main className="min-h-screen bg-black text-white pb-24">
      <TopBar />
      <div className="max-w-3xl mx-auto px-4 pt-[calc(env(safe-area-inset-top)+6rem)]">
        <Link href="/orders" className="inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white mb-6 transition">
          <ChevronLeft size={16} /> Back to orders
        </Link>

        {loading ? (
          <div className="py-20 text-center text-white/50">Loading order...</div>
        ) : error || !order ? (
          <div className="py-20 text-center text-white/60">{error || "Order not found."}</div>
        ) : (
          <div className="space-y-4">
            <div className="bg-white/[0.05] border border-white/10 rounded-2xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/40 mb-1">Order</p>
                  <h1 className="text-2xl font-black">{order.order_code || `#${order.id}`}</h1>
                  <p className="text-sm text-white/50 mt-1">{new Date(order.created_at).toLocaleString()}</p>
                </div>
                <div className={`px-3 py-1.5 rounded-full text-xs font-bold border ${order.status === "shipped" ? "bg-green-500/10 border-green-500/20 text-green-400" : "bg-yellow-500/10 border-yellow-500/20 text-yellow-400"}`}>
                  {order.status}
                </div>
              </div>
            </div>

            <div className="bg-white/[0.05] border border-white/10 rounded-2xl p-5 flex gap-4">
              <img src={order.product?.image_url || "/placeholder.png"} alt="" className="w-24 h-24 rounded-xl object-cover bg-white/5" />
              <div className="min-w-0">
                <p className="text-lg font-bold">{order.product?.name || "Item"}</p>
                <p className="text-sm text-white/50">Creator: {order.creator_name || "Creator"}</p>
                <p className="text-lg font-black text-green-400 mt-2">${(Number(order.amount_cents || 0) / 100).toFixed(2)}</p>
              </div>
            </div>

            <div className="bg-white/[0.05] border border-white/10 rounded-2xl p-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-white/45 mb-3">Shipping</h2>
              <p className="text-sm text-white/80">{order.shipping_name}</p>
              <p className="text-sm text-white/60">{order.shipping_address}</p>
              <p className="text-sm text-white/60">{order.shipping_city}, {order.shipping_postal_code}</p>
              <p className="text-sm text-white/60">{order.shipping_country}</p>
              {order.tracking_number && (
                <div className="mt-4 pt-4 border-t border-white/10">
                  <p className="text-xs text-white/45 mb-1">Tracking</p>
                  <p className="text-sm font-semibold text-white">{order.shipping_carrier || "Carrier"}: {order.tracking_number}</p>
                </div>
              )}
            </div>

            <div className="bg-white/[0.05] border border-white/10 rounded-2xl p-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-white/45 mb-3">Order timeline</h2>
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-3 text-white/80"><CheckCircle size={16} className="text-green-400" /> Order placed & paid</div>
                <div className={`flex items-center gap-3 ${order.status === "shipped" ? "text-white/80" : "text-white/40"}`}><Truck size={16} className={order.status === "shipped" ? "text-green-400" : ""} /> {order.status === "shipped" ? "Shipped" : "Awaiting shipment"}</div>
                <div className="flex items-center gap-3 text-white/40"><Package size={16} /> Delivered (tracking updates depend on carrier)</div>
              </div>
            </div>
          </div>
        )}
      </div>
      <MobileBottomNav />
    </main>
  );
}
