"use client";

import React from 'react';
import { CheckSquare, Calendar, User, ArrowUpRight, Clock, AlertCircle } from 'lucide-react';

interface TaskPayload {
  id: string;
  title: string;
  description?: string;
  priority: 'low' | 'medium' | 'high';
  status: string;
  dueDate: string;
  assignedTo?: string;
  category?: string;
}

export function TaskCard({ payload }: { payload: TaskPayload }) {
  if (!payload) return null;

  const priorityColors = {
    high: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900',
    medium: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900',
    low: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900',
  }[payload.priority] || 'bg-slate-50 text-slate-700 border-slate-200';

  return (
    <div className="w-full my-3 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 shadow-sm overflow-hidden backdrop-blur-xs">
      <div className="p-3.5 border-b border-slate-100 dark:border-zinc-800 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <CheckSquare className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100">{payload.title}</h4>
            <span className="text-[11px] text-slate-500 capitalize">{payload.category || 'General Task'}</span>
          </div>
        </div>

        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${priorityColors}`}>
          {payload.priority} Priority
        </span>
      </div>

      {payload.description && (
        <div className="px-3.5 py-2.5 text-xs text-slate-600 dark:text-zinc-400 bg-slate-50/50 dark:bg-zinc-900/50 border-b border-slate-100 dark:border-zinc-800">
          {payload.description}
        </div>
      )}

      <div className="p-3.5 grid grid-cols-2 gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-600 dark:text-zinc-400">
          <User className="h-3.5 w-3.5 text-slate-400" />
          <span>Assigned: <strong className="text-slate-900 dark:text-zinc-200">{payload.assignedTo || 'Unassigned'}</strong></span>
        </div>
        <div className="flex items-center gap-2 text-slate-600 dark:text-zinc-400">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          <span>Due: <strong className="text-slate-900 dark:text-zinc-200">{new Date(payload.dueDate).toLocaleDateString()}</strong></span>
        </div>
      </div>

      <div className="px-3.5 py-2 bg-slate-50 dark:bg-zinc-800/60 border-t border-slate-100 dark:border-zinc-800 flex justify-between items-center text-[11px]">
        <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
          <Clock className="h-3 w-3" />
          <span className="capitalize">{payload.status || 'Pending'}</span>
        </div>
        <a
          href="/tasks"
          className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          <span>Open Task Board</span>
          <ArrowUpRight className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
