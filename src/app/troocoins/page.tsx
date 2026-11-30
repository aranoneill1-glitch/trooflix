"use client";

import TopBar from "@/components/TopBar";
import MobileBottomNav from "@/components/MobileBottomNav";
import TrooCoinsContent from "@/components/TrooCoinsContent";

export default function TrooCoinsPage() {
  return (
    <main className="min-h-screen bg-[#09090B] text-white pb-28 font-sans selection:bg-[#E53945]/30 overflow-x-hidden">
      <TopBar />
      <TrooCoinsContent />
      <MobileBottomNav />
    </main>
  );
}
