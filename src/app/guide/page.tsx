"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  BookOpen,
  Camera,
  Clapperboard,
  Compass,
  CreditCard,
  Download,
  Eye,
  Heart,
  ImagePlus,
  Layers,
  LayoutDashboard,
  ListVideo,
  Lock,
  MessageCircle,
  Mic,
  Palette,
  Play,
  PlusCircle,
  Radio,
  Repeat2,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
  Upload,
  User,
  UserPlus,
  Video,
  Wallet,
  Zap,
} from "lucide-react";
import TopBar from "@/components/TopBar";
import MobileBottomNav from "@/components/MobileBottomNav";

type GuideItem = {
  icon: any;
  title: string;
  what: string;
  how: string;
  href?: string;
  cta?: string;
};

type GuideSection = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  items: GuideItem[];
};

const ABOUT_FEATURES = [
  { icon: Shield, title: "Freedom of Speech", desc: "A platform built for open expression, without the mainstream noise." },
  { icon: CoinsIcon, title: "Get Rewarded", desc: "Earn from your hard work through tips, support, and creator monetization." },
  { icon: Video, title: "Videos, Shorts & Podcasts", desc: "Create and share long-form videos, reels, and podcasts in one place." },
  { icon: Radio, title: "Go Live", desc: "Stream live and connect with your audience in real time." },
  { icon: ShoppingBag, title: "Creator Shop", desc: "Sell merch and products directly to your community." },
  { icon: Star, title: "Premium Subscriptions", desc: "Offer exclusive content and build a loyal subscriber base." },
  { icon: MessageCircle, title: "Messages & Community", desc: "Chat, comment, and build real connections with your audience." },
  { icon: Wallet, title: "Wallet & TrooCoins", desc: "Top up, tip creators, and manage your earnings with ease." },
  { icon: Bell, title: "Notifications", desc: "Stay on top of likes, comments, follows, sales, and more." },
  { icon: Layers, title: "All in One Place", desc: "We’re blending many platforms into one unique home for creators and viewers." },
];

const SECTIONS: GuideSection[] = [
  {
    id: "getting-started",
    eyebrow: "Getting Started",
    title: "Start in minutes",
    description: "Everything you need to create your account, set up your profile, and get comfortable on Trooflix.",
    items: [
      {
        icon: UserPlus,
        title: "Create an account",
        what: "Your Trooflix account lets you watch, follow creators, comment, tip, subscribe, and personalize your experience.",
        how: "Tap Sign Up, choose your handle, email, and password, then complete onboarding. After signup you’ll be taken straight to Edit Profile so you can personalize your account right away.",
        href: "/signup",
        cta: "Create account",
      },
      {
        icon: User,
        title: "Edit your profile",
        what: "Your profile is your identity on Trooflix — name, username, bio, avatar, and social links.",
        how: "Go to Creator Dashboard → Settings & Profile → Edit Profile. Add a photo, display name, username, bio, and links, then save. During onboarding, you can also pick a theme on the same page.",
        href: "/creator-dashboard/settings",
        cta: "Edit profile",
      },
      {
        icon: Compass,
        title: "Find your way around",
        what: "Trooflix is built for both watching and creating. The main areas are Home, Search, Feed/Shorts, Messages, Wallet, and your Profile/Dashboard.",
        how: "On mobile, use the bottom navigation. On desktop, use the sidebar and top bar. Tap your avatar/menu for quick access to account areas and tools.",
        href: "/",
        cta: "Explore home",
      },
    ],
  },
  {
    id: "watching",
    eyebrow: "Watching & Discovering",
    title: "Watch, discover, and go deeper",
    description: "From home feed to fullscreen reels, live streams, podcasts, and search — here’s how to find what you love.",
    items: [
      {
        icon: Play,
        title: "Home feed",
        what: "Your main place to discover videos, posts, creators, and trending content.",
        how: "Scroll the home feed, tap a video to open the fullscreen reel player, like/comment/share/reshare, and use category widgets to explore what you’re into.",
        href: "/",
        cta: "Open home",
      },
      {
        icon: Clapperboard,
        title: "Fullscreen reel player",
        what: "The immersive fullscreen player for watching content with quick actions.",
        how: "Tap a video to enter fullscreen. Tap the screen to bring up controls (rewind, play/pause, forward). Use the action buttons for like, comment, tip, and more. Tap X to return where you were.",
        href: "/feed",
        cta: "Open feed",
      },
      {
        icon: Search,
        title: "Search & categories",
        what: "Find creators, videos, podcasts, shorts, live content, and categories quickly.",
        how: "Use the search bar from the top bar or Search page. Filter by content type, browse categories, and tap results to watch or visit profiles.",
        href: "/search",
        cta: "Search Trooflix",
      },
      {
        icon: Radio,
        title: "Live streams",
        what: "Watch creators live in real time and interact through chat, likes, and tips.",
        how: "Open a live stream from a profile or live entry. Join the stream, watch in fullscreen, chat with the community, and send TrooCoin tips while the creator is live.",
        href: "/creators",
        cta: "Find creators",
      },
      {
        icon: BookOpen,
        title: "Podcasts, books & more",
        what: "Trooflix isn’t just short videos — you can also discover podcasts, long-form videos, books, and creator products.",
        how: "Browse categories, search for podcasts/books, or visit creator profiles and the marketplace to explore different content formats.",
        href: "/books",
        cta: "Browse books",
      },
      {
        icon: ListVideo,
        title: "My List / saved content",
        what: "Save videos to come back to later.",
        how: "Use the save/bookmark action on videos you want to keep. Open My List to watch your saved content when you’re ready.",
        href: "/my-list",
        cta: "Open My List",
      },
    ],
  },
  {
    id: "community",
    eyebrow: "Community & Social",
    title: "Connect with creators and people",
    description: "Trooflix is social by design — follow, subscribe, message, comment, reshare, and support.",
    items: [
      {
        icon: UserPlus,
        title: "Follow creators",
        what: "Following helps you stay connected to creators you like and see their content more easily.",
        how: "Visit a creator profile and tap Follow. You can also view followers/subscribers lists on creator profiles and dashboards where available.",
        href: "/creators",
        cta: "Discover creators",
      },
      {
        icon: Star,
        title: "Subscriptions & premium content",
        what: "Subscriptions unlock a creator’s premium content and subscriber-only perks where offered.",
        how: "On a creator profile, tap Subscribe. If premium content is locked, you’ll see a subscription option. Subscriptions are paid with TrooCoins from your wallet.",
        href: "/upgrade",
        cta: "View plans",
      },
      {
        icon: MessageCircle,
        title: "TrooChat / Messages",
        what: "Direct messaging for private conversations with creators and users.",
        how: "Open Messages from the app navigation or a profile’s Message button. Start or continue conversations, send messages, and manage your inbox from TrooChat.",
        href: "/messages",
        cta: "Open TrooChat",
      },
      {
        icon: Heart,
        title: "Likes, comments & tips",
        what: "Engage with content and show creators direct support.",
        how: "Use the heart to like, comment to join the conversation, and the tip/TrooCoin action to send support. Tips go to creators through TrooCoins.",
        href: "/feed",
        cta: "See it in feed",
      },
      {
        icon: Repeat2,
        title: "Reshares",
        what: "Reshare content to your own profile so others can discover it through you.",
        how: "Tap the reshare action on a post/video. Reshared content appears in the Reshares tab on your profile/dashboard. Reshare counts help show what’s spreading.",
        href: "/creator-dashboard",
        cta: "View dashboard",
      },
      {
        icon: Bell,
        title: "Notifications",
        what: "Stay up to date on likes, comments, follows, purchases, subscriptions, reposts, and important updates.",
        how: "Tap the bell icon to view notifications. Unread notifications show a badge/count. Open notifications to read, manage, or act on them.",
        href: "/notifications",
        cta: "Open notifications",
      },
    ],
  },
  {
    id: "creator-tools",
    eyebrow: "Creator Tools",
    title: "Build, upload, and grow",
    description: "Powerful tools for creators — from content uploads to live streaming, analytics, and shop management.",
    items: [
      {
        icon: LayoutDashboard,
        title: "Creator dashboard",
        what: "Your creator control center for profile, content, tools, and growth.",
        how: "Open Creator Dashboard to switch between Profile and Dashboard views, access studio widgets, manage content, and use creator tools. The 4 quick widgets take you to Profile, Dashboard, TrooBank, and TrooChat.",
        href: "/creator-dashboard",
        cta: "Open dashboard",
      },
      {
        icon: Upload,
        title: "Add content / Upload",
        what: "Upload videos or audio content to your Trooflix profile.",
        how: "Go to Dashboard → Add/Upload. Choose your file, add title, description, category, and content settings, then upload. Video thumbnails can be generated/selected during upload flow.",
        href: "/creator-dashboard/upload",
        cta: "Upload content",
      },
      {
        icon: Download,
        title: "Import content",
        what: "Bring content over from other platforms, including YouTube/Instagram exports.",
        how: "Use Dashboard → Import to upload supported export files. Trooflix processes the import, detects media/captions where possible, and creates content entries for you.",
        href: "/creator-dashboard/import",
        cta: "Import content",
      },
      {
        icon: Camera,
        title: "Go Live",
        what: "Stream live to your audience with real-time interaction.",
        how: "Open Go Live from the dashboard/create menu. Set up your camera/mic, choose visibility (everyone or subscribers where available), start streaming, and interact through live chat, likes, and tips. You can also manage guest/invite flows on supported live setups.",
        href: "/creator-dashboard/live",
        cta: "Go Live",
      },
      {
        icon: Eye,
        title: "Analytics",
        what: "Understand how your content and creator business are performing.",
        how: "Open Analytics to view followers, subscribers, views, likes, reposts, tips, coins, and sales-related performance. Use it to see what content is working and where your support comes from.",
        href: "/creator-dashboard/analytics",
        cta: "View analytics",
      },
      {
        icon: ShoppingBag,
        title: "Marketplace / Shop",
        what: "Sell merch or products directly to your audience.",
        how: "Set up products in Creator Dashboard → Shop. Add product images, price, inventory, and details. Customers can browse, buy with TrooCoins, and track orders.",
        href: "/creator-dashboard/shop",
        cta: "Manage shop",
      },
      {
        icon: Settings,
        title: "Manage content & settings",
        what: "Edit, organize, and control your content and account settings.",
        how: "Use Manage Content to edit titles/descriptions/categories/visibility or delete posts. Use Settings/Account Settings for profile edits, password, billing, blocked users, hide account, and account management.",
        href: "/creator-dashboard/manage-content",
        cta: "Manage content",
      },
    ],
  },
  {
    id: "monetization",
    eyebrow: "Monetization & TrooBank",
    title: "Earn, support, and get paid",
    description: "TrooCoins, tips, subscriptions, marketplace purchases, and payouts — all connected through TrooBank.",
    items: [
      {
        icon: Wallet,
        title: "TrooBank / Wallet",
        what: "Your TrooBank wallet holds your TrooCoins balance, transactions, and payout tools.",
        how: "Open Wallet to view your balance, recent transactions, top up coins, send coins, and request payouts. It’s the financial hub of your Trooflix account.",
        href: "/wallet",
        cta: "Open TrooBank",
      },
      {
        icon: CoinsIcon,
        title: "TrooCoins",
        what: "TrooCoins (TC) are used across Trooflix for tipping, subscriptions, marketplace purchases, and creator support.",
        how: "Top up TrooCoins in Wallet. Use them to tip creators, subscribe to premium content, or buy products. When you buy coins, you’re supporting the creator economy on Trooflix.",
        href: "/wallet?topup=true",
        cta: "Top up coins",
      },
      {
        icon: Heart,
        title: "Tips",
        what: "Tips let viewers support creators directly, instantly, and visibly.",
        how: "Tap the tip/coin action on content or in live/chat areas, choose an amount, and send TrooCoins. Creators receive support through their TrooBank flow.",
        href: "/feed",
        cta: "Try in feed",
      },
      {
        icon: Star,
        title: "Premium subscriptions",
        what: "Creators can offer premium content; fans subscribe for access.",
        how: "Creators set subscription pricing in Dashboard → Subscriptions. Fans subscribe from creator profiles using TrooCoins. Premium/subscriber-only content and live access can be gated based on creator settings.",
        href: "/creator-dashboard/subscriptions",
        cta: "Subscription settings",
      },
      {
        icon: ShoppingBag,
        title: "Marketplace purchases & orders",
        what: "Buy creator merch/products and track orders.",
        how: "Browse Merchandise, add items to basket or buy directly, enter shipping details if needed, and pay with TrooCoins. Track purchases and sold orders in Orders.",
        href: "/merchandise",
        cta: "Browse marketplace",
      },
      {
        icon: CreditCard,
        title: "Payouts",
        what: "Creators can request withdrawals/payouts from eligible earnings.",
        how: "In Wallet, add your payout details and request a payout when available. You can review transaction history and payout status from TrooBank.",
        href: "/wallet",
        cta: "Go to payouts",
      },
    ],
  },
  {
    id: "personalization",
    eyebrow: "Personalization & Account",
    title: "Make Trooflix yours",
    description: "Themes, profile customization, privacy, security, and account controls.",
    items: [
      {
        icon: Palette,
        title: "App Theme",
        what: "Customize the look and feel of Trooflix with themes, including your own background image.",
        how: "Open Theme from your avatar menu or dashboard settings. Pick a preset theme for instant apply, or upload your own image using “Choose your own theme”. Themes apply across supported app areas.",
        href: "/creator-dashboard/theme",
        cta: "Customize theme",
      },
      {
        icon: ImagePlus,
        title: "Profile feature / visuals",
        what: "Your avatar, backdrop/theme, and profile presentation help your page stand out.",
        how: "Edit profile to update avatar and details. Use Theme to set your background style. Keep your profile clear so new visitors instantly understand who you are.",
        href: "/creator-dashboard/settings",
        cta: "Edit visuals",
      },
      {
        icon: Shield,
        title: "Privacy & safety",
        what: "Control your account safety and interactions.",
        how: "Use Account Settings for password changes, blocked users, hide/unhide account, and account deletion options. You can also report/block where those controls appear in the app.",
        href: "/creator-dashboard/account-settings",
        cta: "Account settings",
      },
      {
        icon: BadgeCheck,
        title: "Creator tools unlock",
        what: "Some creator tools are unlocked when you buy any coin pack — supporting creators while unlocking features.",
        how: "If a tool is locked, you’ll see an unlock prompt. Buy any TrooCoin pack to unlock creator tools like Live, Shop, and Premium access flows. Coins go to creators/supporting the ecosystem, not just sitting unused.",
        href: "/wallet?topup=true&unlock=creator-tools",
        cta: "Unlock tools",
      },
      {
        icon: Zap,
        title: "Tips for new users",
        what: "A few quick habits make Trooflix better fast.",
        how: "Complete your profile, pick a theme, follow a few creators, save videos you like, and top up a small TrooCoin amount if you want to tip or subscribe. Creators should upload a first post and set up their profile/shop early.",
        href: "/search",
        cta: "Start exploring",
      },
    ],
  },
];

function CoinsIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="9" cy="10" r="5.25" stroke="currentColor" strokeWidth="1.8" />
      <path d="M14.2 6.2A5.25 5.25 0 1 1 9 19.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M7.4 10h3.2m-3.2 0c0-1 .8-1.8 1.8-1.8h.8c1 0 1.8.8 1.8 1.8s-.8 1.8-1.8 1.8H9.2c-1 0-1.8.8-1.8 1.8s.8 1.8 1.8 1.8H11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FeatureCard({ item }: { item: GuideItem }) {
  const Icon = item.icon;
  return (
    <div className="group relative overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-white/[0.07] hover:border-white/15 transition">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(229,57,69,0.12),transparent_42%)] opacity-70 pointer-events-none" />
      <div className="relative">
        <div className="w-12 h-12 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-red-600 mb-5">
          <Icon size={22} />
        </div>
        <h3 className="text-xl font-bold tracking-tight text-white mb-3">{item.title}</h3>
        <div className="space-y-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/45 mb-1.5">What it is</p>
            <p className="text-sm leading-relaxed text-white/72">{item.what}</p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/45 mb-1.5">How to use it</p>
            <p className="text-sm leading-relaxed text-white/62">{item.how}</p>
          </div>
        </div>
        {item.href && (
          <Link
            href={item.href}
            className="inline-flex items-center gap-2 mt-5 text-sm font-semibold text-white hover:text-red-500 transition"
          >
            {item.cta || "Open"} <ArrowRight size={15} />
          </Link>
        )}
      </div>
    </div>
  );
}

function AboutContent({ onOpenGuide }: { onOpenGuide: () => void }) {
  return (
    <>
      <section className="relative mb-16 overflow-hidden rounded-[36px] border border-white/10 bg-white/[0.03]">
        <div className="absolute inset-0">
          <img src="https://images.unsplash.com/photo-1478720568477-152d9b164e26?q=80&w=1600&auto=format&fit=crop" alt="" className="w-full h-full object-cover opacity-20" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#09090B]/20 via-[#09090B]/60 to-[#09090B]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/70 via-transparent to-[#09090B]/70" />
        </div>
        <div className="relative text-center max-w-3xl mx-auto px-6 md:px-10 py-14 md:py-20">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/30 border border-red-500/20 text-[11px] font-bold uppercase tracking-[0.22em] text-red-300/90 mb-7 backdrop-blur-sm">
            <Sparkles size={14} className="text-[#E53945]" /> About Trooflix
          </div>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-black tracking-tight leading-[0.95] mb-6">
            Built for creators.
            <br />
            <span className="bg-gradient-to-r from-white via-white to-red-300 bg-clip-text text-transparent">Built for you.</span>
          </h1>
          <p className="text-lg md:text-xl leading-relaxed text-white/72 font-medium max-w-2xl mx-auto">
            We built Trooflix for total freedom of speech, and for creators to be rewarded for the hard work they put into their content.
          </p>
        </div>
      </section>

      <section className="relative mb-20 grid lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-14 items-center">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#E53945] mb-4">Our mission</p>
          <h2 className="text-3xl md:text-5xl font-black tracking-tight leading-[1.02] mb-6">
            A platform where your voice matters and your work gets rewarded.
          </h2>
          <div className="space-y-4 text-white/68 text-base md:text-lg leading-relaxed">
            <p>
              Trooflix was created to give creators and viewers a home that feels open, fair, and genuinely useful. We believe people should be able to speak freely, share what they care about, and build real communities without being buried by systems that don’t value them.
            </p>
            <p>
              At the same time, creators deserve more than views and likes. They deserve real support. That’s why Trooflix is built around a creator-first economy — where tips, subscriptions, marketplace sales, and community support can flow directly to the people making the content.
            </p>
            <p>
              Whether you’re here to watch, create, learn, debate, laugh, or build a business around your craft, Trooflix is designed to give you the tools to do it all in one place.
            </p>
          </div>
        </div>
        <div className="relative">
          <div className="absolute -inset-4 bg-[radial-gradient(circle_at_center,rgba(229,57,69,0.18),transparent_65%)] blur-2xl pointer-events-none" />
          <div className="relative overflow-hidden rounded-[32px] border border-white/10 shadow-2xl shadow-black/40">
            <img src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=1200&auto=format&fit=crop" alt="Creators collaborating" className="w-full h-[420px] object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <p className="text-white font-bold text-lg">Create. Connect. Earn.</p>
              <p className="text-white/65 text-sm">One platform for the whole creator journey.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="relative mb-20">
        <div className="max-w-3xl mb-12">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#E53945] mb-4">What makes Trooflix different</p>
          <h2 className="text-3xl md:text-5xl font-black tracking-tight leading-[1.02] mb-4">Everything you need, built around people.</h2>
          <p className="text-white/62 text-base md:text-lg leading-relaxed">
            Trooflix brings together the best parts of video platforms, social apps, creator tools, and digital commerce — but with a stronger focus on freedom, ownership, and direct support.
          </p>
        </div>

        <div className="space-y-0">
          {ABOUT_FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="group relative grid md:grid-cols-[72px_1fr] gap-5 md:gap-8 py-8 border-t border-white/10">
                <div className="flex md:flex-col items-center md:items-start gap-4 md:gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-[#E53945] group-hover:bg-[#E53945]/10 group-hover:border-[#E53945]/20 transition">
                    <Icon size={24} />
                  </div>
                  <span className="text-xs font-bold tracking-[0.2em] text-white/25 md:mt-1">0{i + 1}</span>
                </div>
                <div className="max-w-3xl">
                  <h3 className="text-2xl md:text-3xl font-bold tracking-tight text-white mb-3">{f.title}</h3>
                  <p className="text-base md:text-lg leading-relaxed text-white/62">{f.desc}</p>
                </div>
              </div>
            );
          })}
          <div className="border-t border-white/10" />
        </div>
      </section>

      <section className="relative mb-20 overflow-hidden rounded-[36px] border border-white/10">
        <div className="absolute inset-0">
          <img src="https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?q=80&w=1600&auto=format&fit=crop" alt="" className="w-full h-full object-cover opacity-25" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/80 to-[#09090B]/50" />
        </div>
        <div className="relative px-7 md:px-12 py-12 md:py-16 max-w-4xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#E53945] mb-4">Why we exist</p>
          <h2 className="text-3xl md:text-5xl font-black tracking-tight leading-[1.05] mb-5">
            More freedom for creators. More value for communities.
          </h2>
          <p className="text-white/70 text-base md:text-lg leading-relaxed max-w-2xl mb-6">
            The internet should be a place where creators can build without fear of being invisible, and where audiences can directly support the work they care about. Trooflix is our answer to that — a platform designed to feel powerful, fair, and human.
          </p>
          <p className="text-white/55 text-sm md:text-base leading-relaxed max-w-2xl">
            From videos and live streams to TrooCoins, messages, marketplace, and creator tools, everything is being built to work together as one unique ecosystem.
          </p>
        </div>
      </section>

      <div className="relative mt-14 text-center">
        <p className="text-white/45 text-sm mb-5">Everything you need. All in one spot.</p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-white text-black font-bold text-sm hover:bg-white/90 transition shadow-[0_10px_30px_rgba(255,255,255,0.12)]"
          >
            User Guide
          </button>
          <Link href="/" className="inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-white/[0.08] border border-white/15 text-white font-bold text-sm hover:bg-white/[0.12] transition">
            Explore Trooflix
          </Link>
          <Link href="/signup" className="inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-[#E53945]/90 hover:bg-[#E53945] border border-red-400/20 text-white font-bold text-sm transition shadow-[0_10px_30px_rgba(229,57,69,0.28),inset_0_1px_0_rgba(255,255,255,0.16)]">
            Create Account
          </Link>
        </div>
      </div>
    </>
  );
}

function GuideContent() {
  return (
    <>
      <section className="relative mb-12 overflow-hidden rounded-[36px] border border-white/10 bg-white/[0.03]">
        <div className="absolute inset-0">
          <img src="https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?q=80&w=1600&auto=format&fit=crop" alt="" className="w-full h-full object-cover opacity-18" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#09090B]/20 via-[#09090B]/60 to-[#09090B]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/70 via-transparent to-[#09090B]/70" />
        </div>
        <div className="relative text-center max-w-4xl mx-auto px-6 md:px-10 py-14 md:py-20">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/30 border border-red-500/20 text-[11px] font-bold uppercase tracking-[0.22em] text-red-300/90 mb-7 backdrop-blur-sm">
            <BookOpen size={14} className="text-[#E53945]" /> User Guide
          </div>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-black tracking-tight leading-[0.95] mb-6">
            Everything Trooflix can do.
            <br />
            <span className="bg-gradient-to-r from-white via-white to-red-300 bg-clip-text text-transparent">All in one simple guide.</span>
          </h1>
          <p className="text-base md:text-xl leading-relaxed text-white/72 font-medium max-w-3xl mx-auto">
            New here? This guide walks you through every major feature — watching, creating, going live, messaging, themes, TrooCoins, subscriptions, marketplace, and more — so you can get the most out of Trooflix.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-8">
            {SECTIONS.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="px-4 py-2 rounded-full bg-black/25 border border-white/10 text-sm font-semibold text-white/75 hover:text-white hover:bg-white/[0.09] backdrop-blur-sm transition"
              >
                {section.eyebrow}
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="relative grid grid-cols-1 md:grid-cols-3 gap-4 mb-14">
        {[
          { icon: Play, title: "For viewers", desc: "Discover videos, follow creators, join live streams, comment, reshare, and save favorites." },
          { icon: PlusCircle, title: "For creators", desc: "Upload content, go live, sell products, build subscribers, and track performance." },
          { icon: Wallet, title: "For everyone", desc: "Use TrooBank and TrooCoins to tip, subscribe, buy, and support the creator economy." },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="rounded-[26px] border border-white/10 bg-white/[0.04] backdrop-blur-xl p-5">
              <div className="w-11 h-11 rounded-2xl bg-[#E53945]/12 border border-[#E53945]/20 text-red-600 flex items-center justify-center mb-4">
                <Icon size={20} />
              </div>
              <h2 className="text-lg font-bold text-white mb-1.5">{card.title}</h2>
              <p className="text-sm text-white/62 leading-relaxed">{card.desc}</p>
            </div>
          );
        })}
      </section>

      <div className="space-y-16">
        {SECTIONS.map((section, idx) => (
          <section key={section.id} id={section.id} className="relative scroll-mt-28">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-7">
              <div className="max-w-3xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-red-600 mb-3">{section.eyebrow}</p>
                <h2 className="text-3xl md:text-5xl font-black tracking-tight text-white mb-3">{section.title}</h2>
                <p className="text-sm md:text-base text-white/62 leading-relaxed">{section.description}</p>
              </div>
              <div className="text-sm font-semibold text-white/35">0{idx + 1}</div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-5">
              {section.items.map((item) => (
                <FeatureCard key={item.title} item={item} />
              ))}
            </div>
          </section>
        ))}
      </div>

      <section className="relative mt-16 rounded-[32px] border border-white/10 bg-white/[0.04] backdrop-blur-xl p-7 md:p-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(229,57,69,0.16),transparent_40%)] pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/45 mb-3">Ready to dive in?</p>
            <h2 className="text-3xl md:text-4xl font-black tracking-tight text-white mb-3">Trooflix is built to be simple, powerful, and creator-first.</h2>
            <p className="text-sm md:text-base text-white/62 leading-relaxed">
              Whether you’re here to watch, create, go live, sell, chat, or support your favorite creators — you’ve got everything in one place.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link href="/signup" className="inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-[#E53945] hover:bg-[#d12e39] text-white font-bold text-sm transition shadow-[0_10px_30px_rgba(229,57,69,0.28)]">
              Create account
            </Link>
            <Link href="/" className="inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-white text-black font-bold text-sm hover:bg-white/90 transition">
              Explore Trooflix
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function GuidePageInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tab = searchParams.get("tab") === "about" ? "about" : "guide";

  const setTab = (next: "about" | "guide") => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "guide") params.delete("tab");
    else params.set("tab", "about");
    const qs = params.toString();
    router.replace(qs ? `/guide?${qs}` : "/guide", { scroll: false });
  };

  return (
    <main className="min-h-screen bg-[#09090B] text-white pb-28 font-sans selection:bg-[#E53945]/30 overflow-x-hidden">
      <TopBar />

      <div className="relative max-w-6xl mx-auto px-4 pt-[calc(env(safe-area-inset-top)+5.5rem)] pb-10">
        <div className="absolute inset-x-0 top-0 h-[36rem] bg-[radial-gradient(ellipse_at_top,rgba(229,57,69,0.2),transparent_48%),radial-gradient(ellipse_at_right,rgba(255,255,255,0.05),transparent_30%)] pointer-events-none" />
        <div className="absolute top-16 right-[-4rem] w-96 h-96 bg-red-500/10 blur-3xl rounded-full pointer-events-none" />
        <div className="absolute top-[24rem] left-[-8rem] w-96 h-96 bg-orange-500/8 blur-3xl rounded-full pointer-events-none" />

        <div className="relative flex justify-center mb-10">
          <div className="inline-flex items-center p-1.5 rounded-full bg-black/30 border border-white/10 backdrop-blur-xl shadow-[0_8px_30px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.06)]">
            <button
              type="button"
              onClick={() => setTab("about")}
              className={`px-6 py-2.5 rounded-full text-sm font-bold transition ${tab === "about" ? "bg-[#E53945] text-white shadow-[0_8px_24px_rgba(229,57,69,0.35)]" : "text-white/65 hover:text-white hover:bg-white/[0.04]"}`}
            >
              About
            </button>
            <button
              type="button"
              onClick={() => setTab("guide")}
              className={`px-6 py-2.5 rounded-full text-sm font-bold transition ${tab === "guide" ? "bg-[#E53945] text-white shadow-[0_8px_24px_rgba(229,57,69,0.35)]" : "text-white/65 hover:text-white hover:bg-white/[0.04]"}`}
            >
              User Guide
            </button>
          </div>
        </div>

        {tab === "about" ? <AboutContent onOpenGuide={() => setTab("guide")} /> : <GuideContent />}
      </div>

      <MobileBottomNav />
    </main>
  );
}

export default function GuidePage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#09090B]" />}>
      <GuidePageInner />
    </Suspense>
  );
}
