"use client";

/**
 * Shared design primitives for TROOFLIX COLLABORATE.
 * Premium, cinematic, glass-first - used across the discovery, profile and
 * connections screens so the whole feature feels like one product.
 */

export function CollabMark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="4.6" cy="9.9" r="1.9" fill="currentColor" />
      <path d="M1.3 16.9c0-2.05 1.45-3.5 3.3-3.5s3.3 1.45 3.3 3.5" fill="currentColor" />
      <circle cx="19.4" cy="9.9" r="1.9" fill="currentColor" />
      <path d="M16.1 16.9c0-2.05 1.45-3.5 3.3-3.5s3.3 1.45 3.3 3.5" fill="currentColor" />
      <path d="M12 3.1v5.2M12 15.7v5.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="8.3" y="9.6" width="4.9" height="4.8" rx="1.3" fill="currentColor" />
      <path d="M13.2 11.2l2.1-1.25v5.1l-2.1-1.25z" fill="currentColor" />
    </svg>
  );
}

/** Translucent glass surface. */
export const glass =
  "border border-white/10 bg-black/30 backdrop-blur-2xl backdrop-saturate-150";

/** Small uppercase section label. */
export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={`text-[10px] font-bold uppercase tracking-[0.28em] text-white/35 ${className}`}>
      {children}
    </p>
  );
}
