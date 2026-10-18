"use client";

import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from 'recharts';
import {
  BarChart3,
  PieChart as PieIcon,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Package,
  ArrowRight,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { TorongoIcon } from '../torongo-icon';
import { Button } from '@/components/ui/button';
import { useAICopilot } from '@/contexts/ai-copilot-context';
import { resolveProductImage } from '@/lib/ai/tools/analytics/product-search';

export interface ChartDataItem {
  name: string;
  shortName?: string;
  stock?: number;
  value?: number;
  price?: number;
  cost?: number;
  status?: string;
  category?: string;
  image?: string;
  color?: string;
}

export interface AnalyticsChartPayload {
  title: string;
  subtitle?: string;
  kpis?: {
    label: string;
    value: string | number;
    sublabel?: string;
    variant?: 'emerald' | 'amber' | 'rose' | 'indigo' | 'slate';
  }[];
  data: ChartDataItem[];
  metricKey?: 'stock' | 'value' | 'price';
  metricLabel?: string;
  statusDistribution?: {
    name: string;
    value: number;
    color: string;
  }[];
  recommendations?: string[];
}

const BAR_COLORS = [
  '#6366F1', // Indigo
  '#3B82F6', // Blue
  '#06B6D4', // Cyan
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#EC4899', // Pink
  '#8B5CF6', // Violet
  '#14B8A6', // Teal
];

const STATUS_COLOR_MAP: Record<string, string> = {
  healthy: '#10B981',
  'in stock': '#10B981',
  'low stock': '#F59E0B',
  low: '#F59E0B',
  'out of stock': '#F43F5E',
  critical: '#F43F5E',
  dead: '#E11D48',
  mixed: '#6366F1',
};

export function AnalyticsChartCard({ payload }: { payload: AnalyticsChartPayload }) {
  const { sendMessage } = useAICopilot();
  const [activeTab, setActiveTab] = useState<'bar' | 'donut'>('bar');
  const [selectedMetric, setSelectedMetric] = useState<'stock' | 'value' | 'price'>(
    payload.metricKey || 'stock'
  );

  const rawData = payload.data || [];
  if (rawData.length === 0) return null;

  // Prepare normalized chart data
  const chartData = rawData.map((item, idx) => {
    const rawName = item.name || `Item ${idx + 1}`;
    const cleanName = rawName.replace(/\s*\([^)]*\)/g, '').trim();
    const shortName =
      cleanName.length > 14 ? `${cleanName.slice(0, 12)}…` : cleanName;
    const resolvedImg = resolveProductImage(rawName, item.image, item.category);

    return {
      ...item,
      fullName: rawName,
      displayName: shortName,
      stock: item.stock !== undefined ? Number(item.stock) : 0,
      price: item.price !== undefined ? Number(item.price) : 0,
      value:
        item.value !== undefined
          ? Number(item.value)
          : (item.stock || 0) * (item.price || 0),
      image: resolvedImg,
      color:
        item.color ||
        (item.status ? STATUS_COLOR_MAP[item.status.toLowerCase()] : null) ||
        BAR_COLORS[idx % BAR_COLORS.length],
    };
  });

  // Calculate or derive status distribution
  const statusCounts: Record<string, number> = {};
  chartData.forEach((d) => {
    let s = (d.status || '').toLowerCase();
    if (!s) {
      if (d.stock === 0) s = 'out of stock';
      else if (d.stock <= 5) s = 'low stock';
      else s = 'healthy';
    }
    statusCounts[s] = (statusCounts[s] || 0) + 1;
  });

  const donutData =
    payload.statusDistribution ||
    Object.entries(statusCounts).map(([k, v]) => ({
      name: k.charAt(0).toUpperCase() + k.slice(1),
      value: v,
      color: STATUS_COLOR_MAP[k] || '#64748B',
    }));

  const totalStock = chartData.reduce((acc, c) => acc + (c.stock || 0), 0);
  const totalValue = chartData.reduce((acc, c) => acc + (c.value || 0), 0);
  const outOfStockCount = chartData.filter((c) => c.stock <= 0).length;

  return (
    <div className="my-3 overflow-hidden rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-md">
      {/* Header Bar */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 px-3.5 py-2.5 bg-gradient-to-r from-slate-50 via-indigo-50/20 to-slate-50 dark:from-zinc-900 dark:via-indigo-950/20 dark:to-zinc-900">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs shrink-0">
            <BarChart3 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
              {payload.title || 'Inventory Analysis'}
            </h4>
            {payload.subtitle && (
              <p className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                {payload.subtitle}
              </p>
            )}
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-zinc-800 p-0.5 text-[10px] font-semibold shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('bar')}
            className={`flex items-center gap-1 rounded-md px-2 py-0.5 transition-all cursor-pointer ${
              activeTab === 'bar'
                ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                : 'text-slate-500 hover:text-slate-700 dark:text-zinc-400'
            }`}
          >
            <BarChart3 className="h-3 w-3" />
            <span>Comparison</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('donut')}
            className={`flex items-center gap-1 rounded-md px-2 py-0.5 transition-all cursor-pointer ${
              activeTab === 'donut'
                ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                : 'text-slate-500 hover:text-slate-700 dark:text-zinc-400'
            }`}
          >
            <PieIcon className="h-3 w-3" />
            <span>Health Share</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-3 divide-x divide-slate-100 dark:divide-zinc-800/80 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/50 text-center py-2 px-1">
        <div>
          <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
            Total Units
          </div>
          <div className="text-sm font-bold text-slate-900 dark:text-zinc-100">
            {totalStock} pcs
          </div>
        </div>

        <div>
          <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
            Total Valuation
          </div>
          <div className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
            ৳{totalValue.toLocaleString()}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
            Out of Stock
          </div>
          <div
            className={`text-sm font-bold ${
              outOfStockCount > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {outOfStockCount} {outOfStockCount === 1 ? 'item' : 'items'}
          </div>
        </div>
      </div>

      {/* Metric Selector for Bar Chart */}
      {activeTab === 'bar' && (
        <div className="flex items-center justify-between px-3 pt-2 text-[10px]">
          <span className="text-slate-400 font-medium">Metric:</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSelectedMetric('stock')}
              className={`px-2 py-0.5 rounded-full font-medium transition-colors cursor-pointer ${
                selectedMetric === 'stock'
                  ? 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-200 dark:border-indigo-800'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Stock Units
            </button>
            <button
              type="button"
              onClick={() => setSelectedMetric('price')}
              className={`px-2 py-0.5 rounded-full font-medium transition-colors cursor-pointer ${
                selectedMetric === 'price'
                  ? 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-200 dark:border-indigo-800'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Unit Price (৳)
            </button>
            <button
              type="button"
              onClick={() => setSelectedMetric('value')}
              className={`px-2 py-0.5 rounded-full font-medium transition-colors cursor-pointer ${
                selectedMetric === 'value'
                  ? 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-200 dark:border-indigo-800'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Total Tied Value (৳)
            </button>
          </div>
        </div>
      )}

      {/* Chart Canvas Area */}
      <div className="p-3">
        {activeTab === 'bar' ? (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 12, right: 10, left: -18, bottom: 24 }}
              >
                <XAxis
                  dataKey="displayName"
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                  interval={0}
                  tick={({ x, y, payload }: any) => (
                    <g transform={`translate(${x},${y})`}>
                      <text
                        x={0}
                        y={0}
                        dy={12}
                        textAnchor="middle"
                        fill="#64748b"
                        fontSize={9}
                        fontWeight={500}
                      >
                        {payload.value}
                      </text>
                    </g>
                  )}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={9}
                  stroke="#94a3b8"
                  tickFormatter={(v) =>
                    selectedMetric === 'stock'
                      ? `${v}`
                      : `৳${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`
                  }
                />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                  content={({ active, payload }: any) => {
                    if (active && payload && payload.length) {
                      const d = payload[0].payload;
                      const val = d[selectedMetric];
                      return (
                        <div className="rounded-xl border border-slate-200/90 dark:border-zinc-700 bg-white/95 dark:bg-zinc-900/95 p-2.5 shadow-xl backdrop-blur-md max-w-[220px]">
                          <div className="flex items-center gap-2 mb-1.5">
                            <div className="h-8 w-8 rounded-md overflow-hidden shrink-0 border border-slate-200 dark:border-zinc-700 bg-slate-100">
                              <img
                                src={d.image}
                                alt={d.fullName}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="text-[11px] font-bold text-slate-900 dark:text-zinc-100 truncate">
                                {d.fullName}
                              </div>
                              <div className="text-[9px] text-slate-400">
                                {d.category || 'Apparel'}
                              </div>
                            </div>
                          </div>
                          <div className="space-y-0.5 text-[10px] border-t border-slate-100 dark:border-zinc-800 pt-1.5">
                            <div className="flex justify-between">
                              <span className="text-slate-400">Stock:</span>
                              <span
                                className={`font-bold ${
                                  d.stock <= 0
                                    ? 'text-rose-500'
                                    : d.stock <= 5
                                    ? 'text-amber-500'
                                    : 'text-emerald-600'
                                }`}
                              >
                                {d.stock} units
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Price:</span>
                              <span className="font-semibold text-slate-700 dark:text-zinc-200">
                                ৳{d.price?.toLocaleString()}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Total Value:</span>
                              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                                ৳{d.value?.toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar
                  dataKey={selectedMetric}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={38}
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color}
                      className="transition-opacity hover:opacity-80"
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          /* Donut / Share Chart */
          <div className="flex items-center justify-between h-52">
            <div className="h-full w-1/2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    cx="50%"
                    cy="50%"
                    innerRadius={36}
                    outerRadius={58}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {donutData.map((entry, index) => (
                      <Cell key={`donut-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }: any) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-white/95 dark:bg-zinc-900/95 px-2.5 py-1 text-xs shadow-md">
                            <span className="font-bold" style={{ color: d.color }}>
                              {d.name}:
                            </span>{' '}
                            <span>{d.value} items</span>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Legend & Details List */}
            <div className="w-1/2 pl-2 space-y-1.5">
              <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Status Breakdown
              </div>
              {donutData.map((item, idx) => {
                const percent = Math.round(
                  (item.value / chartData.length) * 100
                );
                return (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-[11px] text-slate-700 dark:text-zinc-200 truncate">
                        {item.name}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-slate-500">
                      {item.value} ({percent}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Recommendations & Quick Action Footer */}
      <div className="border-t border-slate-100 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/40 p-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-zinc-400 min-w-0">
          <TorongoIcon className="h-3 w-3 shrink-0" />
          <span className="truncate">
            {outOfStockCount > 0
              ? `${outOfStockCount} items need stock replenishment.`
              : 'All analyzed items maintain healthy stock.'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {outOfStockCount > 0 && (
            <Button
              size="sm"
              onClick={() =>
                sendMessage(
                  'Recommend purchase orders for the out-of-stock shirts now'
                )
              }
              className="h-6 text-[10px] font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-2 gap-1 shadow-2xs cursor-pointer"
            >
              <span>Restock Plan</span>
              <ArrowRight className="h-2.5 w-2.5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
