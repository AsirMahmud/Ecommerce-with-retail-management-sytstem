"use client";

import React, { useRef, useEffect, useState } from 'react';
import {
  X,
  Trash2,
  Maximize2,
  Minimize2,
  Plus,
  History,
  TrendingUp,
  Receipt,
  Compass,
  Package,
  ArrowRight,
  ShieldCheck,
  Cpu,
  Layers,
} from 'lucide-react';
import { useAICopilot } from '@/contexts/ai-copilot-context';
import { ChatMessage } from './chat-message';
import { ChatInput } from './chat-input';
import { QuickPrompts } from './quick-prompts';
import { ChatHistoryDrawer } from './chat-history-drawer';
import { Button } from '@/components/ui/button';
import { TorongoAvatar, TorongoIcon } from './torongo-icon';

export function AICopilotDrawer() {
  const {
    isOpen,
    setIsOpen,
    messages,
    isLoading,
    activeStatus,
    sendMessage,
    clearChat,
    createNewSession,
    toggleHistory,
    isHistoryOpen,
  } = useAICopilot();

  const [isExpanded, setIsExpanded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll on new tokens or messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, activeStatus]);

  if (!isOpen) return null;

  const isInitialState = messages.length <= 1;

  const BENTO_STARTERS = [
    {
      icon: <TrendingUp className="h-4 w-4 text-emerald-500" />,
      title: "Best Selling Products",
      desc: "Analyze top revenue & volume drivers this month",
      prompt: "What is our best seller product of this month?",
      badge: "Analytics",
      badgeColor: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-200/60 dark:border-emerald-800/60",
    },
    {
      icon: <Receipt className="h-4 w-4 text-amber-500" />,
      title: "Log Store Expense",
      desc: "Record rent, electricity, tea, or ads with dropdowns",
      prompt: "I want to add an expense with dropdown menu",
      badge: "Ledger",
      badgeColor: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border-amber-200/60 dark:border-amber-800/60",
    },
    {
      icon: <Compass className="h-4 w-4 text-rose-500" />,
      title: "Dead Stock Focus",
      desc: "Identify idle inventory and free tied-up capital",
      prompt: "Which product should I concentrate on to maximize profit and reduce dead stock?",
      badge: "Strategy",
      badgeColor: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border-rose-200/60 dark:border-rose-800/60",
    },
    {
      icon: <Package className="h-4 w-4 text-cyan-500" />,
      title: "Draft New Product",
      desc: "Add a product with pricing, stock & SKU directly",
      prompt: "Create a new product draft",
      badge: "Inventory",
      badgeColor: "bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-400 border-cyan-200/60 dark:border-cyan-800/60",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 pointer-events-none flex justify-end">
      {/* Dimmed backdrop */}
      <div
        onClick={() => setIsOpen(false)}
        className="fixed inset-0 bg-slate-900/30 dark:bg-black/60 backdrop-blur-xs pointer-events-auto transition-opacity"
      />

      {/* Slide-over Drawer Panel */}
      <div
        className={`relative pointer-events-auto flex flex-col h-[100dvh] max-h-[100dvh] bg-[#FCFCFD] dark:bg-[#070b12] border-l border-slate-200/90 dark:border-white/10 shadow-2xl transition-all duration-300 ease-in-out overflow-hidden ${
          isExpanded ? 'w-full md:w-[740px]' : 'w-full md:w-[480px]'
        }`}
      >
        {/* Chat History Slide-over Overlay */}
        <ChatHistoryDrawer />

        {/* Studio-Grade Torongo Header */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200/70 dark:border-zinc-800/80 bg-white/80 dark:bg-[#070b12]/80 backdrop-blur-xl shrink-0 z-10">
          {/* Brand Mark */}
          <div className="flex items-center gap-2.5">
            <TorongoAvatar size="md" />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                  Torongo Agent
                </h3>
                <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/60 dark:border-emerald-800/50 text-[9px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Sync
                </span>
              </div>
              <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-medium">
                RMS Neural Engine • TorongoX
              </p>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex items-center gap-1">
            {/* New Conversation Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={createNewSession}
              className="h-8 w-8 text-slate-500 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-xl transition-colors"
              title="New Conversation"
            >
              <Plus className="h-4 w-4" />
            </Button>

            {/* History Toggle Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleHistory}
              className={`h-8 w-8 rounded-xl transition-colors ${
                isHistoryOpen
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800'
              }`}
              title="Chat History"
            >
              <History className="h-4 w-4" />
            </Button>

            {/* Clear Current Chat Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={clearChat}
              className="h-8 w-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors"
              title="Clear current messages"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>

            {/* Expand / Minimize Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsExpanded(!isExpanded)}
              className="hidden md:inline-flex h-8 w-8 text-slate-400 hover:text-slate-900 dark:hover:text-zinc-100 rounded-xl transition-colors"
              title={isExpanded ? 'Compact drawer' : 'Expand drawer'}
            >
              {isExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </Button>

            {/* Close Drawer Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsOpen(false)}
              className="h-8 w-8 text-slate-400 hover:text-slate-900 dark:hover:text-zinc-100 rounded-xl transition-colors"
              title="Close drawer"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Message Stream Body */}
        <div
          ref={scrollRef}
          className="flex-1 p-4 md:p-5 overflow-y-auto min-h-0 bg-transparent space-y-3"
        >
          {/* Torongo Hero Welcome Section when new conversation */}
          {isInitialState && (
            <div className="py-6 px-1 space-y-6 animate-in fade-in duration-300">
              {/* Hero Header */}
              <div className="text-center space-y-2 max-w-sm mx-auto">
                <div className="flex justify-center">
                  <TorongoAvatar size="xl" className="shadow-xl shadow-emerald-950/20 ring-4 ring-emerald-500/15 mb-1" />
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                  Torongo Retail Intelligence
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Autonomous store intelligence powered by TorongoX. Instant sales audits, dead stock recovery, and 1-click ledger execution.
                </p>

                {/* Capability Badges */}
                <div className="flex items-center justify-center gap-1.5 pt-1">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60">
                    <ShieldCheck className="h-3 w-3" />
                    Ledger Verified
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-slate-200/60 dark:border-zinc-700/60">
                    <Cpu className="h-3 w-3 text-emerald-500" />
                    Torongo Core
                  </span>
                </div>
              </div>

              {/* Bento Quick-Action Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {BENTO_STARTERS.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => sendMessage(item.prompt)}
                    className="p-3 rounded-2xl border border-slate-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/60 hover:border-emerald-500/60 dark:hover:border-emerald-500/60 hover:shadow-md hover:shadow-emerald-500/5 text-left transition-all duration-200 group cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-zinc-800 flex items-center justify-center group-hover:scale-105 transition-transform">
                        {item.icon}
                      </div>
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${item.badgeColor} uppercase tracking-wider`}>
                        {item.badge}
                      </span>
                    </div>
                    <h4 className="text-xs font-semibold text-slate-900 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors flex items-center justify-between">
                      <span>{item.title}</span>
                      <ArrowRight className="h-3 w-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-emerald-500" />
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 line-clamp-1 mt-0.5">
                      {item.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Render Active Message History */}
          {!isInitialState && (
            <div className="space-y-4">
              {messages.map((m, idx) => (
                <ChatMessage
                  key={m.id}
                  message={m}
                  isLast={idx === messages.length - 1}
                />
              ))}
            </div>
          )}
        </div>

        {/* Quick Suggestion Chips */}
        <QuickPrompts onSelectPrompt={(p) => sendMessage(p)} />

        {/* Floating Command Input Dock */}
        <ChatInput
          onSendMessage={(text, img) => sendMessage(text, img)}
          isLoading={isLoading}
          activeStatus={activeStatus}
        />
      </div>
    </div>
  );
}
