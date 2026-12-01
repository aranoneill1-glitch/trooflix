"use client";

import { useId, type SVGProps } from "react";

/**
 * TrooCoinStack: three animated stacks of gold TrooCoins (9, 4 and 3 coins).
 *
 * Animation (pure CSS, no libraries):
 *   1. The coins drop in one by one and settle with a small bounce.
 *   2. A soft light band then sweeps across the top coin of each stack, on a loop.
 *   It plays when the component mounts. To replay it (for example when it scrolls
 *   into view), change the component's `key`.
 *   Users with "reduce motion" turned on in their OS get the static artwork.
 *
 * Every coin is embossed with "TC".
 *
 * Props:
 *   animated  (default true)  Set false for a still image.
 *   shadow    (default true)  Set false to remove the soft ground shadows.
 *   ...any SVG props such as className, width, height, style.
 *
 * The background is transparent. Size it with className, e.g.
 *   <TrooCoinStack className="w-80 h-auto" />
 * The coins fall in from the top edge of the SVG box, which clips them. Add
 * className="overflow-visible" if you want them to fall in from above it.
 * Gradient, filter and animation names are unique per instance, so it can be
 * rendered several times on one page without conflicts.
 */
export type TrooCoinStackProps = SVGProps<SVGSVGElement> & {
  /** Play the drop-in and shine animation. Default: true */
  animated?: boolean;
  /** Soft ground shadow under each stack. Default: true */
  shadow?: boolean;
};

export default function TrooCoinStack({ animated = true, shadow = true, ...props }: TrooCoinStackProps) {
  const p = `tcs${useId().replace(/[^a-zA-Z0-9]/g, "")}-`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 100 640 460"
      width={640}
      height={460}
      role="img"
      aria-label="Stack of TrooCoins"
      style={{ overflow: "visible" }}
      {...props}
    >
      <title>TrooCoin stack</title>
      {animated && (
      <style>{`
        /* Coins fall in from the top with gravity and settle with a bounce */
        .${p}drop { animation: ${p}drop 1.15s both; }
        @keyframes ${p}drop {
          0%   { transform: translateY(-100vh); opacity: 0; animation-timing-function: cubic-bezier(0.55, 0, 0.95, 0.45); }
          5%   { opacity: 1; }
          50%  { transform: translateY(0); animation-timing-function: cubic-bezier(0.05, 0.5, 0.45, 1); }
          64%  { transform: translateY(-14px); animation-timing-function: cubic-bezier(0.55, 0, 0.95, 0.45); }
          78%  { transform: translateY(0); animation-timing-function: cubic-bezier(0.05, 0.5, 0.45, 1); }
          86%  { transform: translateY(-4px); animation-timing-function: cubic-bezier(0.55, 0, 0.95, 0.45); }
          94%  { transform: translateY(0); }
          100% { transform: translateY(0); }
        }
        /* Squash & stretch + wobble as each coin lands */
        .${p}squash { animation: ${p}squash 1.15s both; transform-box: fill-box; transform-origin: center; }
        @keyframes ${p}squash {
          0%   { transform: scale(1); }
          48%  { transform: scale(1.05) scaleY(0.97); }
          54%  { transform: scaleX(1.12) scaleY(0.86); }
          66%  { transform: scaleX(0.94) scaleY(1.08); }
          78%  { transform: scaleX(1.04) scaleY(0.98); }
          88%  { transform: scaleX(0.99) scaleY(1.01); }
          100% { transform: scale(1); }
        }
        /* Ground shadows fade in underneath */
        .${p}fade { animation: ${p}fade 0.8s ease-out both; }
        @keyframes ${p}fade { from { opacity: 0; } }
        /* A soft light band sweeps across each top coin, then pauses */
        .${p}shine { animation: ${p}shine 5s linear infinite both; }
        @keyframes ${p}shine {
          0%   { transform: translateX(-190px) skewX(-25deg); opacity: 0; }
          8%   { opacity: 1; }
          26%  { transform: translateX(190px) skewX(-25deg); opacity: 1; }
          30%  { opacity: 0; }
          100% { transform: translateX(190px) skewX(-25deg); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .${p}drop, .${p}fade, .${p}shine, .${p}squash { animation: none; }
        }
      `}</style>
    )}
      <defs>
        {/* Cylinder edge: dark amber ends, bright specular band on the left third */}
        <linearGradient id={`${p}edge`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8A4F00"/>
          <stop offset="0.1" stopColor="#D68A00"/>
          <stop offset="0.28" stopColor="#FFE672"/>
          <stop offset="0.45" stopColor="#FFC21F"/>
          <stop offset="0.72" stopColor="#D98F00"/>
          <stop offset="0.9" stopColor="#A66000"/>
          <stop offset="1" stopColor="#6F3F00"/>
        </linearGradient>

        {/* Top face: outer rim, inner bevel, face */}
        <linearGradient id={`${p}rim`} x1="0.12" y1="0.05" x2="0.88" y2="0.95">
          <stop offset="0" stopColor="#FFF7B8"/>
          <stop offset="0.22" stopColor="#FFD43B"/>
          <stop offset="0.5" stopColor="#E39A00"/>
          <stop offset="0.75" stopColor="#9C5E00"/>
          <stop offset="1" stopColor="#FFD84F"/>
        </linearGradient>
        <linearGradient id={`${p}bevel`} x1="0.12" y1="0.05" x2="0.88" y2="0.95">
          <stop offset="0" stopColor="#8F5600"/>
          <stop offset="0.5" stopColor="#D99200"/>
          <stop offset="1" stopColor="#FFEB94"/>
        </linearGradient>
        <radialGradient id={`${p}face`} cx="0.38" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#FFE15C"/>
          <stop offset="0.55" stopColor="#F4B20E"/>
          <stop offset="1" stopColor="#C98300"/>
        </radialGradient>

        {/* Lettering + gloss + moving shine */}
        <linearGradient id={`${p}letters`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFCD6"/>
          <stop offset="0.4" stopColor="#FFE568"/>
          <stop offset="0.8" stopColor="#F8B800"/>
          <stop offset="1" stopColor="#E29A00"/>
        </linearGradient>
        <linearGradient id={`${p}gloss`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.65"/>
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0"/>
        </linearGradient>
        <linearGradient id={`${p}shineGrad`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0"/>
          <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.6"/>
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0"/>
        </linearGradient>

        {/* Milled (reeded) edge */}
        <pattern id={`${p}reed`} patternUnits="userSpaceOnUse" width="6" height="12">
          <rect width="1.7" height="12" fill="#5B3400" fillOpacity="0.35"/>
        </pattern>

        <clipPath id={`${p}faceClip`}><ellipse rx="117" ry="49.5"/></clipPath>

        <filter id={`${p}ao`} x="-10%" y="-40%" width="120%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter>
        <filter id={`${p}blur1`} x="-15%" y="-50%" width="130%" height="200%"><feGaussianBlur stdDeviation="1"/></filter>
        <filter id={`${p}blur2`} x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="2"/></filter>
        <filter id={`${p}shadow`} x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>

        {/* "TC" letterforms, centred on the origin and squashed to the coin's viewing angle */}
        <g id={`${p}tc`} transform="scale(0.57 0.2411) translate(-254 -256)">
          <path d="M136 186 H236 V220 H203 V326 H169 V220 H136 Z"/>
          <path d="M371.5 206.5 A70 70 0 1 0 371.5 305.5 L347.5 281.5 A36 36 0 1 1 347.5 230.5 Z"/>
        </g>

        {/* One coin, origin = centre of its top face. Embossed "TC". */}
        <g id={`${p}coin`}>
          {/* contact shadow cast onto whatever sits below */}
          <path d="M-130 26 A130 55 0 0 0 130 26" fill="none" stroke="#2E1700" strokeOpacity="0.5"
                strokeWidth="8" transform="translate(0 5)" filter={`url(#${p}ao)`}/>
          {/* edge body + reeding */}
          <path d="M-130 0 V26 A130 55 0 0 0 130 26 V0 Z" fill={`url(#${p}edge)`}/>
          <path d="M-130 0 V26 A130 55 0 0 0 130 26 V0 Z" fill={`url(#${p}reed)`}/>
          <path d="M-128 24.5 A128 53.5 0 0 0 128 24.5" fill="none" stroke="#FFF0A0" strokeOpacity="0.5" strokeWidth="1.4"/>
          <path d="M-130 26 A130 55 0 0 0 130 26" fill="none" stroke="#6B3C00" strokeOpacity="0.55" strokeWidth="1.2"/>
          {/* top face */}
          <ellipse rx="130" ry="55" fill={`url(#${p}rim)`}/>
          <ellipse rx="121" ry="51.2" fill={`url(#${p}bevel)`}/>
          <ellipse rx="117" ry="49.5" fill={`url(#${p}face)`}/>
          <ellipse rx="110" ry="46.5" fill="none" stroke="#7A4A00" strokeOpacity="0.35" strokeWidth="1.2"/>
          <ellipse rx="108.5" ry="45.9" fill="none" stroke="#FFEFA0" strokeOpacity="0.55" strokeWidth="1"/>
          {/* embossed TC on EVERY coin */}
          <use href={`#${p}tc`} fill="#3E2200" opacity="0.5" transform="translate(0 7)" filter={`url(#${p}blur2)`}/>
          <use href={`#${p}tc`} fill="#9A5A00" transform="translate(0 4)"/>
          <use href={`#${p}tc`} fill="#B66E00" transform="translate(0 3)"/>
          <use href={`#${p}tc`} fill="#D18700" transform="translate(0 2)"/>
          <use href={`#${p}tc`} fill="#FFF7C8" opacity="0.9" transform="translate(0 -0.8)"/>
          <use href={`#${p}tc`} fill={`url(#${p}letters)`}/>
        </g>

        {/* The coin on top of a stack: adds gloss and a rim highlight (TC comes from the coin itself) */}
        <g id={`${p}coinTop`}>
          <use href={`#${p}coin`}/>
          <g clipPath={`url(#${p}faceClip)`}>
            <ellipse cx="-34" cy="-36" rx="150" ry="36" transform="rotate(-6 -34 -36)" fill={`url(#${p}gloss)`} opacity="0.5"/>
          </g>
          <path d="M-120.8 -18.5 A128.5 54 0 0 1 -44 -50.7" fill="none" stroke="#FFFFFF" strokeOpacity="0.85"
                strokeWidth="2.2" strokeLinecap="round" filter={`url(#${p}blur1)`}/>
        </g>
      </defs>

      {/* Ground shadows */}
      {shadow && (
        <>
        <ellipse className={`${p}fade`} cx="320" cy="458" rx="165" ry="60" fill="#000" opacity="0.38" filter={`url(#${p}shadow)`}/>
        <ellipse className={`${p}fade`} cx="140" cy="496" rx="160" ry="58" fill="#000" opacity="0.38" filter={`url(#${p}shadow)`}/>
        <ellipse className={`${p}fade`} cx="500" cy="486" rx="160" ry="58" fill="#000" opacity="0.38" filter={`url(#${p}shadow)`}/>
        </>
      )}


      {/* Main stack: 9 coins (bottom to top) */}
      <g className={`src/components/TrooCoinStack.tsxdrop`} style={{ animationDelay: "0s" }}><g transform="translate(317 424)"><g className={`src/components/TrooCoinStack.tsxsquash`} style={{ animationDelay: "0s" }}><use href={`#src/components/TrooCoinStack.tsxcoin`}/></g></g></g>
      <g className={`src/components/TrooCoinStack.tsxdrop`} style={{ animationDelay: "0.07s" }}><g transform="translate(325 398)"><g className={`src/components/TrooCoinStack.tsxsquash`} style={{ animationDelay: "0.07s" }}><use href={`#src/components/TrooCoinStack.tsxcoin`}/></g></g></g>
      <g className={`src/components/TrooCoinStack.tsxdrop`} style={{ animationDelay: "0.14s" }}><g transform="translate(315 372)"><g className={`src/components/TrooCoinStack.tsxsquash`} style={{ animationDelay: "0.14s" }}><use href={`#src/components/TrooCoinStack.tsxcoin`}/></g></g></g>
      <g className={`src/components/TrooCoinStack.tsxdrop`} style={{ animationDelay: "0.21s" }}><g transform="translate(324 346)"><g className={`src/components/TrooCoinStack.tsxsquash`} style={{ animationDelay: "0.21s" }}><use href={`#src/components/TrooCoinStack.tsxcoin`}/></g></g></g>
      <g className={`src/components/TrooCoinStack.tsxdrop`} style={{ animationDelay: "0.28s" }}><g transform="translate(314 320)"><g className={`src/components/TrooCoinStack.tsxsquash`} style={{ animationDelay: "0.28s" }}><use href={`#src/components/TrooCoinStack.tsxcoin`}/></g></g></g>
      <g className={`src/components/TrooCoinStack.tsxdrop`} style={{ animationDelay: "0.35s" }}><g transform="translate(325 294)"><g className={`src/components/TrooCoinStack.tsxsquash`} style={{ animationDelay: "0.35s" }}><use href={`#src/components/TrooCoinStack.tsxcoin`}/></g></g></g>
      <g className={`src/components/TrooCoinStack.tsxdrop`} style={{ animationDelay: "0.42s" }}><g transform="translate(316 268)"><g className={`src/components/TrooCoinStack.tsxsquash`} style={{ animationDelay: "0.42s" }}><use href={`#src/components/TrooCoinStack.tsxcoin`}/></g></g></g>
      <g className={`src/components/TrooCoinStack.tsxdrop`} style={{ animationDelay: "0.49s" }}><g transform="translate(323 242)"><g className={`src/components/TrooCoinStack.tsxsquash`} style={{ animationDelay: "0.49s" }}><use href={`#src/components/TrooCoinStack.tsxcoin`}/></g></g></g>
      <g className={`src/components/TrooCoinStack.tsxdrop`} style={{ animationDelay: "0.56s" }}><g transform="translate(320 216)"><g className={`src/components/TrooCoinStack.tsxsquash`} style={{ animationDelay: "0.56s" }}><use href={`#src/components/TrooCoinStack.tsxcoinTop`}/></g></g></g>
      <g transform="translate(320 216)"><g clipPath={`url(#${p}faceClip)`}><rect className={`${p}shine`} opacity="0" x="-30" y="-60" width="46" height="120" fill={`url(#${p}shineGrad)`} style={{ animationDelay: "2.4s" }}/></g></g>

      {/* Left stack: 4 coins, in front */}
      <g className={`src/components/TrooCoinStack.tsxdrop`} style={{ animationDelay: "0.18s" }}><g transform="translate(137 464)"><g className={`src/components/TrooCoinStack.tsxsquash`} style={{ animationDelay: "0.18s" }}><use href={`#src/components/TrooCoinStack.tsxcoin`}/></g></g></g>
      <g className={`src/components/TrooCoinStack.tsxdrop`} style={{ animationDelay: "0.25s" }}><g transform="translate(145 438)"><g className={`src/components/TrooCoinStack.tsxsquash`} style={{ animationDelay: "0.25s" }}><use href={`#src/components/TrooCoinStack.tsxcoin`}/></g></g></g>
      <g className={`src/components/TrooCoinStack.tsxdrop`} style={{ animationDelay: "0.32s" }}><g transform="translate(136 412)"><g className={`src/components/TrooCoinStack.tsxsquash`} style={{ animationDelay: "0.32s" }}><use href={`#src/components/TrooCoinStack.tsxcoin`}/></g></g></g>
      <g className={`src/components/TrooCoinStack.tsxdrop`} style={{ animationDelay: "0.39s" }}><g transform="translate(140 386)"><g className={`src/components/TrooCoinStack.tsxsquash`} style={{ animationDelay: "0.39s" }}><use href={`#src/components/TrooCoinStack.tsxcoinTop`}/></g></g></g>
      <g transform="translate(140 386)"><g clipPath={`url(#${p}faceClip)`}><rect className={`${p}shine`} opacity="0" x="-30" y="-60" width="46" height="120" fill={`url(#${p}shineGrad)`} style={{ animationDelay: "3s" }}/></g></g>

      {/* Right stack: 3 coins, in front */}
      <g className={`src/components/TrooCoinStack.tsxdrop`} style={{ animationDelay: "0.3s" }}><g transform="translate(504 454)"><g className={`src/components/TrooCoinStack.tsxsquash`} style={{ animationDelay: "0.3s" }}><use href={`#src/components/TrooCoinStack.tsxcoin`}/></g></g></g>
      <g className={`src/components/TrooCoinStack.tsxdrop`} style={{ animationDelay: "0.37s" }}><g transform="translate(495 428)"><g className={`src/components/TrooCoinStack.tsxsquash`} style={{ animationDelay: "0.37s" }}><use href={`#src/components/TrooCoinStack.tsxcoin`}/></g></g></g>
      <g className={`src/components/TrooCoinStack.tsxdrop`} style={{ animationDelay: "0.44s" }}><g transform="translate(500 402)"><g className={`src/components/TrooCoinStack.tsxsquash`} style={{ animationDelay: "0.44s" }}><use href={`#src/components/TrooCoinStack.tsxcoinTop`}/></g></g></g>
      <g transform="translate(500 402)"><g clipPath={`url(#${p}faceClip)`}><rect className={`${p}shine`} opacity="0" x="-30" y="-60" width="46" height="120" fill={`url(#${p}shineGrad)`} style={{ animationDelay: "3.8s" }}/></g></g>
    </svg>
  );
}
