"use client";
import { ChevronRight , Tag, MoreVertical , Download, Wallet , MessageCircle } from "lucide-react";

import { useEffect, useState, Suspense, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { 
  Video, CheckCircle2, MessageSquare, Eye, Star, Pencil, 
  ShoppingBag, LayoutDashboard, LayoutGrid, List, Package, Palette, Camera, Trash2, X, Radio, Inbox, Plus, Play, Lock, Shield, CreditCard, Mic, Film, Music, Image as ImageIcon, Loader2, Repeat2, BarChart3, Settings, UserCog
} from "lucide-react";

import TopBar from "@/components/TopBar";
import MobileBottomNav from "@/components/MobileBottomNav";
import VerifiedBadge from "@/components/VerifiedBadge";
import { getCachedUser, clearUserCache, getCachedVideos, getCachedProducts, invalidateVideosCache } from "@/lib/cache";
import { getThemeBackdropStyle } from "@/lib/appTheme";
import { createClient } from "@/utils/supabase/client";
import MyTrooFlixContent from "@/components/MyTrooFlixContent";
import StudioWidgets from "@/components/StudioWidgets";
import { motion, AnimatePresence, Reorder } from "framer-motion";
import { GripVertical } from "lucide-react";

import ShortPreviewFrame from "@/components/ShortPreviewFrame";

import VideoFramePicker from "@/components/VideoFramePicker";
import { CreatorDashboardContent } from "@/components/CreatorDashboardContent";
import TabSwipeViewTransition from "@/components/TabSwipeViewTransition";


const InstagramIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
);

const XIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
);



export default function CreatorDashboardPage() {
  return (
    <TabSwipeViewTransition>
      <Suspense fallback={<div className="min-h-screen bg-[#09090B] flex items-center justify-center"><div className="w-8 h-8 border-4 border-[#E53945]/30 border-t-[#E53945] rounded-full animate-spin" /></div>}>
        <CreatorDashboardContent />
      </Suspense>
    </TabSwipeViewTransition>
  );
}
