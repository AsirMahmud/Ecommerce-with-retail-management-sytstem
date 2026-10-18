"use client";

import React from 'react';
import { useAICopilot } from '@/contexts/ai-copilot-context';
import { TorongoIcon } from './torongo-icon';

export function AICopilotTrigger() {
  const { isOpen, toggleOpen } = useAICopilot();

  if (isOpen) return null;

  return (
    <button
      onClick={toggleOpen}
      className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-[#08101a]/95 dark:bg-[#070e17]/95 text-white shadow-xl shadow-emerald-950/40 hover:shadow-2xl hover:shadow-emerald-500/20 hover:scale-[1.03] active:scale-[0.98] border border-emerald-500/30 hover:border-emerald-400/60 transition-all duration-200 cursor-pointer group backdrop-blur-xl"
      title="Open Torongo Agent (Ctrl+J)"
      aria-label="Open Torongo Retail Intelligence Agent"
    >
      {/* Brand Icon Capsule */}
      <div className="relative h-6 w-6 rounded-lg bg-gradient-to-tr from-[#022818] via-[#053823] to-[#0a4d31] border border-emerald-500/40 text-white flex items-center justify-center shadow-xs group-hover:border-emerald-400 transition-colors">
        <TorongoIcon className="h-3.5 w-3.5 group-hover:scale-110 transition-transform" />
        <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#08101a] animate-pulse" />
      </div>

      {/* Label */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs font-semibold tracking-tight text-white/95 group-hover:text-white">
          Torongo Agent
        </span>
        <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
          AI
        </span>
      </div>

      {/* Shortcut Keycap */}
      <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-zinc-400 bg-white/5 rounded-md border border-white/10 group-hover:border-emerald-500/30 group-hover:text-zinc-300 transition-colors">
        Ctrl+J
      </kbd>
    </button>
  );
}
