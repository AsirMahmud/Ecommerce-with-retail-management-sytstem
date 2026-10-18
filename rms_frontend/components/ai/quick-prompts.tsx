"use client";

import React from 'react';
import { TrendingUp, Package, Receipt, Compass, Flame, BarChart3 } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { TorongoIcon } from './torongo-icon';

interface QuickPromptsProps {
  onSelectPrompt: (prompt: string) => void;
}

export function QuickPrompts({ onSelectPrompt }: QuickPromptsProps) {
  const pathname = usePathname();

  // Contextual suggestions depending on current page
  const getContextualPrompts = () => {
    if (pathname.includes('/sales')) {
      return [
        { icon: <TrendingUp className="h-3 w-3 text-emerald-500" />, label: 'Today vs Yesterday', prompt: 'Compare today sales against yesterday sales' },
        { icon: <Flame className="h-3 w-3 text-amber-500" />, label: 'Best Sellers This Month', prompt: 'What is our best seller product of this month?' },
        { icon: <BarChart3 className="h-3 w-3 text-cyan-500" />, label: 'Daily Sales Report', prompt: 'Show me today sales summary' },
      ];
    }
    if (pathname.includes('/expenses')) {
      return [
        { icon: <Receipt className="h-3 w-3 text-amber-500" />, label: 'Add Store Expense', prompt: 'I want to add an expense with dropdown menu' },
        { icon: <TrendingUp className="h-3 w-3 text-emerald-500" />, label: 'This Month Expense', prompt: 'What is my this month expense and breakdown by category?' },
      ];
    }
    if (pathname.includes('/inventory') || pathname.includes('/products')) {
      return [
        { icon: <Package className="h-3 w-3 text-cyan-500" />, label: 'Draft New Product', prompt: 'I want to add a product' },
        { icon: <Compass className="h-3 w-3 text-rose-500" />, label: 'Dead Stock Focus', prompt: 'Which product should I concentrate on to maximize profit and reduce dead stock?' },
        { icon: <TorongoIcon className="h-3 w-3" />, label: 'Low Stock Replenishment', prompt: 'Check inventory health and list low stock products' },
      ];
    }
    return [
      { icon: <Flame className="h-3 w-3 text-amber-500" />, label: 'Best Seller of Month', prompt: 'What is the best seller product of this month?' },
      { icon: <Package className="h-3 w-3 text-cyan-500" />, label: 'Draft New Product', prompt: 'I want to add a product' },
      { icon: <Receipt className="h-3 w-3 text-amber-500" />, label: 'Log Store Expense', prompt: 'Add an expense' },
      { icon: <Compass className="h-3 w-3 text-rose-500" />, label: 'Dead Stock Capital', prompt: 'Which product should I concentrate on to maximize profit and reduce dead stock?' },
    ];
  };

  const prompts = getContextualPrompts();

  return (
    <div className="px-3.5 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
      {prompts.map((p, idx) => (
        <button
          key={idx}
          onClick={() => onSelectPrompt(p.prompt)}
          className="shrink-0 flex items-center gap-1.5 text-[11px] font-medium px-3 py-1 rounded-full bg-slate-100/90 dark:bg-zinc-800/90 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200/60 dark:border-zinc-700/60 hover:border-emerald-300 dark:hover:border-emerald-800 text-slate-700 dark:text-zinc-200 hover:text-emerald-800 dark:hover:text-emerald-300 transition-all shadow-2xs hover:scale-102 active:scale-98"
        >
          {p.icon}
          <span>{p.label}</span>
        </button>
      ))}
    </div>
  );
}
