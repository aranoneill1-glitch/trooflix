"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function UploadRedirectPage() {
  const router = useRouter();
  useEffect(() => { router.replace("/?compose=1"); }, [router]);
  return <div className="min-h-screen bg-black" />;
}
