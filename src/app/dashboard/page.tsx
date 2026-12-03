"use client";

import { Suspense } from "react";
import { createClient } from "@/utils/supabase/client";
import { clearUserCache } from "@/lib/cache";
import { CreatorDashboardContent } from "@/components/CreatorDashboardContent";
import TabSwipeViewTransition from "@/components/TabSwipeViewTransition";

export default function DashboardShortcutsPage() {
  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    clearUserCache();
    window.location.href = "/";
  };

  return (
    <TabSwipeViewTransition>
      <Suspense fallback={<div className="min-h-screen bg-[#09090B] flex items-center justify-center"><div className="w-8 h-8 border-4 border-[#E53945]/30 border-t-[#E53945] rounded-full animate-spin" /></div>}>
        <CreatorDashboardContent
          forceDashboardView
          replaceChatWithLogout
          onLogout={handleLogout}
        />
      </Suspense>
    </TabSwipeViewTransition>
  );
}
