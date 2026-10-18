"use client";

import React, { useState } from 'react';
import { Tag, Copy, Check, Ticket, ArrowUpRight } from 'lucide-react';

interface DiscountPayload {
  name: string;
  code?: string;
  formatted_value: string;
  is_coupon?: boolean;
  minimum_spend?: number;
  end_date?: string;
}

export function DiscountCard({ payload }: { payload: DiscountPayload }) {
  if (!payload) return null;
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!payload.code) return;
    navigator.clipboard.writeText(payload.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full my-3 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 shadow-sm overflow-hidden backdrop-blur-xs">
      <div className="p-4 bg-gradient-to-r from-violet-600 to-indigo-600 text-white flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-white/15 flex items-center justify-center backdrop-blur-md">
            {payload.is_coupon ? <Ticket className="h-4 w-4 text-violet-200" /> : <Tag className="h-4 w-4 text-violet-200" />}
          </div>
          <div>
            <h4 className="text-sm font-bold tracking-tight">{payload.name}</h4>
            <p className="text-[11px] text-violet-100/90 font-medium">Store Promotional Campaign</p>
          </div>
        </div>

        <span className="px-3 py-1 rounded-full bg-white text-violet-700 text-xs font-extrabold shadow-sm">
          {payload.formatted_value}
        </span>
      </div>

      <div className="p-3.5 space-y-2.5 text-xs">
        {payload.code && (
          <div className="flex items-center justify-between p-2 rounded-xl bg-violet-50/70 dark:bg-violet-950/40 border border-violet-200/80 dark:border-violet-900/50">
            <div>
              <span className="text-[10px] uppercase font-semibold text-violet-700 dark:text-violet-300">Promo Code</span>
              <p className="text-sm font-mono font-bold text-violet-900 dark:text-violet-100 tracking-wider mt-0.5">{payload.code}</p>
            </div>
            <button
              onClick={handleCopy}
              className="px-2.5 py-1.5 rounded-lg bg-violet-600 text-white hover:bg-violet-700 font-medium text-[11px] flex items-center gap-1 transition-colors"
            >
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        )}

        <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400">
          <span>Minimum Spend Required</span>
          <span className="font-semibold text-slate-900 dark:text-zinc-200">
            {payload.minimum_spend && payload.minimum_spend > 0 ? `৳${payload.minimum_spend.toLocaleString()}` : 'No minimum'}
          </span>
        </div>

        {payload.end_date && (
          <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400">
            <span>Valid Until</span>
            <span className="font-semibold text-slate-900 dark:text-zinc-200">
              {new Date(payload.end_date).toLocaleDateString()}
            </span>
          </div>
        )}
      </div>

      <div className="px-3.5 py-2 bg-slate-50 dark:bg-zinc-800/60 border-t border-slate-100 dark:border-zinc-800 flex justify-between items-center text-[11px]">
        <span className="text-slate-500">Active Campaign</span>
        <a
          href="/ecommerce-settings/discounts"
          className="inline-flex items-center gap-1 font-semibold text-violet-600 dark:text-violet-400 hover:underline"
        >
          <span>Manage Discounts</span>
          <ArrowUpRight className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
