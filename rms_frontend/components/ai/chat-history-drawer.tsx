"use client";

import React from 'react';
import { Plus, MessageSquare, Trash2, Clock, X, ChevronRight } from 'lucide-react';
import { useAICopilot } from '@/contexts/ai-copilot-context';
import { Button } from '@/components/ui/button';
import { TorongoIcon } from './torongo-icon';

export function ChatHistoryDrawer() {
  const {
    isHistoryOpen,
    setIsHistoryOpen,
    sessions,
    currentSessionId,
    createNewSession,
    switchSession,
    deleteSession,
    clearAllSessions,
  } = useAICopilot();

  if (!isHistoryOpen) return null;

  const formatRelativeTime = (timestamp: number) => {
    const diff = Date.now() - timestamp;
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days}d ago`;
    return new Date(timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-slate-900/40 backdrop-blur-xs transition-all duration-200">
      <div className="relative flex flex-col h-full w-full max-w-[340px] bg-white dark:bg-[#070b12] border-r border-slate-200/90 dark:border-white/10 shadow-2xl animate-in slide-in-from-left duration-250">
        {/* History Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200/80 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-900/50">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Clock className="h-3.5 w-3.5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                Chat History
              </h4>
              <p className="text-[10px] text-slate-500 font-medium">
                {sessions.length} conversation{sessions.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsHistoryOpen(false)}
            className="h-7 w-7 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* New Chat Primary CTA */}
        <div className="p-3 border-b border-slate-200/60 dark:border-zinc-800/60 bg-white dark:bg-[#070b12]">
          <Button
            onClick={createNewSession}
            className="w-full h-9 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center justify-center gap-2 transition-transform active:scale-98 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>New Conversation</span>
          </Button>
        </div>

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {sessions.map((session) => {
            const isActive = session.id === currentSessionId;
            const messageCount = session.messages.filter((m) => m.role !== 'system').length;

            return (
              <div
                key={session.id}
                onClick={() => switchSession(session.id)}
                className={`group relative flex items-center justify-between p-2.5 rounded-xl cursor-pointer text-xs transition-all ${
                  isActive
                    ? 'bg-emerald-50/90 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 text-emerald-950 dark:text-emerald-100 shadow-2xs font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-zinc-800/60 border border-transparent font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <MessageSquare
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs leading-snug">{session.title || 'Conversation'}</p>
                    <p className="text-[10px] text-slate-400 font-normal">
                      {formatRelativeTime(session.updatedAt)} • {messageCount} msg{messageCount === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSession(session.id);
                    }}
                    className="h-6 w-6 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Delete conversation"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                  <ChevronRight
                    className={`h-3.5 w-3.5 text-slate-300 dark:text-slate-600 ${
                      isActive ? 'opacity-100 text-emerald-500' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer actions */}
        <div className="p-3 border-t border-slate-200/80 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-900/40 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAllSessions}
            className="text-[11px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-1.5 h-7 px-2 rounded-lg"
          >
            <Trash2 className="h-3 w-3" />
            <span>Clear All History</span>
          </Button>

          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600/80 dark:text-emerald-400/80 font-mono">
            <TorongoIcon className="h-2.5 w-2.5" />
            Torongo v2.5
          </span>
        </div>
      </div>
    </div>
  );
}
