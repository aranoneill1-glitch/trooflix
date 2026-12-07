import TipModal from "@/components/TipModal";
import PushNotificationManager from "@/components/PushNotificationManager";
import GlobalIncomingCall from "@/components/GlobalIncomingCall";
import GlobalLiveInvite from "@/components/GlobalLiveInvite";
import TrooflixAssistant from "@/components/TrooflixAssistant";
import UnlockCreatorToolsPopup from "@/components/UnlockCreatorToolsPopup";
import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import TVNavigation from "@/components/TVNavigation";
import { SearchProvider } from "@/context/SearchContext";
import CacheWarmer from "@/components/CacheWarmer";
import DesktopShell from "@/components/DesktopShell";
import PWAInstallPopup from "@/components/PWAInstallPopup"; // <-- Import
import AppThemeProvider from "@/components/AppThemeProvider";
import { Toaster } from "sonner";
import { DEFAULT_BACKDROP_COLOR, DEFAULT_BACKDROP_IMAGE } from "@/lib/appTheme";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Trooflix",
  description: "Documentaries, films, and podcasts. Uncensored.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: ["/apple-touch-icon.png"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black",
    title: "Trooflix",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#070709",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-app-theme="default">
      <head>
        <link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png" />
        <link rel="icon" href="/icon-192.png" sizes="192x192" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />
        {/* Paint the default backdrop immediately - never flash black. */}
        <link rel="preload" as="image" href={DEFAULT_BACKDROP_IMAGE} />
        <style
          dangerouslySetInnerHTML={{
            __html: `html[data-app-theme="default"]{background:${DEFAULT_BACKDROP_COLOR} url("${DEFAULT_BACKDROP_IMAGE}") center top/cover no-repeat}`,
          }}
        />
        
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                function applyTVViewport() {
                  if (window.Capacitor && window.Capacitor.getPlatform() === 'android') {
                    var meta = document.querySelector('meta[name="viewport"]');
                    if (meta) {
                      meta.setAttribute('content', 'width=1920, initial-scale=1, maximum-scale=1, user-scalable=no');
                    }
                  }
                }
                applyTVViewport();
                document.addEventListener('DOMContentLoaded', applyTVViewport);
                setTimeout(applyTVViewport, 100);
              })();
            `,
          }}
        />
      </head>
      <PushNotificationManager />
      <body className={`${geist.className} antialiased`}>
        
        <GlobalIncomingCall />
        <GlobalLiveInvite />
        <TipModal />
        <UnlockCreatorToolsPopup />
        <Toaster theme="dark" position="bottom-right" toastOptions={{ style: { background: "#141419", border: "1px solid rgba(255,255,255,0.1)", color: "#fff" } }} />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                // Block iOS Safari pinch-zoom via gesture events
                ['gesturestart', 'gesturechange', 'gestureend'].forEach(function(evt) {
                  document.addEventListener(evt, function(e) { e.preventDefault(); }, { passive: false });
                });
                // Block double-tap zoom
                var lastTouch = 0;
                document.addEventListener('touchend', function(e) {
                  var now = Date.now();
                  if (now - lastTouch <= 300) { e.preventDefault(); }
                  lastTouch = now;
                }, { passive: false });
                // Register PWA service worker
                if ('serviceWorker' in navigator) {
                  window.addEventListener('load', function() {
                    navigator.serviceWorker.register('/sw.js').catch(function (err) {
                      console.warn('SW registration failed: ', err);
                    });
                  });
                }
              })();
            `,
          }}
        />
        <SearchProvider>
          <AppThemeProvider />
          <CacheWarmer />
          <TVNavigation />
          <DesktopShell />
          <div className="tf-content w-full min-h-screen lg:pl-[248px]">
            {children}
          </div>
          <TrooflixAssistant />
          <PWAInstallPopup /> {/* <-- ADDED HERE */}
        </SearchProvider>
      </body>
    </html>
  );
}
