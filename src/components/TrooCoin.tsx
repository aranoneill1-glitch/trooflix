"use client";

import { useId, type SVGProps } from "react";

/**
 * TrooCoin — a single gold TrooCoin (embossed TC, gloss, reeded edge).
 * Transparent background. Size with className, e.g. <TrooCoin className="w-8 h-auto" />.
 */
export type TrooCoinProps = SVGProps<SVGSVGElement>;

export default function TrooCoin({ ...props }: TrooCoinProps) {
  const p = `tc${useId().replace(/[^a-zA-Z0-9]/g, "")}-`;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="-140 -70 280 140" width={280} height={140} role="img" aria-label="TrooCoin" {...props}>
      <title>TrooCoin</title>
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
        <pattern id={`${p}reed`} patternUnits="userSpaceOnUse" width="6" height="12"><rect width="1.7" height="12" fill="#5B3400" fillOpacity="0.35"/></pattern>
        <clipPath id={`${p}faceClip`}><ellipse rx="117" ry="49.5"/></clipPath>
        <filter id={`${p}ao`} x="-10%" y="-40%" width="120%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter>
        <filter id={`${p}blur1`} x="-15%" y="-50%" width="130%" height="200%"><feGaussianBlur stdDeviation="1"/></filter>
        <filter id={`${p}blur2`} x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="2"/></filter>
        <g id={`${p}tc`} transform="scale(0.57 0.2411) translate(-254 -256)">
          <path d="M136 186 H236 V220 H203 V326 H169 V220 H136 Z"/>
          <path d="M371.5 206.5 A70 70 0 1 0 371.5 305.5 L347.5 281.5 A36 36 0 1 1 347.5 230.5 Z"/>
        </g>
      </defs>
      {/* contact shadow */}
      <path d="M-130 26 A130 55 0 0 0 130 26" fill="none" stroke="#2E1700" strokeOpacity="0.5" strokeWidth="8" transform="translate(0 5)" filter={`url(#${p}ao)`}/>
      {/* edge + reeding */}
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
      {/* embossed TC */}
      <use href={`#${p}tc`} fill="#3E2200" opacity="0.5" transform="translate(0 7)" filter={`url(#${p}blur2)`}/>
      <use href={`#${p}tc`} fill="#9A5A00" transform="translate(0 4)"/>
      <use href={`#${p}tc`} fill="#B66E00" transform="translate(0 3)"/>
      <use href={`#${p}tc`} fill="#D18700" transform="translate(0 2)"/>
      <use href={`#${p}tc`} fill="#FFF7C8" opacity="0.9" transform="translate(0 -0.8)"/>
      <use href={`#${p}tc`} fill={`url(#${p}letters)`}/>
      {/* gloss + rim */}
      <g clipPath={`url(#${p}faceClip)`}><ellipse cx="-34" cy="-36" rx="150" ry="36" transform="rotate(-6 -34 -36)" fill={`url(#${p}gloss)`} opacity="0.5"/></g>
      <path d="M-120.8 -18.5 A128.5 54 0 0 1 -44 -50.7" fill="none" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="2.2" strokeLinecap="round" filter={`url(#${p}blur1)`}/>
    </svg>
  );
}
