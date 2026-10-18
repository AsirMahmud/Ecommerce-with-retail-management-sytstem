"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Receipt,
  CheckCircle2,
  Printer,
  Copy,
  Check,
  ExternalLink,
  ShoppingBag,
  CreditCard,
  Banknote,
  Smartphone,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface TransactionReceiptPayload {
  id?: number | string;
  invoice_number: string;
  customer_name?: string;
  customer_phone?: string;
  date?: string;
  items: Array<{
    product_name: string;
    sku?: string;
    quantity: number;
    unit_price: number;
    total: number;
    size?: string;
    color?: string;
  }>;
  subtotal: number;
  discount: number;
  total: number;
  amount_paid: number;
  amount_due: number;
  payment_method: string;
  status: string;
}

export function TransactionReceiptCard({ payload }: { payload: TransactionReceiptPayload }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  if (!payload || !payload.invoice_number) return null;

  const handleCopyInvoice = () => {
    navigator.clipboard.writeText(payload.invoice_number);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const getPaymentIcon = () => {
    const method = (payload.payment_method || '').toLowerCase();
    if (method.includes('card')) return <CreditCard className="h-3 w-3 text-blue-500" />;
    if (method.includes('mobile') || method.includes('bkash') || method.includes('nagad')) {
      return <Smartphone className="h-3 w-3 text-pink-500" />;
    }
    return <Banknote className="h-3 w-3 text-emerald-500" />;
  };

  return (
    <div className="my-3 max-w-sm rounded-2xl border border-emerald-200/90 dark:border-emerald-900/60 bg-gradient-to-b from-emerald-50/40 via-white to-slate-50 dark:from-slate-900 dark:via-emerald-950/20 dark:to-slate-950 p-4 shadow-sm space-y-3 font-sans">
      {/* Header with store brand & invoice badge */}
      <div className="flex items-center justify-between pb-2.5 border-b border-emerald-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-xs">
            <Receipt className="h-3.5 w-3.5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1">
              <span>RawStitch Retail</span>
              <CheckCircle2 className="h-3 w-3 text-emerald-500" />
            </h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">POS Counter Sale Completed</p>
          </div>
        </div>

        <button
          onClick={handleCopyInvoice}
          className="flex items-center gap-1 font-mono text-[10px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-md border border-slate-200/70 dark:border-slate-700 transition-colors"
          title="Click to copy Invoice number"
        >
          {copied ? <Check className="h-2.5 w-2.5 text-emerald-600" /> : <Copy className="h-2.5 w-2.5 opacity-60" />}
          <span>{payload.invoice_number}</span>
        </button>
      </div>

      {/* Customer & Timestamp row */}
      <div className="grid grid-cols-2 gap-2 text-[11px] bg-white/70 dark:bg-slate-900/70 p-2 rounded-xl border border-slate-200/60 dark:border-slate-800">
        <div>
          <span className="text-[9px] uppercase tracking-wider text-slate-400 block font-semibold">Customer</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block">
            {payload.customer_name || 'Walk-in Customer'}
          </span>
          {payload.customer_phone && (
            <span className="text-[10px] text-slate-500 font-mono">{payload.customer_phone}</span>
          )}
        </div>
        <div className="text-right">
          <span className="text-[9px] uppercase tracking-wider text-slate-400 block font-semibold">Date / Channel</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200 block">
            {payload.date || 'Today'}
          </span>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">In-Store Counter</span>
        </div>
      </div>

      {/* Items Breakdown Table */}
      <div className="space-y-1.5 text-xs">
        <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
          Sold Items ({(payload.items || []).length})
        </span>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 rounded-xl bg-slate-50/70 dark:bg-slate-900/40 border border-slate-200/60 dark:border-slate-800 overflow-hidden">
          {(payload.items || []).map((item, idx) => (
            <div key={idx} className="flex items-center justify-between p-2 text-[11px]">
              <div className="flex-1 min-w-0 pr-2">
                <span className="font-semibold text-slate-800 dark:text-slate-200 block truncate">
                  {item.product_name}
                </span>
                <span className="text-[10px] text-slate-400">
                  {item.size ? `Size: ${item.size} • ` : ''}
                  {item.quantity} × ৳{item.unit_price.toLocaleString()}
                </span>
              </div>
              <span className="font-bold text-slate-900 dark:text-slate-100 shrink-0">
                ৳{(item.total || item.quantity * item.unit_price).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Financial Totals */}
      <div className="space-y-1 pt-1 text-[11px]">
        {payload.discount > 0 && (
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span>Subtotal</span>
            <span>৳{payload.subtotal.toLocaleString()}</span>
          </div>
        )}
        {payload.discount > 0 && (
          <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-medium">
            <span>Discount Applied</span>
            <span>-৳{payload.discount.toLocaleString()}</span>
          </div>
        )}
        <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 pt-1 border-t border-slate-200/80 dark:border-slate-800">
          <span>Net Total</span>
          <span className="text-emerald-600 dark:text-emerald-400 text-sm">৳{payload.total.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 pt-0.5">
          <span className="flex items-center gap-1">
            {getPaymentIcon()}
            <span>Paid via {payload.payment_method}</span>
          </span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            ৳{payload.amount_paid.toLocaleString()}
          </span>
        </div>
        {payload.amount_due > 0 && (
          <div className="flex items-center justify-between text-rose-600 dark:text-rose-400 font-bold">
            <span>Remaining Due</span>
            <span>৳{payload.amount_due.toLocaleString()}</span>
          </div>
        )}
      </div>

      {/* Quick Action Footer */}
      <div className="flex items-center gap-2 pt-2 border-t border-emerald-100 dark:border-slate-800">
        <Button
          size="sm"
          variant="outline"
          onClick={() => router.push('/sales')}
          className="flex-1 h-7 text-[11px] font-semibold border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 gap-1.5"
        >
          <ExternalLink className="h-3 w-3 text-indigo-500" />
          <span>View in Sales</span>
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={handlePrint}
          className="h-7 text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-900 gap-1"
        >
          <Printer className="h-3 w-3" />
          <span>Print Receipt</span>
        </Button>
      </div>
    </div>
  );
}
