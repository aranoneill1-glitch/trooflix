"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function PodcastVideoRedirect() {
  const params = useParams();
  const router = useRouter();
  const videoId = String(params?.videoId || "").trim();

  useEffect(() => {
    if (!videoId) {
      router.replace("/search");
      return;
    }
    router.replace(`/feed?reel=${encodeURIComponent(videoId)}&muted=0&playing=1`);
  }, [router, videoId]);

  return (
    <main className="min-h-screen bg-black flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-[#E53945]/30 border-t-[#E53945] rounded-full animate-spin" />
    </main>
  );
}
