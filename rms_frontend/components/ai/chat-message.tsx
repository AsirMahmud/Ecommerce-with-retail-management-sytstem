"use client";

import React, { useState } from 'react';
import { User, ExternalLink, Copy, Check, Database, Zap, Activity } from 'lucide-react';
import { ChatMessageItem, useAICopilot } from '@/contexts/ai-copilot-context';
import { ProductDraftCard } from './generative/product-draft-card';
import { ProductShowcaseCard } from './generative/product-showcase-card';
import { ExpenseDraftCard } from './generative/expense-draft-card';
import { AnalyticsChartCard } from './generative/analytics-chart-card';
import { TransactionReceiptCard } from './generative/transaction-receipt';
import { FinancialReportCard } from './generative/financial-report-card';
import { TaskCard } from './generative/task-card';
import { DiscountCard } from './generative/discount-card';
import { SupplierCard } from './generative/supplier-card';
import { RichContent } from './rich-content';
import { TorongoAvatar, TorongoWave } from './torongo-icon';

export function ChatMessage({ message, isLast }: { message: ChatMessageItem; isLast?: boolean }) {
  const isUser = message.role === 'user';
  const { sendMessage, isLoading, activeStatus } = useAICopilot();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!message.content) return;
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDraftConfirm = (_productData: any) => {
    // Product creation is directly executed and tracked by ProductDraftCard
  };

  const handleExpenseConfirm = (_expenseData: any) => {
    // Expense creation is directly executed and tracked by ExpenseDraftCard
  };

  // State: Assistant message is thinking / executing tool with empty content
  const isThinking = !isUser && !message.content && isLoading && isLast;

  return (
    <div className={`flex gap-3 my-4 group ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Proprietary Avatar */}
      {isUser ? (
        <div className="h-7 w-7 rounded-xl bg-slate-900 dark:bg-zinc-800 text-white flex items-center justify-center shrink-0 text-[10px] font-bold shadow-xs border border-slate-700 dark:border-zinc-700 ring-1 ring-black/5">
          <User className="h-3.5 w-3.5 text-slate-300" />
        </div>
      ) : (
        <TorongoAvatar size="sm" isThinking={isThinking} />
      )}

      {/* Bubble / Flow Container */}
      <div className={`space-y-2.5 ${isUser ? 'max-w-[85%]' : 'flex-1 min-w-0 max-w-[92%]'}`}>
        {/* Attached image preview */}
        {message.image && (
          <div className="rounded-2xl overflow-hidden border border-slate-200/80 dark:border-zinc-800 max-w-[240px] mb-2 shadow-sm">
            <img src={message.image} alt="User upload" className="w-full object-cover max-h-48" />
          </div>
        )}

        {/* State A: Proprietary Torongo Neural Reasoning & Tool Execution Card */}
        {isThinking ? (
          <div className="relative overflow-hidden p-3.5 rounded-2xl bg-gradient-to-br from-emerald-50/70 via-white to-slate-50/90 dark:from-[#051c13]/90 dark:via-[#090f19]/90 dark:to-[#03130d]/90 border border-emerald-500/30 dark:border-emerald-500/20 shadow-md shadow-emerald-950/5 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <TorongoAvatar size="md" isThinking={true} />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                    {activeStatus || 'Torongo Agent is analyzing...'}
                  </span>
                  <TorongoWave active={true} />
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-emerald-700 dark:text-emerald-400/90 font-medium mt-0.5">
                  <Database className="h-3 w-3 text-emerald-500" />
                  <span>Accessing RMS ledger & inventory neural index</span>
                </div>
              </div>
            </div>

            {/* Glowing animated Torongo indeterminate energy beam */}
            <div className="relative mt-3 h-1.5 w-full bg-emerald-950/10 dark:bg-zinc-800/80 rounded-full overflow-hidden shadow-inner">
              {/* Luminous sliding gradient beam */}
              <div className="absolute inset-y-0 h-full w-2/5 rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-lime-400 shadow-[0_0_12px_rgba(16,185,129,0.7)] animate-indeterminate" />
              {/* Subtle ambient light sweep */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 dark:via-white/10 to-transparent animate-shimmer-sweep pointer-events-none" />
            </div>
          </div>
        ) : isUser ? (
          /* User Message: Sleek obsidian pill */
          <div className="p-3 px-4 rounded-2xl rounded-tr-xs bg-slate-900 text-white dark:bg-zinc-800/95 dark:text-zinc-100 border border-slate-800 dark:border-zinc-700/80 shadow-xs text-xs md:text-[13px] leading-relaxed whitespace-pre-wrap ml-auto">
            {message.content}
          </div>
        ) : (
          /* Assistant Message: Open-canvas layout with crisp typography */
          <div className="text-xs md:text-[13px] leading-relaxed text-slate-800 dark:text-zinc-200 pt-0.5">
            <RichContent content={message.content} />
            {/* Streaming active cursor bar */}
            {isLoading && isLast && (
              <span className="inline-block w-1.5 h-3.5 ml-1 bg-emerald-500 rounded-xs animate-pulse align-middle shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
            )}
          </div>
        )}

        {/* Generative Interactive Cards */}
        {message.ui_action?.type === 'DRAFT_CARD' && (
          message.ui_action.payload?.action === 'create_expense' ? (
            <ExpenseDraftCard payload={message.ui_action.payload} onConfirm={handleExpenseConfirm} />
          ) : (
            <ProductDraftCard payload={message.ui_action.payload} onConfirm={handleDraftConfirm} />
          )
        )}

        {message.ui_action?.type === 'EXPENSE_DRAFT_CARD' && (
          <ExpenseDraftCard payload={message.ui_action.payload} onConfirm={handleExpenseConfirm} />
        )}

        {/* Product Search & Showcase Cards */}
        {(message.ui_action?.type === 'PRODUCT_CARDS' || message.ui_action?.type === 'PRODUCT_CARD') && (
          <ProductShowcaseCard payload={message.ui_action.payload} />
        )}

        {/* Analytics & Graph Charts for Analysis-based Responses */}
        {message.ui_action?.type === 'ANALYSIS_CHART' && (
          <AnalyticsChartCard payload={message.ui_action.payload} />
        )}

        {/* Generative Transaction Receipt Card for Completed Sales */}
        {message.ui_action?.type === 'RECEIPT_CARD' && (
          <TransactionReceiptCard payload={message.ui_action.payload} />
        )}

        {/* Generative Financial Executive P&L Statement */}
        {message.ui_action?.type === 'FINANCIAL_REPORT_CARD' && (
          <FinancialReportCard payload={message.ui_action.payload} />
        )}

        {/* Generative Staff Task Card */}
        {message.ui_action?.type === 'TASK_CARD' && (
          <TaskCard payload={message.ui_action.payload} />
        )}

        {/* Generative Promo Discount / Coupon Card */}
        {message.ui_action?.type === 'DISCOUNT_CARD' && (
          <DiscountCard payload={message.ui_action.payload} />
        )}

        {/* Generative Supplier Vendor Card */}
        {message.ui_action?.type === 'SUPPLIER_CARD' && (
          <SupplierCard payload={message.ui_action.payload} />
        )}

        {/* Navigation Action Indicator */}
        {message.ui_action?.type === 'NAVIGATE' && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-900/60 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 shadow-2xs backdrop-blur-xs">
            <Zap className="h-3 w-3 text-emerald-500" />
            <span>Navigated to: {message.ui_action.payload.path}</span>
            <ExternalLink className="h-3 w-3 opacity-70" />
          </div>
        )}

        {/* Footer: Timestamp & Minimalist Copy Action */}
        <div className={`flex items-center gap-2 text-[10px] text-slate-400 font-medium ${isUser ? 'justify-end' : 'justify-between pt-1'}`}>
          {!isUser && message.content && (
            <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 px-2 py-0.5 rounded-md hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                title="Copy response"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <span className="text-[9px] font-semibold text-emerald-600/80 dark:text-emerald-400/80 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/60 dark:border-emerald-800/50 px-1.5 py-0.2 rounded">
                Torongo AI
              </span>
            </div>
          )}
          <span>{message.timestamp}</span>
        </div>
      </div>
    </div>
  );
}
