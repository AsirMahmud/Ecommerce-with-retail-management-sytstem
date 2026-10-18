"use client";

import React, { useState, useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Clock,
  Flame,
  Store,
  Globe,
  Sparkles,
  BarChart3,
  CalendarDays,
  Coins,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { HourlySalesItem, HourlyMetadata } from "@/types/dashboard";
import { formatCurrency } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

interface HourlySalesWidgetProps {
  hourlySales?: HourlySalesItem[];
  metadata?: HourlyMetadata;
}

type ChannelType = "all" | "store" | "preorder";
type AnalysisMode = "monthly_avg" | "all_time" | "period";
type MetricType = "volume" | "transactions";

// Custom Tooltip for 12-Hour Multi-Channel Analysis
function CustomHourlyTooltip({
  active,
  payload,
  label,
  channel,
  analysisMode,
  metric,
}: any) {
  if (active && payload && payload.length) {
    const data: HourlySalesItem = payload[0].payload;
    const windowText = data.time_window || `${label} - ${data.hour === 23 ? "12:00 AM" : `${(data.hour % 12) + 1}:00 ${data.hour + 1 < 12 ? "AM" : "PM"}`}`;

    const isMonthlyAvg = analysisMode === "monthly_avg";
    const isAllTime = analysisMode === "all_time";

    const storeVal = isMonthlyAvg
      ? { total: data.store_monthly_avg_total ?? 0, orders: data.store_monthly_avg_orders ?? 0 }
      : isAllTime
      ? { total: data.store_all_time_total ?? 0, orders: data.store_all_time_orders ?? 0 }
      : { total: data.period_store_total ?? 0, orders: data.period_store_orders ?? 0 };

    const preorderVal = isMonthlyAvg
      ? { total: data.preorder_monthly_avg_total ?? 0, orders: data.preorder_monthly_avg_orders ?? 0 }
      : isAllTime
      ? { total: data.preorder_all_time_total ?? 0, orders: data.preorder_all_time_orders ?? 0 }
      : { total: data.period_preorder_total ?? 0, orders: data.period_preorder_orders ?? 0 };

    const combinedVal = isMonthlyAvg
      ? { total: data.combined_monthly_avg_total ?? data.total, orders: data.combined_monthly_avg_orders ?? data.orders }
      : isAllTime
      ? { total: data.combined_all_time_total ?? 0, orders: data.combined_all_time_orders ?? 0 }
      : { total: data.period_combined_total ?? 0, orders: data.period_combined_orders ?? 0 };

    return (
      <div className="bg-slate-900/95 backdrop-blur-md text-white px-4 py-3 rounded-2xl border border-slate-800 shadow-2xl text-xs space-y-2.5 min-w-[240px]">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-1.5 font-bold text-amber-400">
            <Clock className="w-3.5 h-3.5" />
            <span>{data.label_12h || label}</span>
          </div>
          <span className="text-[11px] text-slate-400">{windowText}</span>
        </div>

        {/* Selected Highlight Metric */}
        <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/60 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <span>
              {channel === "all"
                ? "Combined (POS + Preorders)"
                : channel === "store"
                ? "In-Store POS Traffic"
                : "Online Preorders (Created Time)"}
            </span>
            <span className="text-amber-400 font-bold uppercase text-[10px]">
              {isMonthlyAvg ? "Monthly Avg" : isAllTime ? "All-Time" : "Period"}
            </span>
          </div>
          <div className="flex items-baseline justify-between pt-0.5">
            <span className="text-base font-extrabold text-indigo-300">
              {formatCurrency(
                channel === "all"
                  ? combinedVal.total
                  : channel === "store"
                  ? storeVal.total
                  : preorderVal.total
              )}
            </span>
            <span className="text-xs font-semibold text-white">
              {channel === "all"
                ? combinedVal.orders
                : channel === "store"
                ? storeVal.orders
                : preorderVal.orders}{" "}
              {isMonthlyAvg ? "orders/mo" : "orders"}
            </span>
          </div>
        </div>

        {/* Channel Breakdown Breakdown */}
        <div className="space-y-1.5 pt-0.5 text-[11px]">
          <div className="flex items-center justify-between text-slate-300">
            <span className="flex items-center gap-1.5">
              <Store className="w-3 h-3 text-indigo-400" />
              In-Store POS:
            </span>
            <span className="font-semibold text-slate-100">
              {formatCurrency(storeVal.total)}{" "}
              <span className="text-slate-400 font-normal">
                ({storeVal.orders} {isMonthlyAvg ? "ord/mo" : "ord"})
              </span>
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span className="flex items-center gap-1.5">
              <Globe className="w-3 h-3 text-emerald-400" />
              Online Preorder:
            </span>
            <span className="font-semibold text-slate-100">
              {formatCurrency(preorderVal.total)}{" "}
              <span className="text-slate-400 font-normal">
                ({preorderVal.orders} {isMonthlyAvg ? "ord/mo" : "ord"})
              </span>
            </span>
          </div>
        </div>

        {isMonthlyAvg && (
          <div className="text-[10px] text-slate-400 border-t border-slate-800/80 pt-1.5 text-center italic">
            Calculated across store operational monthly history
          </div>
        )}
      </div>
    );
  }
  return null;
}

export function HourlySalesWidget({
  hourlySales = [],
  metadata,
}: HourlySalesWidgetProps) {
  const [channel, setChannel] = useState<ChannelType>("all");
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>("monthly_avg");
  const [metric, setMetric] = useState<MetricType>("volume");

  // Format and extract dynamic chart data
  const chartData = useMemo(() => {
    if (!hourlySales || hourlySales.length === 0) return [];

    return hourlySales.map((item) => {
      let displayValue = 0;
      let displayOrders = 0;

      if (analysisMode === "monthly_avg") {
        if (channel === "all") {
          displayValue = item.combined_monthly_avg_total ?? item.total;
          displayOrders = item.combined_monthly_avg_orders ?? item.orders;
        } else if (channel === "store") {
          displayValue = item.store_monthly_avg_total ?? 0;
          displayOrders = item.store_monthly_avg_orders ?? 0;
        } else {
          displayValue = item.preorder_monthly_avg_total ?? 0;
          displayOrders = item.preorder_monthly_avg_orders ?? 0;
        }
      } else if (analysisMode === "all_time") {
        if (channel === "all") {
          displayValue = item.combined_all_time_total ?? 0;
          displayOrders = item.combined_all_time_orders ?? 0;
        } else if (channel === "store") {
          displayValue = item.store_all_time_total ?? 0;
          displayOrders = item.store_all_time_orders ?? 0;
        } else {
          displayValue = item.preorder_all_time_total ?? 0;
          displayOrders = item.preorder_all_time_orders ?? 0;
        }
      } else {
        // period
        if (channel === "all") {
          displayValue = item.period_combined_total ?? 0;
          displayOrders = item.period_combined_orders ?? 0;
        } else if (channel === "store") {
          displayValue = item.period_store_total ?? 0;
          displayOrders = item.period_store_orders ?? 0;
        } else {
          displayValue = item.period_preorder_total ?? 0;
          displayOrders = item.period_preorder_orders ?? 0;
        }
      }

      const activeMetricValue = metric === "volume" ? displayValue : displayOrders;

      return {
        ...item,
        displayValue,
        displayOrders,
        activeMetricValue,
      };
    });
  }, [hourlySales, channel, analysisMode, metric]);

  // Find Peak Hour dynamically based on current filter
  const peakHour = useMemo(() => {
    if (!chartData || chartData.length === 0) return null;
    return chartData.reduce(
      (max, curr) => (curr.activeMetricValue > max.activeMetricValue ? curr : max),
      chartData[0]
    );
  }, [chartData]);

  // Find maximum metric value for color scaling
  const maxMetricVal = useMemo(() => {
    if (!chartData || chartData.length === 0) return 1;
    return Math.max(...chartData.map((h) => h.activeMetricValue), 1);
  }, [chartData]);

  return (
    <Card className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-all duration-300 overflow-hidden">
      {/* Header Section */}
      <CardHeader className="bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-tr from-amber-500 to-orange-500 rounded-xl flex items-center justify-center shadow-sm text-white shrink-0">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Peak Trading Hours Heatmap
                </CardTitle>
                <Badge
                  variant="secondary"
                  className="bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800 text-[11px] font-semibold px-2 py-0.5"
                >
                  Store Traffic & Preorders
                </Badge>
                {analysisMode === "monthly_avg" && (
                  <Badge
                    variant="outline"
                    className="bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border-indigo-200/60 dark:border-indigo-800 text-[10px] font-semibold"
                  >
                    12-Hour • All-Time Monthly Avg
                  </Badge>
                )}
              </div>
              <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Hourly sales volume & transaction density across 12-hour store operational schedule
              </CardDescription>
            </div>
          </div>

          {/* Peak Rush Hour Highlight Badge */}
          {peakHour && peakHour.activeMetricValue > 0 && (
            <div className="flex items-center gap-2 self-start lg:self-auto bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-200/80 dark:border-amber-800/80 px-3 py-1.5 rounded-xl text-xs">
              <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-pulse shrink-0" />
              <div className="text-slate-800 dark:text-slate-200">
                <span className="text-slate-500 text-[11px]">Peak Rush Hour: </span>
                <strong className="text-amber-700 dark:text-amber-400 font-bold">
                  {peakHour.label_12h || peakHour.label}
                </strong>
                <span className="text-slate-500 dark:text-slate-400 text-[11px]">
                  {" "}
                  (
                  {formatCurrency(peakHour.displayValue)} •{" "}
                  {peakHour.displayOrders}{" "}
                  {analysisMode === "monthly_avg" ? "ord/mo" : "orders"})
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Filter Controls Row: Channel, Analysis Mode, Metric Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 mt-2 border-t border-slate-200/60 dark:border-slate-800/60">
          {/* Channel Selector */}
          <div className="flex items-center gap-1 bg-slate-200/70 dark:bg-slate-800/80 p-0.5 rounded-xl text-xs">
            <button
              onClick={() => setChannel("all")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                channel === "all"
                  ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>All Channels</span>
            </button>
            <button
              onClick={() => setChannel("store")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                channel === "store"
                  ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>In-Store POS</span>
            </button>
            <button
              onClick={() => setChannel("preorder")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                channel === "preorder"
                  ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Online Preorders</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Analysis Mode Toggle */}
            <div className="flex items-center gap-1 bg-slate-200/70 dark:bg-slate-800/80 p-0.5 rounded-xl text-xs">
              <button
                onClick={() => setAnalysisMode("monthly_avg")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  analysisMode === "monthly_avg"
                    ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
                title="All-time normalized monthly average"
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>Monthly Avg</span>
              </button>
              <button
                onClick={() => setAnalysisMode("all_time")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  analysisMode === "all_time"
                    ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
                title="Cumulative all-time history"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>All-Time Total</span>
              </button>
              <button
                onClick={() => setAnalysisMode("period")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  analysisMode === "period"
                    ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
                title="Filtered to selected dashboard period"
              >
                <span>Current Period</span>
              </button>
            </div>

            {/* Metric Mode Toggle (Volume vs Density) */}
            <div className="flex items-center gap-1 bg-slate-200/70 dark:bg-slate-800/80 p-0.5 rounded-xl text-xs">
              <button
                onClick={() => setMetric("volume")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  metric === "volume"
                    ? "bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                <Coins className="w-3.5 h-3.5" />
                <span>Volume ($)</span>
              </button>
              <button
                onClick={() => setMetric("transactions")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  metric === "transactions"
                    ? "bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                <span>Density (Orders)</span>
              </button>
            </div>
          </div>
        </div>
      </CardHeader>

      {/* Main Heatmap Chart Content */}
      <CardContent className="p-4 sm:p-6">
        <div className="h-[240px] sm:h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="4 4"
                stroke="#334155"
                opacity={0.2}
                vertical={false}
              />
              <XAxis
                dataKey="label_12h"
                stroke="#94a3b8"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                interval={1}
              />
              <YAxis
                stroke="#94a3b8"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) =>
                  metric === "volume"
                    ? `$${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`
                    : `${val}`
                }
              />
              <Tooltip
                content={
                  <CustomHourlyTooltip
                    channel={channel}
                    analysisMode={analysisMode}
                    metric={metric}
                  />
                }
              />
              <Bar dataKey="activeMetricValue" radius={[4, 4, 0, 0]} maxBarSize={28}>
                {chartData.map((entry, index) => {
                  const isPeak =
                    peakHour &&
                    entry.hour === peakHour.hour &&
                    entry.activeMetricValue > 0;
                  const ratio = entry.activeMetricValue / maxMetricVal;

                  let fill = "#818CF8"; // default soft indigo
                  if (isPeak) {
                    fill = "#F59E0B"; // Amber Gold for Peak Hour
                  } else if (ratio > 0.65) {
                    fill = channel === "preorder" ? "#059669" : "#4F46E5"; // Deep emerald or deep indigo
                  } else if (ratio > 0.3) {
                    fill = channel === "preorder" ? "#34D399" : "#6366F1"; // Medium emerald or indigo
                  } else if (entry.activeMetricValue === 0) {
                    fill = "#E2E8F0"; // Slate for no traffic
                  }

                  return <Cell key={`cell-${index}`} fill={fill} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Legend & Actionable Operational Guidance */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              Peak Rush Hour
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
              High Density (&gt;65%)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-400" />
              Moderate Traffic
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
              Quiet / Off-Hours
            </span>
          </div>

          <div className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1 rounded-lg border border-slate-200/60 dark:border-slate-700/60 text-[11px]">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>
              {channel === "preorder"
                ? "Preorders peak around lunch (12 PM) and late evening. Schedule fulfillment & confirmation calls during these hours."
                : channel === "store"
                ? "Physical foot traffic peaks from 6 PM - 8 PM. Ensure maximum cashier & sales floor staff coverage."
                : "Omni-channel volume surges in the evening. Align both cashier registers and online order processing."}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
