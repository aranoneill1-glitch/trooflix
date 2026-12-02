"use client";

import { Suspense, memo, useMemo } from "react";
import { LayoutDashboard, Home, MessageCircle, Search, User } from "lucide-react";
import { SwipeTabs, type SwipeTab } from "@/components/SwipeTabs";
import { CreatorDashboardContent } from "@/components/CreatorDashboardContent";
import HomeScreenBase from "@/app/page";
import SearchScreenBase from "@/app/search/page";
import MessagesScreenBase from "@/app/messages/page";

const HomeScreen = memo(HomeScreenBase);
const SearchScreen = memo(SearchScreenBase);
const MessagesScreen = memo(MessagesScreenBase);

const DashboardScreen = memo(function DashboardScreen() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#09090B]" />}>
      <CreatorDashboardContent hideChrome forceDashboardView />
    </Suspense>
  );
});

const ProfileScreen = memo(function ProfileScreen() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#09090B]" />}>
      <CreatorDashboardContent hideChrome />
    </Suspense>
  );
});

const tabs: readonly SwipeTab[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "search", label: "Search", icon: Search },
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "messages", label: "Messages", icon: MessageCircle },
  { id: "profile", label: "Profile", icon: User },
];

const screens = [HomeScreen, SearchScreen, DashboardScreen, MessagesScreen, ProfileScreen];

export default function BottomTabsLayout({ children }: { children?: React.ReactNode }) {
  const renderSlide = useMemo(() => (_tab: SwipeTab, index: number) => {
    const Screen = screens[index];
    return <Screen />;
  }, []);

  return (
    <>
      {/* Keep normal layout for desktop; mobile uses the full working pager. */}
      <div className="hidden lg:block">{children}</div>
      <div className="relative h-[100dvh] min-h-0 overflow-hidden lg:hidden">
        <SwipeTabs tabs={tabs} renderSlide={renderSlide} />
      </div>
    </>
  );
}
