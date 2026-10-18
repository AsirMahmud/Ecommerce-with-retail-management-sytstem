"use client";

import React from 'react';
import { DollarSign, TrendingUp, TrendingDown, ArrowUpRight, ShoppingBag, Receipt } from 'lucide-react';
import { TorongoIcon } from '../torongo-icon';

interface FinancialReportPayload {
  period: string;
  totalSales: number;
  netSales: number;
  cogs: number;
  grossProfit: number;
  totalExpenses: number;
  netProfit: number;
  profitMargin: number;
  totalOrders: number;
  totalRefunds: number;
}

export function FinancialReportCard({ payload }: { payload: FinancialReportPayload }) {
  if (!payload) return null;

  const isProfitable = payload.netProfit >= 0;
  const fmt = (num: number) => `৳${(num || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  return (
    <div className="w-full my-3 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 shadow-sm overflow-hidden backdrop-blur-xs">
      {/* Header Banner */}
      <div className="p-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 text-white flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-white/15 flex items-center justify-center backdrop-blur-md">
            <DollarSign className="h-4 w-4 text-emerald-200" />
          </div>
          <div>
            <h4 className="text-sm font-bold tracking-tight">Executive Profit & Loss Statement</h4>
            <p className="text-[11px] text-emerald-100/90 font-medium">{payload.period}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 text-white text-xs font-semibold backdrop-blur-xs">
          <TorongoIcon className="h-3 w-3" />
          <span>{payload.profitMargin}% Margin</span>
        </div>
      </div>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-3 divide-x divide-slate-100 dark:divide-zinc-800 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/50 text-center py-3">
        <div>
          <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">Gross Sales</span>
          <p className="text-sm font-bold text-slate-900 dark:text-zinc-100 mt-0.5">{fmt(payload.totalSales)}</p>
          <span className="text-[10px] text-slate-400">{payload.totalOrders} Orders</span>
        </div>
        <div>
          <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">Gross Profit</span>
          <p className="text-sm font-bold text-teal-600 dark:text-teal-400 mt-0.5">{fmt(payload.grossProfit)}</p>
          <span className="text-[10px] text-slate-400">After COGS</span>
        </div>
        <div>
          <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">Net Profit</span>
          <p className={`text-sm font-bold mt-0.5 ${isProfitable ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {fmt(payload.netProfit)}
          </p>
          <div className="flex items-center justify-center gap-0.5 text-[10px] font-semibold text-emerald-500">
            {isProfitable ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5 text-rose-500" />}
            <span className={isProfitable ? 'text-emerald-600' : 'text-rose-600'}>{isProfitable ? 'Surplus' : 'Deficit'}</span>
          </div>
        </div>
      </div>

      {/* Ledger Line Items */}
      <div className="p-3.5 space-y-2 text-xs">
        <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400">
          <span>Net Revenue (Less Returns & Discounts)</span>
          <span className="font-semibold text-slate-900 dark:text-zinc-200">{fmt(payload.netSales)}</span>
        </div>
        <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400">
          <span>Cost of Goods Sold (Product Inventory)</span>
          <span className="font-semibold text-slate-500">-{fmt(payload.cogs)}</span>
        </div>
        <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400">
          <span>Operating Store Expenses</span>
          <span className="font-semibold text-rose-500">-{fmt(payload.totalExpenses)}</span>
        </div>
        {payload.totalRefunds > 0 && (
          <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400">
            <span>Customer Returns / Refunds Issued</span>
            <span className="font-semibold text-amber-600">-{fmt(payload.totalRefunds)}</span>
          </div>
        )}
      </div>

      {/* Bottom Action Footer */}
      <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/60 border-t border-slate-100 dark:border-zinc-800 flex justify-between items-center">
        <span className="text-[11px] text-slate-500">Live RMS Accounting Engine</span>
        <a
          href="/reports"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          <span>View Full Analytics</span>
          <ArrowUpRight className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
