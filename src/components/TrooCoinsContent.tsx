"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import TrooCoinStack from "@/components/TrooCoinStack";
import TrooCoin from "@/components/TrooCoin";
import {
  ArrowRight,
  Check,
  Coins,
  Heart,
  MessageCircle,
  ShoppingBag,
  Star,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";

const USES: { icon: LucideIcon; title: string; desc: string; accent: string }[] = [
  {
    icon: Heart,
    accent: "#FF3B5C",
    title: "Tip creators instantly",
    desc: "Love a video, a live stream, or a comment that hit hard? Send TrooCoins directly to the creator in seconds. No middlemen, no waiting around.",
  },
  {
    icon: MessageCircle,
    accent: "#38BDF8",
    title: "Get paid from comments too",
    desc: "Great comments deserve love. TrooCoins let support flow not just on videos, but on comments too — rewarding real community and real conversation.",
  },
  {
    icon: Star,
    accent: "#FFC933",
    title: "Unlock premium & subscriptions",
    desc: "Use TrooCoins to subscribe to creators and access premium content, exclusive drops, and subscriber-only experiences.",
  },
  {
    icon: ShoppingBag,
    accent: "#22D3A6",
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

const PERKS = [
  "No other major platform uses TrooCoins like this",
  "Direct support from viewers to creators",
  "Tips on videos, live streams, and comments",
  "A real economy inside the platform",
];

const TRUST: { icon: LucideIcon; label: string }[] = [
  { icon: Zap, label: "Instant tips" },
  { icon: Wallet, label: "Paid directly" },
  { icon: MessageCircle, label: "Tip on comments" },
];

/* ───────── small building blocks ───────── */

function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -80px 0px" }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Eyebrow({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  return (
    <p
      className={`mb-4 flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.22em] ${muted ? "text-white/45" : "text-[#F5C451]"}`}
    >
      <span className={`h-px w-7 bg-gradient-to-r from-transparent ${muted ? "to-white/40" : "to-[#F5C451]"}`} />
      {children}
    </p>
  );
}

const goldButton =
  "group inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FFD66B] to-[#EFB234] px-8 py-4 text-sm font-extrabold text-black shadow-[0_12px_35px_rgba(245,196,81,0.35),inset_0_1px_0_rgba(255,255,255,0.55)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_48px_rgba(245,196,81,0.5),inset_0_1px_0_rgba(255,255,255,0.55)] active:scale-[0.98]";

const glassButton =
  "group inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-8 py-4 text-sm font-bold text-white backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.12] active:scale-[0.98]";

/* ───────── page ───────── */

export default function TrooCoinsContent({ embedded = false }: { embedded?: boolean }) {
  return (
    <div className={`relative mx-auto max-w-6xl px-4 pb-16 ${embedded ? "pt-1" : "pt-[calc(env(safe-area-inset-top)+5.5rem)]"}`}>
      {/* ambient background: gold glow + faint dot grid, clipped so it never causes sideways scroll */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-0 h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-[#F5C451]/[0.13] blur-[130px]" />
        <div
          className="absolute inset-x-0 top-0 h-[640px] opacity-70"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)",
            backgroundSize: "26px 26px",
            WebkitMaskImage: "radial-gradient(ellipse 60% 70% at 50% 25%, #000 20%, transparent 75%)",
            maskImage: "radial-gradient(ellipse 60% 70% at 50% 25%, #000 20%, transparent 75%)",
          }}
        />
      </div>

      {/* Hero */}
      <section className="relative mb-20 md:mb-28">
        <div className="mx-auto max-w-4xl px-2 text-center md:px-12">
          <Reveal>
            <div className="relative mx-auto mb-2 w-56 md:w-80">
              <div aria-hidden className="absolute inset-0 scale-110 rounded-full bg-[#F5C451]/25 blur-3xl" />
              <TrooCoinStack className="relative h-auto w-full drop-shadow-[0_24px_40px_rgba(245,196,81,0.22)]" />
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#F5C451]/25 bg-[#F5C451]/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#F5C451]">
              <Coins size={12} strokeWidth={2.6} /> The Trooflix creator economy
            </span>
          </Reveal>

          <Reveal delay={0.14}>
            <h1 className="mb-6 text-4xl font-black leading-[0.98] tracking-tight md:text-6xl lg:text-7xl">
              The currency that
              <br />
              <span className="bg-gradient-to-r from-[#F5C451] via-[#FFE7A3] to-white bg-clip-text text-transparent drop-shadow-[0_0_34px_rgba(245,196,81,0.2)]">
                powers creators.
              </span>
            </h1>
          </Reveal>

          <Reveal delay={0.2}>
            <p className="mx-auto mb-9 max-w-3xl text-base font-medium leading-relaxed text-white/70 md:text-xl">
              TrooCoins are Trooflix’s built-in digital coins — made to reward creators directly, instantly, and fairly. No other major platform does it like this. Your support doesn’t get lost in the algorithm. It goes to the people making the content you love.
            </p>
          </Reveal>

          <Reveal delay={0.26}>
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/wallet?topup=true" className={goldButton}>
                <Wallet size={18} /> Get TrooCoins
              </Link>
              <Link href="/creator-dashboard" className={glassButton}>
                Start creating <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.32}>
            <ul className="mt-9 flex flex-wrap items-center justify-center gap-2.5">
              {TRUST.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-white/70 backdrop-blur-md"
                >
                  <Icon size={13} className="text-[#F5C451]" strokeWidth={2.4} /> {label}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Big statement */}
      <section className="relative mb-20 md:mb-28">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-14">
          <Reveal>
            <Eyebrow>Why TrooCoins matter</Eyebrow>
            <h2 className="mb-5 text-4xl font-black leading-[1.02] tracking-tight md:text-6xl">
              Get paid for your work.{" "}
              <span className="bg-gradient-to-r from-[#F5C451] to-[#FFE7A3] bg-clip-text text-transparent">Directly.</span>
            </h2>
            <p className="mb-4 text-base leading-relaxed text-white/70 md:text-lg">
              On Trooflix, creators don’t have to wait for mysterious algorithms, ad revenue games, or huge follower counts to start earning. TrooCoins let your audience support you directly — for the content they actually value.
            </p>
            <p className="text-base leading-relaxed text-white/70 md:text-lg">
              That means more freedom, more motivation, and a real reason to keep creating. When people love what you make, they can tip you right there — even from comments.
            </p>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="relative rounded-3xl bg-gradient-to-b from-[#F5C451]/55 via-white/10 to-white/[0.02] p-px shadow-[0_30px_70px_-30px_rgba(245,196,81,0.45)]">
              <div className="relative overflow-hidden rounded-[23px] bg-[#0D0D11] p-6 md:p-7">
                <div aria-hidden className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#F5C451]/20 blur-3xl" />
                <div className="relative mb-6 flex items-center gap-3.5">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-[#F5C451]/25 bg-gradient-to-br from-[#F5C451]/25 to-[#F5C451]/[0.04] shadow-[0_10px_28px_-10px_rgba(245,196,81,0.7),inset_0_1px_0_rgba(255,255,255,0.12)]">
                    <TrooCoin className="h-auto w-9" />
                  </div>
                  <div>
                    <p className="text-base font-extrabold text-white">Built different</p>
                    <p className="text-xs font-medium text-white/50">Creator-first by design</p>
                  </div>
                </div>
                <ul className="relative space-y-3.5">
                  {PERKS.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm leading-snug text-white/80">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#F5C451]/15 text-[#F5C451] ring-1 ring-[#F5C451]/30">
                        <Check size={12} strokeWidth={3} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* What you can do */}
      <section className="relative mb-20 md:mb-28">
        <Reveal className="mb-10 max-w-3xl">
          <Eyebrow>What TrooCoins are for</Eyebrow>
          <h2 className="mb-3 text-4xl font-black tracking-tight md:text-6xl">One coin. Loads of power.</h2>
          <p className="text-sm leading-relaxed text-white/60 md:text-base">
            TrooCoins make Trooflix feel alive. They’re how viewers show love, how creators get rewarded, and how the community grows stronger.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
          {USES.map((item, i) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.title} delay={(i % 2) * 0.08} className="h-full">
                <div className="group relative h-full overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.07] to-white/[0.015] p-6 transition duration-300 hover:-translate-y-1 hover:border-white/20 md:p-8">
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full opacity-[0.16] blur-3xl transition-opacity duration-300 group-hover:opacity-40"
                    style={{ background: item.accent }}
                  />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    style={{ background: `linear-gradient(90deg, transparent, ${item.accent}, transparent)` }}
                  />
                  <div className="relative">
                    <div
                      className="mb-6 grid h-14 w-14 place-items-center rounded-2xl transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3"
                      style={{
                        color: item.accent,
                        background: `linear-gradient(145deg, ${item.accent}33, ${item.accent}0d)`,
                        border: `1px solid ${item.accent}40`,
                        boxShadow: `0 10px 26px -10px ${item.accent}99, inset 0 1px 0 rgba(255,255,255,0.12)`,
                      }}
                    >
                      <Icon size={24} strokeWidth={2.1} />
                    </div>
                    <h3 className="mb-2 text-xl font-extrabold tracking-tight text-white md:text-[22px]">{item.title}</h3>
                    <p className="text-sm leading-relaxed text-white/65 md:text-[15px]">{item.desc}</p>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="relative mb-20 md:mb-28">
        <Reveal className="mb-12 max-w-3xl">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="text-4xl font-black tracking-tight md:text-6xl">Simple, fast, and rewarding.</h2>
        </Reveal>

        <div className="relative">
          {/* connecting line (desktop) */}
          <div
            aria-hidden
            className="absolute left-[16%] right-[16%] top-[34px] hidden h-px bg-gradient-to-r from-transparent via-[#F5C451]/45 to-transparent md:block"
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
            {STEPS.map((s, i) => (
              <Reveal key={s.step} delay={i * 0.1} className="h-full">
                <div className="group relative h-full overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.015] p-6 pt-7 transition duration-300 hover:-translate-y-1 hover:border-[#F5C451]/30 md:p-7">
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -bottom-6 right-3 select-none text-[110px] font-black leading-none text-white/[0.04] transition-colors duration-300 group-hover:text-[#F5C451]/[0.09]"
                  >
                    {s.step}
                  </span>
                  <div className="relative mb-5 grid h-[52px] w-[52px] place-items-center rounded-full bg-gradient-to-b from-[#FFD66B] to-[#EFB234] text-base font-black text-black shadow-[0_10px_28px_-8px_rgba(245,196,81,0.7),inset_0_1px_0_rgba(255,255,255,0.55)] ring-4 ring-[#09090B]">
                    {s.step}
                  </div>
                  <h3 className="relative mb-2 text-lg font-extrabold text-white md:text-xl">{s.title}</h3>
                  <p className="relative text-sm leading-relaxed text-white/65">{s.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Incentive */}
      <section className="relative mb-20 md:mb-28">
        <Reveal>
          <div className="relative overflow-hidden rounded-[28px] border border-[#F5C451]/25 bg-gradient-to-br from-[#F5C451]/[0.15] via-[#F5C451]/[0.05] to-transparent p-8 md:p-14">
            <div aria-hidden className="absolute -left-16 -top-16 h-64 w-64 rounded-full bg-[#F5C451]/20 blur-3xl" />
            <span
              aria-hidden
              className="pointer-events-none absolute right-6 top-0 select-none text-[200px] font-black leading-none text-[#F5C451]/[0.09] md:right-12 md:text-[280px]"
            >
              “
            </span>
            <div className="relative max-w-3xl">
              <h2 className="mb-5 text-4xl font-black tracking-tight md:text-6xl">Don’t be shy to tip.</h2>
              <p className="mb-4 text-base leading-relaxed text-white/80 md:text-lg">
                Don’t be shy to add coins and tip other users too — because if you have the mindset that you don’t want to tip, then how will you ever expect to get tipped from other users?
              </p>
              <p className="text-sm leading-relaxed text-white/60 md:text-base">
                Trooflix works best when creators support creators, viewers support creators, and great work gets rewarded. The energy you put in is the energy that comes back.
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Creator CTA */}
      <section className="relative">
        <Reveal>
          <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-transparent p-8 md:p-14">
            <div aria-hidden className="absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-[#F5C451]/25 blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute -bottom-12 -right-8 w-56 rotate-[14deg] opacity-[0.22] md:w-80">
              <TrooCoin className="h-auto w-full" />
            </div>
            <div className="relative max-w-2xl">
              <Eyebrow muted>Ready to earn?</Eyebrow>
              <h2 className="mb-4 text-3xl font-black tracking-tight text-white md:text-5xl">
                Create something great. Get rewarded for it.
              </h2>
              <p className="mb-8 text-sm leading-relaxed text-white/65 md:text-base">
                Post your content, build your audience, and let TrooCoins turn appreciation into real support. Trooflix gives creators a way to get paid directly — no major platform does it like this.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link href="/wallet?topup=true" className={goldButton}>
                  <Coins size={16} /> Add TrooCoins
                </Link>
                <Link
                  href="/creator-dashboard/upload"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-8 py-4 text-sm font-extrabold text-black transition duration-200 hover:-translate-y-0.5 hover:bg-white/90 active:scale-[0.98]"
                >
                  <Zap size={16} /> Start creating
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
