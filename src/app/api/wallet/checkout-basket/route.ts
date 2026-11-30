import { NextResponse } from "next/server";
import { requireUser, assertSelf } from "@/lib/api-auth";
import { createClient } from "@supabase/supabase-js";
import { kv } from "@vercel/kv";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);
const CREATORS_KEY = "trooflix:creators";

type BasketItemInput = {
  productId: number;
  quantity: number;
  shippingMode?: "local" | "international";
};

export async function POST(req: Request) {
  try {
    const { userId, items, shipping } = await req.json();

    const auth = await requireUser();
    if (auth instanceof Response) return auth;
    const mismatch = assertSelf(auth.user, userId);
    if (mismatch) return mismatch;
    if (!userId || !Array.isArray(items) || items.length === 0 || !shipping) {
      return NextResponse.json({ error: "Missing data" }, { status: 400 });
    }

    const normalizedItems: BasketItemInput[] = items
      .map((it: any): BasketItemInput => ({
        productId: Number(it.productId ?? it.id),
        quantity: Math.max(1, Math.min(20, Number(it.quantity || 1))),
        shippingMode: it.shippingMode === "international" ? "international" : "local",
      }))
      .filter((it) => Number.isFinite(it.productId) && it.productId > 0);

    if (normalizedItems.length === 0) return NextResponse.json({ error: "No valid items" }, { status: 400 });

    const ids = [...new Set(normalizedItems.map((i) => i.productId))];
    const { data: products, error: productsError } = await supabaseAdmin.from("products").select("*").in("id", ids);
    if (productsError) throw productsError;
    const productMap = new Map((products || []).map((p: any) => [Number(p.id), p]));

    const creators = (await kv.get<any[]>(CREATORS_KEY)) || [];

    let totalCoins = 0;
    const prepared: any[] = [];
    for (const item of normalizedItems) {
      const product = productMap.get(item.productId);
      if (!product || !product.active) return NextResponse.json({ error: `Product unavailable (${item.productId})` }, { status: 400 });
      const qty = item.quantity;
      if ((product.inventory_count || 0) < qty) {
        return NextResponse.json({ error: `Not enough stock for ${product.name}` }, { status: 400 });
      }
      const meta = product.metadata && typeof product.metadata === "object" ? product.metadata : {};
      const shippingCents = item.shippingMode === "international"
        ? Number(meta.shipping_international_cents ?? 0)
        : Number(meta.shipping_local_cents ?? 0);
      const unitCents = Number(product.price_cents || 0) + Math.max(0, shippingCents);
      const lineCoins = (unitCents / 100) * qty;
      totalCoins += lineCoins;
      const creator = creators.find((c: any) => Number(c.id) === Number(product.creator_id));
      const creatorUserId = creator?.ownerUserId || creator?.user_id || null;
      if (!creatorUserId) return NextResponse.json({ error: `Creator not found for ${product.name}` }, { status: 404 });
      prepared.push({ item, product, qty, unitCents, lineCoins, creatorUserId, shippingCents: Math.max(0, shippingCents) });
    }

    const { data: buyerWallet } = await supabaseAdmin.from("wallets").select("balance").eq("user_id", userId).single();
    if (!buyerWallet || Number(buyerWallet.balance) < totalCoins) {
      return NextResponse.json({ error: "Insufficient TrooCoins." }, { status: 400 });
    }

    const { error: deductError } = await supabaseAdmin.from("wallets").update({ balance: Number(buyerWallet.balance) - totalCoins }).eq("user_id", userId);
    if (deductError) throw deductError;

    const orderCodes: string[] = [];
    for (const p of prepared) {
      for (let i = 0; i < p.qty; i++) {
        const orderCode = "TRF-C" + Math.floor(100000 + Math.random() * 900000);
        const { data: orderData, error: orderError } = await supabaseAdmin.from("merch_orders").insert({
          buyer_user_id: userId,
          creator_id: p.product.creator_id,
          product_id: p.product.id,
          stripe_session_id: "COINS_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
          amount_cents: p.unitCents,
          status: "paid",
          order_code: orderCode,
          shipping_name: shipping.name,
          shipping_address: shipping.address,
          shipping_city: shipping.city,
          shipping_postal_code: shipping.postalCode,
          shipping_country: shipping.country,
        }).select("id").single();
        if (orderError) throw orderError;

        const itemCoins = p.unitCents / 100;
        const creatorPayoutCoins = itemCoins * 0.9;
        await supabaseAdmin.from("transactions").insert([
          { sender_id: userId, receiver_id: null, amount: itemCoins, type: "merch_buy", status: "completed", description: `Bought ${p.product.name} with Coins` },
          { sender_id: null, receiver_id: p.creatorUserId, amount: creatorPayoutCoins, type: "merch_sale", status: "pending", order_id: orderData?.id, description: `Merch sale: ${p.product.name} (Order ${orderCode})` },
        ]);

        await supabaseAdmin.from("products").update({ inventory_count: Number(p.product.inventory_count) - 1 }).eq("id", p.product.id);
        p.product.inventory_count = Number(p.product.inventory_count) - 1;

        try {
          const { data: buyerProfile } = await supabaseAdmin.from("profiles").select("display_name, username").eq("user_id", userId).maybeSingle();
          const buyerName = buyerProfile?.display_name || buyerProfile?.username || "Someone";
          await supabaseAdmin.from("notifications").insert([
            {
              user_id: p.creatorUserId,
              actor_id: userId,
              type: "order_received",
              title: "New order received",
              message: `${buyerName} bought ${p.product.name} — Order ${orderCode}. Add tracking to release funds.`,
            },
            {
              user_id: userId,
              actor_id: p.creatorUserId,
              type: "order_placed",
              title: "Order confirmed",
              message: `You bought ${p.product.name} — Order ${orderCode}. We'll notify you when it ships.`,
            },
          ]);
        } catch {}

        orderCodes.push(orderCode);
      }
    }

    return NextResponse.json({ success: true, orderCodes, totalCoins });
  } catch (e: any) {
    console.error("checkout-basket error", e);
    return NextResponse.json({ error: e?.message || "Checkout failed" }, { status: 500 });
  }
}
