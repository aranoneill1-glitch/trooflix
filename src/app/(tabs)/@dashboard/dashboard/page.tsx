"use client";

import { Suspense } from "react";
import { createClient } from "@/utils/supabase/client";
import { clearUserCache } from "@/lib/cache";
import { CreatorDashboardContent } from "@/components/CreatorDashboardContent";
import TopBar from "@/components/TopBar";

export default function DashboardShortcutsPage() {
  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    clearUserCache();
    window.location.href = "/";
  };

  return (
    
      <Suspense fallback={<div className="min-h-screen bg-[#09090B] flex items-center justify-center"><div className="w-8 h-8 border-4 border-[#E53945]/30 border-t-[#E53945] rounded-full animate-spin" /></div>}>
        <TopBar />
        <CreatorDashboardContent
          hideChrome
          forceDashboardView
          replaceChatWithLogout
          onLogout={handleLogout}
        />
      </Suspense>
    
  );
}
