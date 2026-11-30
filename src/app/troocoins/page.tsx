"use client";

import Link from "next/link";
import {
  ArrowRight,
  Coins,
  Heart,
  MessageCircle,
  ShoppingBag,
  Sparkles,
  Star,
  Wallet,
  Zap,
  TrendingUp,
  Gift,
  ShieldCheck,
} from "lucide-react";
import TopBar from "@/components/TopBar";
import MobileBottomNav from "@/components/MobileBottomNav";

const USES = [
  {
    icon: Heart,
    title: "Tip creators instantly",
    desc: "Love a video, a live stream, or a comment that hit hard? Send TrooCoins directly to the creator in seconds. No middlemen, no waiting around.",
  },
  {
    icon: MessageCircle,
    title: "Get paid from comments too",
    desc: "Great comments deserve love. TrooCoins let support flow not just on videos, but on comments too — rewarding real community and real conversation.",
  },
  {
    icon: Star,
    title: "Unlock premium & subscriptions",
    desc: "Use TrooCoins to subscribe to creators and access premium content, exclusive drops, and subscriber-only experiences.",
  },
  {
    icon: ShoppingBag,
    title: "Shop the marketplace",
    desc: "Buy merch and products from creators directly with TrooCoins. Support creators and get something awesome in return.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Add TrooCoins",
    desc: "Top up your TrooBank wallet in a few taps. Pick a pack, add coins, and you’re ready to support.",
  },
  {
    step: "02",
    title: "Support what you love",
    desc: "Tip creators on videos, live streams, and comments. Subscribe, buy merch, and show real appreciation.",
  },
  {
    step: "03",
    title: "Creators get paid directly",
    desc: "Your support goes straight into the creator economy. Creators can track earnings and withdraw through TrooBank.",
  },
];

export default function TrooCoinsPage() {
  return (
    <main className="min-h-screen bg-[#09090B] text-white pb-28 font-sans selection:bg-[#E53945]/30 overflow-x-hidden">
      <TopBar />

      <div className="relative max-w-6xl mx-auto px-4 pt-[calc(env(safe-area-inset-top)+5.5rem)] pb-10">
        <div className="absolute inset-x-0 top-0 h-[42rem] bg-[radial-gradient(ellipse_at_top,rgba(245,196,81,0.18),transparent_45%),radial-gradient(ellipse_at_top_right,rgba(229,57,69,0.16),transparent_35%),radial-gradient(ellipse_at_left,rgba(255,255,255,0.04),transparent_30%)] pointer-events-none" />
        <div className="absolute top-24 right-[-4rem] w-96 h-96 bg-amber-400/10 blur-3xl rounded-full pointer-events-none" />
        <div className="absolute top-[26rem] left-[-8rem] w-96 h-96 bg-red-500/10 blur-3xl rounded-full pointer-events-none" />

        {/* Hero */}
        <section className="relative mb-16 overflow-hidden rounded-[36px] border border-white/10 bg-white/[0.03]">
          <div className="absolute inset-0">
            <img src="https://images.unsplash.com/photo-1621761191319-c6fb62004040?q=80&w=1600&auto=format&fit=crop" alt="" className="w-full h-full object-cover opacity-25" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#09090B]/30 via-[#09090B]/65 to-[#09090B]" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/80 via-transparent to-[#09090B]/50" />
          </div>
          <div className="relative px-6 md:px-12 py-14 md:py-20 text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/30 border border-amber-400/20 text-[11px] font-bold uppercase tracking-[0.22em] text-amber-200/90 mb-7 backdrop-blur-sm shadow-[0_0_30px_rgba(245,196,81,0.08)]">
              <Coins size={14} className="text-[#F5C451]" /> TrooCoins
            </div>
            <h1 className="text-5xl md:text-7xl lg:text-[5.5rem] font-black tracking-tight leading-[0.92] mb-6">
              The currency that
              <br />
              <span className="bg-gradient-to-r from-[#F5C451] via-[#FFE7A3] to-white bg-clip-text text-transparent drop-shadow-[0_0_30px_rgba(245,196,81,0.15)]">powers creators.</span>
            </h1>
            <p className="text-base md:text-xl leading-relaxed text-white/75 font-medium max-w-3xl mx-auto mb-9">
              TrooCoins are Trooflix’s built-in digital coins — made to reward creators directly, instantly, and fairly. No other major platform does it like this. Your support doesn’t get lost in the algorithm. It goes to the people making the content you love.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/wallet?topup=true"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-[#E53945] hover:bg-[#d12e39] text-white font-bold text-sm transition shadow-[0_12px_35px_rgba(229,57,69,0.35)]"
              >
                <Wallet size={18} /> Get TrooCoins
              </Link>
              <Link
                href="/creator-dashboard"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-white/[0.08] border border-white/15 text-white font-bold text-sm hover:bg-white/[0.12] transition backdrop-blur-sm"
              >
                Start creating <ArrowRight size={16} />
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-3 gap-3 max-w-2xl mx-auto">
              {[
                { label: "Direct tips", value: "Instant" },
                { label: "Creator-first", value: "100%" },
                { label: "Platform economy", value: "Built-in" },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl border border-white/10 bg-black/20 backdrop-blur-sm px-4 py-4">
                  <div className="text-lg md:text-2xl font-black text-[#F5C451]">{s.value}</div>
                  <div className="text-[11px] md:text-xs text-white/55 font-medium mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Big statement */}
        <section className="relative mb-14">
          <div className="rounded-[32px] border border-white/10 bg-white/[0.04] backdrop-blur-xl p-7 md:p-10 overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,196,81,0.14),transparent_40%)] pointer-events-none" />
            <div className="relative grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-center">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#F5C451] mb-3">Why TrooCoins matter</p>
                <h2 className="text-3xl md:text-5xl font-black tracking-tight leading-[1.02] mb-4">
                  Get paid for your work. <span className="text-white/90">Directly.</span>
                </h2>
                <p className="text-base md:text-lg text-white/70 leading-relaxed mb-4">
                  On Trooflix, creators don’t have to wait for mysterious algorithms, ad revenue games, or huge follower counts to start earning. TrooCoins let your audience support you directly — for the content they actually value.
                </p>
                <p className="text-base md:text-lg text-white/70 leading-relaxed">
                  That means more freedom, more motivation, and a real reason to keep creating. When people love what you make, they can tip you right there — even from comments.
                </p>
              </div>
              <div className="rounded-[28px] border border-[#F5C451]/20 bg-[#F5C451]/[0.06] p-6 md:p-7">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#F5C451]/15 border border-[#F5C451]/25 flex items-center justify-center text-[#F5C451]">
                    <Sparkles size={22} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Built different</p>
                    <p className="text-xs text-white/55">Creator-first by design</p>
                  </div>
                </div>
                <ul className="space-y-3">
                  {[
                    "No other major platform uses TrooCoins like this",
                    "Direct support from viewers to creators",
                    "Tips on videos, live streams, and comments",
                    "A real economy inside the platform",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm text-white/78">
                      <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[#F5C451] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* What you can do */}
        <section className="relative mb-14">
          <div className="max-w-3xl mb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#ff7b84] mb-3">What TrooCoins are for</p>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight mb-3">One coin. Loads of power.</h2>
            <p className="text-sm md:text-base text-white/62 leading-relaxed">
              TrooCoins make Trooflix feel alive. They’re how viewers show love, how creators get rewarded, and how the community grows stronger.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
            {USES.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="group relative overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6 hover:bg-white/[0.07] hover:border-white/15 transition">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(229,57,69,0.10),transparent_42%)] pointer-events-none" />
                  <div className="relative">
                    <div className="w-12 h-12 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-[#ff6b75] mb-5">
                      <Icon size={22} />
                    </div>
                    <h3 className="text-xl font-bold tracking-tight text-white mb-2">{item.title}</h3>
                    <p className="text-sm leading-relaxed text-white/66">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* How it works */}
        <section className="relative mb-14">
          <div className="max-w-3xl mb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#ff7b84] mb-3">How it works</p>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight mb-3">Simple, fast, and rewarding.</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {STEPS.map((s) => (
              <div key={s.step} className="rounded-[28px] border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6">
                <div className="text-3xl font-black text-white/20 mb-4">{s.step}</div>
                <h3 className="text-lg font-bold text-white mb-2">{s.title}</h3>
                <p className="text-sm text-white/64 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Incentive */}
        <section className="relative mb-14">
          <div className="rounded-[32px] border border-[#F5C451]/20 bg-gradient-to-br from-[#F5C451]/[0.10] via-white/[0.03] to-transparent backdrop-blur-xl p-7 md:p-10 overflow-hidden">
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-[#F5C451]/10 blur-3xl rounded-full pointer-events-none" />
            <div className="relative max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F5C451]/12 border border-[#F5C451]/20 text-[#F5C451] text-[11px] font-bold uppercase tracking-[0.18em] mb-5">
                <Gift size={13} /> Community mindset
              </div>
              <h2 className="text-3xl md:text-5xl font-black tracking-tight mb-4">
                Don’t be shy to tip.
              </h2>
              <p className="text-base md:text-lg text-white/78 leading-relaxed mb-4">
                Don’t be shy to add coins and tip other users too — because if you have the mindset that you don’t want to tip, then how will you ever expect to get tipped from other users?
              </p>
              <p className="text-sm md:text-base text-white/62 leading-relaxed">
                Trooflix works best when creators support creators, viewers support creators, and great work gets rewarded. The energy you put in is the energy that comes back.
              </p>
            </div>
          </div>
        </section>

        {/* Creator CTA */}
        <section className="relative">
          <div className="rounded-[32px] border border-white/10 bg-white/[0.04] backdrop-blur-xl p-7 md:p-10 overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(229,57,69,0.14),transparent_40%)] pointer-events-none" />
            <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/45 mb-3">Ready to earn?</p>
                <h2 className="text-3xl md:text-4xl font-black tracking-tight text-white mb-3">
                  Create something great. Get rewarded for it.
                </h2>
                <p className="text-sm md:text-base text-white/64 leading-relaxed">
                  Post your content, build your audience, and let TrooCoins turn appreciation into real support. Trooflix gives creators a way to get paid directly — no major platform does it like this.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link href="/wallet?topup=true" className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#E53945] hover:bg-[#d12e39] text-white font-bold text-sm transition shadow-[0_10px_30px_rgba(229,57,69,0.28)]">
                  <Coins size={16} /> Add TrooCoins
                </Link>
                <Link href="/creator-dashboard/upload" className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-white text-black font-bold text-sm hover:bg-white/90 transition">
                  <Zap size={16} /> Start creating
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>

      <MobileBottomNav />
    </main>
  );
}
