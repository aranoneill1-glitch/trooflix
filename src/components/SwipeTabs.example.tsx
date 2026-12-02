"use client";

import { useCallback, useMemo } from "react";
import { LayoutDashboard, Home, MessageCircle, Search, User } from "lucide-react";
import { SwipeTabs, type SwipeTab } from "@/components/SwipeTabs";

const tabs: SwipeTab[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "search", label: "Search", icon: Search },
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "messages", label: "Messages", icon: MessageCircle },
  { id: "profile", label: "Profile", icon: User },
];

function HomeScreen() { return <section style={{ padding: 16 }}>Home</section>; }
function SearchScreen() { return <section style={{ padding: 16 }}>Search</section>; }
function DashboardScreen() { return <section style={{ padding: 16 }}>Dashboard</section>; }
function MessagesScreen() { return <section style={{ padding: 16 }}>Messages</section>; }
function ProfileScreen() { return <section style={{ padding: 16 }}>Profile</section>; }

// Example only: one stable Embla slide per tab + synced <BottomTabBar>.
export function SwipeTabsExample() {
  const screens = useMemo(() => [HomeScreen, SearchScreen, DashboardScreen, MessagesScreen, ProfileScreen], []);
  const renderSlide = useCallback((_tab: SwipeTab, index: number) => {
    const Screen = screens[index];
    return <Screen />;
  }, [screens]);

  return (
    <div style={{ height: "100dvh", minHeight: 0, display: "flex", flexDirection: "column", paddingTop: "env(safe-area-inset-top)" }}>
      <SwipeTabs tabs={tabs} renderSlide={renderSlide} />
    </div>
  );
}
