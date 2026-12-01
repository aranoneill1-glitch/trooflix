"use client";

import { useId, type SVGProps } from "react";

/**
 * TrooCoinStack — premium "coin pile showcase".
 *
 * A naturally scattered pile of gold TrooCoins (overlapping, slightly rotated,
 * varied sizes) with soft glow, ground shadow, subtle reflection, embossed "TC",
 * a gentle staggered drop-in, a soft shine sweep, and a calm idle float.
 * Not rigid forced towers. Transparent background. Unique per-instance ids.
 * Respects `prefers-reduced-motion`. Pure CSS, no libraries.
 *
 * Props: animated (default true), shadow (default true), + any SVG props.
 *   <TrooCoinStack className="w-32 h-auto" />
 */
export type TrooCoinStackProps = SVGProps<SVGSVGElement> & {
  animated?: boolean;
  shadow?: boolean;
};

export default function TrooCoinStack({ animated = true, shadow = true, ...props }: TrooCoinStackProps) {
  const p = `tcs${useId().replace(/[^a-zA-Z0-9]/g, "")}-`;

  // naturally scattered pile (bottom -> top), not forced equal towers
  const PILE: Array<{ x: number; y: number; r?: number; s?: number; top?: boolean }> = [
    { x: 150, y: 300, r: -8, s: 1.0 },
    { x: 250, y: 322, r: 6, s: 0.96 },
    { x: 350, y: 300, r: -4, s: 1.04 },
    { x: 445, y: 318, r: 9, s: 0.92 },
    { x: 196, y: 244, r: 4, s: 0.98 },
    { x: 300, y: 252, r: -7, s: 1.06 },
    { x: 404, y: 246, r: 5, s: 0.94 },
    { x: 248, y: 196, r: -3, s: 1.0 },
    { x: 350, y: 190, r: 6, s: 0.98 },
    { x: 300, y: 140, r: -4, s: 1.05, top: true },
  ];

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 600 420"
      width={600}
      height={420}
      role="img"
      aria-label="Pile of TrooCoins"
      style={{ overflow: "visible" }}
      {...props}
    >
      <title>TrooCoin pile</title>
      {animated && (
      <style>{`
        .${p}coin-in { animation: ${p}in 1.2s both; }
        @keyframes ${p}in {
          0%   { transform: translateY(-46px) scale(0.9); opacity: 0; }
          55%  { opacity: 1; }
          78%  { transform: translateY(4px) scale(1.02); }
          100% { transform: translateY(0) scale(1); }
        }
        .${p}idle { animation: ${p}idle 6s ease-in-out infinite; transform-origin: center; }
        @keyframes ${p}idle { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        .${p}fade { animation: ${p}fade 0.9s ease-out both; }
        @keyframes ${p}fade { from { opacity: 0; } }
        .${p}shine { animation: ${p}shine 5.5s linear infinite both; }
        @keyframes ${p}shine {
          0%   { transform: translateX(-190px) skewX(-25deg); opacity: 0; }
          10%  { opacity: 1; }
          28%  { transform: translateX(190px) skewX(-25deg); opacity: 1; }
          32%  { opacity: 0; }
          100% { transform: translateX(190px) skewX(-25deg); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .${p}coin-in, .${p}idle, .${p}fade, .${p}shine { animation: none; }
        }
      `}</style>
    )}
      <defs>
        <linearGradient id={`${p}edge`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8A4F00"/><stop offset="0.1" stopColor="#D68A00"/>
          <stop offset="0.28" stopColor="#FFE672"/><stop offset="0.45" stopColor="#FFC21F"/>
          <stop offset="0.72" stopColor="#D98F00"/><stop offset="0.9" stopColor="#A66000"/><stop offset="1" stopColor="#6F3F00"/>
        </linearGradient>
        <linearGradient id={`${p}rim`} x1="0.12" y1="0.05" x2="0.88" y2="0.95">
          <stop offset="0" stopColor="#FFF7B8"/><stop offset="0.22" stopColor="#FFD43B"/>
          <stop offset="0.5" stopColor="#E39A00"/><stop offset="0.75" stopColor="#9C5E00"/><stop offset="1" stopColor="#FFD84F"/>
        </linearGradient>
        <linearGradient id={`${p}bevel`} x1="0.12" y1="0.05" x2="0.88" y2="0.95">
          <stop offset="0" stopColor="#8F5600"/><stop offset="0.5" stopColor="#D99200"/><stop offset="1" stopColor="#FFEB94"/>
        </linearGradient>
        <radialGradient id={`${p}face`} cx="0.38" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#FFE15C"/><stop offset="0.55" stopColor="#F4B20E"/><stop offset="1" stopColor="#C98300"/>
        </radialGradient>
        <linearGradient id={`${p}letters`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFCD6"/><stop offset="0.4" stopColor="#FFE568"/><stop offset="0.8" stopColor="#F8B800"/><stop offset="1" stopColor="#E29A00"/>
        </linearGradient>
        <linearGradient id={`${p}gloss`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.65"/><stop offset="1" stopColor="#FFFFFF" stopOpacity="0"/>
        </linearGradient>
        <linearGradient id={`${p}shineGrad`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0"/><stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.55"/><stop offset="1" stopColor="#FFFFFF" stopOpacity="0"/>
        </linearGradient>
        <radialGradient id={`${p}glow`} cx="50%" cy="55%" r="55%">
          <stop offset="0" stopColor="#F5C518" stopOpacity="0.35"/><stop offset="60%" stopColor="#F5C518" stopOpacity="0.08"/><stop offset="100%" stopColor="#F5C518" stopOpacity="0"/>
        </radialGradient>
        <pattern id={`${p}reed`} patternUnits="userSpaceOnUse" width="6" height="12"><rect width="1.7" height="12" fill="#5B3400" fillOpacity="0.35"/></pattern>
        <clipPath id={`${p}faceClip`}><ellipse rx="117" ry="49.5"/></clipPath>
        <filter id={`${p}ao`} x="-10%" y="-40%" width="120%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter>
        <filter id={`${p}blur1`} x="-15%" y="-50%" width="130%" height="200%"><feGaussianBlur stdDeviation="1"/></filter>
        <filter id={`${p}blur2`} x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="2"/></filter>
        <filter id={`${p}shadow`} x="-30%" y="-40%" width="160%" height="200%"><feGaussianBlur stdDeviation="11"/></filter>

        <g id={`${p}tc`} transform="scale(0.57 0.2411) translate(-254 -256)">
          <path d="M136 186 H236 V220 H203 V326 H169 V220 H136 Z"/>
          <path d="M371.5 206.5 A70 70 0 1 0 371.5 305.5 L347.5 281.5 A36 36 0 1 1 347.5 230.5 Z"/>
        </g>

        {/* One coin, embossed TC, origin = centre of top face */}
        <g id={`${p}coin`}>
          <path d="M-130 26 A130 55 0 0 0 130 26" fill="none" stroke="#2E1700" strokeOpacity="0.5" strokeWidth="8" transform="translate(0 5)" filter={`url(#${p}ao)`}/>
          <path d="M-130 0 V26 A130 55 0 0 0 130 26 V0 Z" fill={`url(#${p}edge)`}/>
          <path d="M-130 0 V26 A130 55 0 0 0 130 26 V0 Z" fill={`url(#${p}reed)`}/>
          <path d="M-128 24.5 A128 53.5 0 0 0 128 24.5" fill="none" stroke="#FFF0A0" strokeOpacity="0.5" strokeWidth="1.4"/>
          <path d="M-130 26 A130 55 0 0 0 130 26" fill="none" stroke="#6B3C00" strokeOpacity="0.55" strokeWidth="1.2"/>
          <ellipse rx="130" ry="55" fill={`url(#${p}rim)`}/>
          <ellipse rx="121" ry="51.2" fill={`url(#${p}bevel)`}/>
          <ellipse rx="117" ry="49.5" fill={`url(#${p}face)`}/>
          <ellipse rx="110" ry="46.5" fill="none" stroke="#7A4A00" strokeOpacity="0.35" strokeWidth="1.2"/>
          <ellipse rx="108.5" ry="45.9" fill="none" stroke="#FFEFA0" strokeOpacity="0.55" strokeWidth="1"/>
          <use href={`#${p}tc`} fill="#3E2200" opacity="0.5" transform="translate(0 7)" filter={`url(#${p}blur2)`}/>
          <use href={`#${p}tc`} fill="#9A5A00" transform="translate(0 4)"/>
          <use href={`#${p}tc`} fill="#B66E00" transform="translate(0 3)"/>
          <use href={`#${p}tc`} fill="#D18700" transform="translate(0 2)"/>
          <use href={`#${p}tc`} fill="#FFF7C8" opacity="0.9" transform="translate(0 -0.8)"/>
          <use href={`#${p}tc`} fill={`url(#${p}letters)`}/>
        </g>
        <g id={`${p}coinTop`}>
          <use href={`#${p}coin`}/>
          <g clipPath={`url(#${p}faceClip)`}><ellipse cx="-34" cy="-36" rx="150" ry="36" transform="rotate(-6 -34 -36)" fill={`url(#${p}gloss)`} opacity="0.5"/></g>
          <path d="M-120.8 -18.5 A128.5 54 0 0 1 -44 -50.7" fill="none" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="2.2" strokeLinecap="round" filter={`url(#${p}blur1)`}/>
        </g>
      </defs>

      {/* soft accent glow */}
      <ellipse cx="300" cy="250" rx="300" ry="200" fill={`url(#${p}glow)`}/>

      {/* ground shadow + subtle reflection */}
      {shadow && (
        <>
          <ellipse className={`${p}fade`} cx="300" cy="348" rx="250" ry="44" fill="#000" opacity="0.42" filter={`url(#${p}shadow)`}/>
          <g transform="translate(0 470) scale(1 -0.5)" opacity="0.14" style={{ filter: `url(#${p}blur2)` }}>
            {PILE.slice(0, 8).map((c, i) => (
              <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r || 0}) scale(${c.s || 1})`}><use href={`#${p}coin`}/></g>
            ))}
          </g>
        </>
      )}

      {/* naturally scattered pile with calm idle + shine */}
      <g className={animated ? `${p}idle` : undefined}>
        {PILE.map((c, i) => (
          <g key={i} className={animated ? `${p}coin-in` : undefined} style={animated ? { animationDelay: `${i * 0.07}s` } : undefined}>
            <g transform={`translate(${c.x} ${c.y}) rotate(${c.r || 0}) scale(${c.s || 1})`}>
              <use href={c.top ? `#${p}coinTop` : `#${p}coin`}/>
            </g>
          </g>
        ))}
        {PILE.filter((c) => c.top).map((c, i) => (
          <g key={`s${i}`} transform={`translate(${c.x} ${c.y}) rotate(${c.r || 0}) scale(${c.s || 1})`}>
            <g clipPath={`url(#${p}faceClip)`}><rect className={animated ? `${p}shine` : undefined} opacity="0" x="-30" y="-60" width="46" height="120" fill={`url(#${p}shineGrad)`} style={animated ? { animationDelay: `${2.4 + i * 0.4}s` } : undefined}/></g>
          </g>
        ))}
      </g>
    </svg>
  );
}
