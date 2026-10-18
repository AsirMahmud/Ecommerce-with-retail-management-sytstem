"use client";

import React from 'react';

interface TorongoIconProps {
  className?: string;
  variant?: 'brand' | 'glow' | 'white' | 'dark' | 'animated' | 'mono';
  size?: number | string;
}

/**
 * Proprietary TorongoX Brand Emblem SVG
 * Mathematically traced from the authentic torongoX energy mark.
 * Features the signature electric lightning chevron "X" with dual facets:
 * - Left facet: Deep Forest Emerald (#024729) or dark-adaptive emerald
 * - Right facet: High-voltage Spring/Lime Gradient (#8ce844 -> #00cb62)
 * - Negative space: Dynamic electric lightning core
 */
export function TorongoIcon({
  className = "h-4 w-4",
  variant = 'brand',
  size,
}: TorongoIconProps) {
  const idPrefix = React.useId().replace(/:/g, '');

  const rightGradId = `torongo-right-grad-${idPrefix}`;
  const leftGradId = `torongo-left-grad-${idPrefix}`;
  const glowFilterId = `torongo-glow-${idPrefix}`;

  // Left & Right SVG paths based on the vector coordinates
  const leftPath = "M 17 0 L 76 0 L 103 36 L 74 82 L 101 82 L 58 155 L 6 155 L 64 65 Z";
  const rightPath = "M 146 0 L 204 0 L 155 75 L 211 155 L 153 155 L 122 108 L 68 155 L 141 66 L 105 66 Z";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 218 160"
      fill="none"
      className={`inline-block shrink-0 transition-transform ${className}`}
      style={size ? { width: size, height: size } : undefined}
    >
      <defs>
        {/* Right Facet: Electric Spring Lime Gradient */}
        <linearGradient id={rightGradId} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#9df542" />
          <stop offset="45%" stopColor="#22e55e" />
          <stop offset="100%" stopColor="#05c966" />
        </linearGradient>

        {/* Left Facet: Deep Emerald Gradient with dark-mode responsiveness */}
        <linearGradient id={leftGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#045633" />
          <stop offset="60%" stopColor="#023b23" />
          <stop offset="100%" stopColor="#012b1a" />
        </linearGradient>

        {/* Dynamic Glow Filter for High-Voltage State */}
        <filter id={glowFilterId} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#22e55e" floodOpacity="0.45" />
        </filter>
      </defs>

      {/* When Glowing or Animated */}
      {variant === 'glow' && (
        <g filter={`url(#${glowFilterId})`}>
          <path d={leftPath} fill="url(#torongoLeftGradDark)" className="dark:fill-[#10b981]" />
          <path d={rightPath} fill={`url(#${rightGradId})`} />
        </g>
      )}

      {/* Monochromatic (uses currentColor) */}
      {variant === 'mono' ? (
        <g fill="currentColor">
          <path d={leftPath} opacity="0.65" />
          <path d={rightPath} opacity="1" />
        </g>
      ) : variant === 'white' ? (
        <g fill="#ffffff">
          <path d={leftPath} opacity="0.75" />
          <path d={rightPath} opacity="1" />
        </g>
      ) : (
        /* Authentic Full-Fidelity TorongoX Brand Mark */
        <g className={variant === 'animated' ? 'animate-pulse' : undefined}>
          {/* Left Dark Emerald Facet (with dark mode adaptive brightness) */}
          <path
            d={leftPath}
            fill={`url(#${leftGradId})`}
            className="transition-colors dark:brightness-125"
          />
          {/* Right Electric Lime Facet */}
          <path
            d={rightPath}
            fill={`url(#${rightGradId})`}
          />
        </g>
      )}
    </svg>
  );
}

/**
 * Studio-Grade Torongo AI Avatar Badge
 * Featuring layered glassmorphism, iridescent specular rim light,
 * and the glowing Torongo mark.
 */
interface TorongoAvatarProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isThinking?: boolean;
  className?: string;
}

export function TorongoAvatar({
  size = 'md',
  isThinking = false,
  className = '',
}: TorongoAvatarProps) {
  const sizeMap = {
    sm: {
      wrapper: 'h-7 w-7 rounded-xl',
      icon: 'h-3.5 w-3.5',
      indicator: 'h-1.5 w-1.5 -top-0.5 -right-0.5',
    },
    md: {
      wrapper: 'h-8 w-8 rounded-xl',
      icon: 'h-4 w-4',
      indicator: 'h-2 w-2 -top-0.5 -right-0.5',
    },
    lg: {
      wrapper: 'h-10 w-10 rounded-2xl',
      icon: 'h-5 w-5',
      indicator: 'h-2 w-2 -top-0.5 -right-0.5',
    },
    xl: {
      wrapper: 'h-14 w-14 rounded-2xl',
      icon: 'h-7 w-7',
      indicator: 'h-2.5 w-2.5 -top-1 -right-1',
    },
  };

  const current = sizeMap[size];

  return (
    <div
      className={`relative flex items-center justify-center shrink-0 transition-transform ${current.wrapper} ${
        isThinking
          ? 'bg-gradient-to-tr from-emerald-950 via-zinc-900 to-emerald-900 border border-emerald-400/40 shadow-lg shadow-emerald-500/20'
          : 'bg-gradient-to-tr from-[#022818] via-[#053823] to-[#0a4d31] dark:from-[#031c12] dark:via-[#04281a] dark:to-[#073d27] border border-emerald-500/30 dark:border-emerald-400/20 shadow-md shadow-emerald-950/20'
      } ${className}`}
    >
      {/* Specular Inner Glare */}
      <div className="absolute inset-0 rounded-[inherit] bg-gradient-to-b from-white/20 via-transparent to-transparent pointer-events-none" />

      {/* Subtle Ambient Radial Glow */}
      <div className="absolute inset-0 rounded-[inherit] bg-radial from-emerald-400/15 via-transparent to-transparent pointer-events-none" />

      {/* Torongo Brand Mark */}
      <TorongoIcon
        className={`${current.icon} relative z-10 ${isThinking ? 'animate-pulse' : ''}`}
        variant="brand"
      />

      {/* Live Operational Indicator */}
      <span
        className={`absolute rounded-full ring-2 ring-white dark:ring-zinc-950 ${current.indicator} ${
          isThinking
            ? 'bg-emerald-400 animate-ping'
            : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
        }`}
      />
    </div>
  );
}

/**
 * Animated Torongo Neural Wave (Bengali "Torongo" = Wave)
 * High-tech frequency bars that visualize live reasoning or audio activity.
 */
export function TorongoWave({
  className = "h-3.5",
  active = true,
}: {
  className?: string;
  active?: boolean;
}) {
  return (
    <div className={`inline-flex items-center gap-[2.5px] ${className}`}>
      <span
        className={`w-[2.5px] rounded-full bg-emerald-500 transition-all ${
          active ? 'h-3 animate-[pulse_0.9s_ease-in-out_infinite]' : 'h-1.5 opacity-40'
        }`}
      />
      <span
        className={`w-[2.5px] rounded-full bg-emerald-400 transition-all ${
          active ? 'h-4 animate-[pulse_0.7s_ease-in-out_infinite_0.15s]' : 'h-2 opacity-50'
        }`}
      />
      <span
        className={`w-[2.5px] rounded-full bg-lime-400 transition-all ${
          active ? 'h-2.5 animate-[pulse_0.8s_ease-in-out_infinite_0.3s]' : 'h-1.5 opacity-40'
        }`}
      />
      <span
        className={`w-[2.5px] rounded-full bg-teal-400 transition-all ${
          active ? 'h-4 animate-[pulse_0.6s_ease-in-out_infinite_0.1s]' : 'h-2 opacity-50'
        }`}
      />
      <span
        className={`w-[2.5px] rounded-full bg-emerald-500 transition-all ${
          active ? 'h-2 animate-[pulse_1s_ease-in-out_infinite_0.25s]' : 'h-1 opacity-30'
        }`}
      />
    </div>
  );
}
