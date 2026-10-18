"use client";

import React, { useState } from 'react';
import {
  ImageIcon,
  ExternalLink,
  BarChart3,
  Table as TableIcon,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import { resolveProductImage } from '@/lib/ai/tools/analytics/product-search';

/**
 * Rich Content Renderer (v0 / Modern AI Agent Typography)
 * Transforms markdown into clean, modern, and beautifully structured elements:
 * - Interactive markdown tables
 * - Currency pills (BDT / ৳)
 * - Numbered and bulleted lists
 * - Markdown links and photo preview badges
 * - Inline code & callouts
 */

function formatInline(text: string): React.ReactNode {
  // Pattern matching: **bold**, `code`, markdown links [label](url), images ![alt](url), and currency amounts (৳1,200)
  const tokens = text.split(/(\*\*.*?\*\*|`.*?`|!?\[.*?\]\(.*?\)|৳\s?[\d,]+(?:\.\d+)?)/g);

  return tokens.map((part, index) => {
    // Bold text
    if (part.startsWith('**') && part.endsWith('**')) {
      const boldText = part.slice(2, -2);
      return (
        <strong key={index} className="font-semibold text-slate-900 dark:text-zinc-100">
          {boldText}
        </strong>
      );
    }

    // Inline Code
    if (part.startsWith('`') && part.endsWith('`')) {
      const codeText = part.slice(1, -1);
      return (
        <code
          key={index}
          className="font-mono text-[11px] px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 border border-slate-200/60 dark:border-zinc-700/60"
        >
          {codeText}
        </code>
      );
    }

    // Markdown Links or Image links: [label](url) or ![alt](url)
    const linkMatch = part.match(/^(!?)\[(.*?)\]\((.*?)\)$/);
    if (linkMatch) {
      const isImgTag = linkMatch[1] === '!';
      const label = linkMatch[2];
      const url = linkMatch[3];
      const isPhotoLink =
        isImgTag ||
        label.toLowerCase() === 'view' ||
        url.includes('/media/') ||
        /\.(webp|png|jpe?g|gif|svg)$/i.test(url);

      if (isPhotoLink) {
        return (
          <span
            key={index}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-indigo-50/80 dark:bg-indigo-950/50 border border-indigo-200/60 dark:border-indigo-800/60 text-indigo-600 dark:text-indigo-400 font-medium text-[10px]"
            title={url}
          >
            <ImageIcon className="h-2.5 w-2.5" />
            <span>Product Photo</span>
          </span>
        );
      }

      return (
        <a
          key={index}
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-0.5 text-indigo-600 dark:text-indigo-400 underline underline-offset-2 hover:text-indigo-700 font-medium text-xs transition-colors"
        >
          <span>{label || 'Link'}</span>
          <ExternalLink className="h-2.5 w-2.5" />
        </a>
      );
    }

    // Currency Highlight (৳ / BDT)
    if (/^৳/.test(part)) {
      return (
        <span
          key={index}
          className="inline-flex items-center font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded-md text-[11px] border border-emerald-200/60 dark:border-emerald-800/40"
        >
          {part}
        </span>
      );
    }

    return part;
  });
}


interface RichTableProps {
  headers: string[];
  rows: string[][];
}

function RichTable({ headers, rows }: RichTableProps) {
  const [viewMode, setViewMode] = useState<'table' | 'graph'>('table');
  const [selectedMetric, setSelectedMetric] = useState<'stock' | 'price' | 'value'>('stock');

  // Detect column indexes
  const productColIdx = headers.findIndex((h) =>
    /product|item|title|name|apparel|article/i.test(h)
  );
  const catColIdx = headers.findIndex((h) =>
    /category|type|dept|department/i.test(h)
  );
  const priceColIdx = headers.findIndex((h) =>
    /price|cost|mrp|rate|amount|৳/i.test(h)
  );
  const stockColIdx = headers.findIndex((h) =>
    /stock|qty|quantity|units|count/i.test(h)
  );
  const statusColIdx = headers.findIndex((h) =>
    /status|health|condition/i.test(h)
  );
  const imageColIdx = headers.findIndex((h) =>
    /image|photo|pic|thumbnail|preview/i.test(h)
  );

  // If no explicit product column, but stock or status exist and headers length >= 2, assume col 0 is product/item
  const isProductTable =
    productColIdx !== -1 ||
    (stockColIdx !== -1 && headers.length >= 2) ||
    (statusColIdx !== -1 && headers.length >= 2);
  const effectiveProductColIdx = productColIdx !== -1 ? productColIdx : isProductTable ? 0 : -1;

  // Process and normalize rows
  const parsedRows = rows.map((row, rIdx) => {
    const rawProductText =
      effectiveProductColIdx !== -1 && row[effectiveProductColIdx]
        ? row[effectiveProductColIdx]
        : '';
    const categoryText =
      catColIdx !== -1 && row[catColIdx] ? row[catColIdx] : '';
    const priceText =
      priceColIdx !== -1 && row[priceColIdx] ? row[priceColIdx] : '';
    const stockText =
      stockColIdx !== -1 && row[stockColIdx] ? row[stockColIdx] : '';
    const statusText =
      statusColIdx !== -1 && row[statusColIdx] ? row[statusColIdx] : '';

    // Extract variants in parentheses e.g. "(x2 variants)"
    let cleanName = rawProductText;
    let variantText = '';
    const variantMatch = rawProductText.match(/\((.*?variant.*?|\d+\s*variants?)\)/i);
    if (variantMatch) {
      variantText = variantMatch[1];
      cleanName = rawProductText.replace(/\((.*?variant.*?|\d+\s*variants?)\)/i, '').trim();
    }

    // Check if row has an explicit image URL
    let explicitImg: string | null = null;
    if (imageColIdx !== -1 && row[imageColIdx]) {
      const m = row[imageColIdx].match(/\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/);
      if (m) explicitImg = m[1];
      else if (/^(https?:\/\/|\/)/.test(row[imageColIdx])) explicitImg = row[imageColIdx];
    }
    if (!explicitImg) {
      for (const cell of row) {
        const m = cell.match(/\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/);
        if (m && (m[1].includes('/media/') || /\.(webp|png|jpe?g|gif|svg)$/i.test(m[1]))) {
          explicitImg = m[1];
          break;
        }
      }
    }

    const resolvedImg = resolveProductImage(cleanName, explicitImg, categoryText);

    // Parse Stock Number(s)
    let totalStock = 0;
    const stockNumbers = stockText.match(/-?\d+/g);
    if (stockNumbers && stockNumbers.length > 0) {
      totalStock = stockNumbers.reduce((sum, n) => sum + parseInt(n, 10), 0);
    }

    // Parse Price Number
    let parsedPrice = 0;
    const priceNumbers = priceText.match(/\d+(?:\.\d+)?/g);
    if (priceNumbers && priceNumbers.length > 0) {
      parsedPrice = parseFloat(priceNumbers[0]);
    }

    // Normalized Status
    let normalizedStatus = statusText.trim().toLowerCase();
    if (!normalizedStatus) {
      if (stockColIdx !== -1) {
        if (totalStock === 0) normalizedStatus = 'out of stock';
        else if (totalStock < 5) normalizedStatus = 'low stock';
        else normalizedStatus = 'healthy';
      }
    }

    const shortName =
      rows.length > 7
        ? `#${rIdx + 1}`
        : cleanName.length > 12
        ? `${cleanName.slice(0, 10)}…`
        : cleanName;

    return {
      rawRow: row,
      cleanName,
      shortName,
      variantText,
      resolvedImg,
      categoryText,
      priceText,
      stockText,
      statusText,
      totalStock,
      parsedPrice,
      value: totalStock * parsedPrice,
      normalizedStatus,
    };
  });

  // Check if quantitative graph analysis is viable
  const hasStockData = stockColIdx !== -1 || parsedRows.some((r) => r.totalStock > 0);
  const hasPriceData = priceColIdx !== -1 || parsedRows.some((r) => r.parsedPrice > 0);
  const hasNumericData = hasStockData || hasPriceData;

  // Aggregate KPI stats
  const totalUnits = parsedRows.reduce((acc, r) => acc + (r.totalStock > 0 ? r.totalStock : 0), 0);
  const outOfStockCount = parsedRows.filter((r) => r.totalStock === 0 || r.normalizedStatus.includes('out')).length;
  const totalValuation = parsedRows.reduce((acc, r) => acc + r.value, 0);

  // Chart data formatting
  const chartData = parsedRows.map((item) => {
    let barColor = '#6366F1';
    if (selectedMetric === 'stock') {
      if (item.totalStock === 0 || item.normalizedStatus.includes('out')) {
        barColor = '#F43F5E'; // Rose
      } else if (item.totalStock < 5 || item.normalizedStatus.includes('low')) {
        barColor = '#F59E0B'; // Amber
      } else {
        barColor = '#10B981'; // Emerald
      }
    } else if (selectedMetric === 'price') {
      barColor = '#6366F1'; // Indigo
    } else {
      barColor = '#3B82F6'; // Blue
    }

    return {
      name: item.cleanName,
      shortName: item.shortName,
      stock: item.totalStock,
      price: item.parsedPrice,
      value: item.value,
      category: item.categoryText,
      status: item.statusText || item.normalizedStatus,
      image: item.resolvedImg,
      color: barColor,
    };
  });

  return (
    <div className="my-3 overflow-hidden rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/90 shadow-sm backdrop-blur-xs">
      {/* Table & Graph Header with View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50/90 dark:bg-zinc-900/95 border-b border-slate-200/80 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/60 dark:border-indigo-800/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            {viewMode === 'table' ? <TableIcon className="h-3.5 w-3.5" /> : <BarChart3 className="h-3.5 w-3.5" />}
          </div>
          <div>
            <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 tracking-tight">
              {isProductTable ? 'Inventory Product Summary' : 'Data Overview'}
            </span>
            <span className="ml-1.5 text-[10px] text-slate-400 dark:text-zinc-500 font-medium">
              ({rows.length} {rows.length === 1 ? 'item' : 'items'})
            </span>
          </div>
        </div>

        {/* View Mode Toggle Pill */}
        {hasNumericData && (
          <div className="flex items-center gap-1 bg-slate-200/60 dark:bg-zinc-800/80 p-0.5 rounded-lg border border-slate-300/40 dark:border-zinc-700/50">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
            >
              <TableIcon className="h-3 w-3" />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('graph')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                viewMode === 'graph'
                  ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
            >
              <BarChart3 className="h-3 w-3" />
              <span>Graph Chart</span>
            </button>
          </div>
        )}
      </div>

      {/* GRAPH CHART VIEW */}
      {viewMode === 'graph' && hasNumericData ? (
        <div className="p-3.5 bg-gradient-to-b from-slate-50/40 via-white to-slate-50/20 dark:from-zinc-900/60 dark:via-zinc-900/90 dark:to-zinc-900/60 space-y-3">
          {/* Metric Selector Chips */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5">
              {hasStockData && (
                <button
                  type="button"
                  onClick={() => setSelectedMetric('stock')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                    selectedMetric === 'stock'
                      ? 'bg-indigo-50 dark:bg-indigo-950/70 border-indigo-300 dark:border-indigo-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                      : 'bg-white dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-400 hover:bg-slate-50'
                  }`}
                >
                  📦 Stock Units
                </button>
              )}
              {hasPriceData && (
                <button
                  type="button"
                  onClick={() => setSelectedMetric('price')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                    selectedMetric === 'price'
                      ? 'bg-indigo-50 dark:bg-indigo-950/70 border-indigo-300 dark:border-indigo-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                      : 'bg-white dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-400 hover:bg-slate-50'
                  }`}
                >
                  💰 Unit Price (৳)
                </button>
              )}
              {hasStockData && hasPriceData && totalValuation > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedMetric('value')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                    selectedMetric === 'value'
                      ? 'bg-indigo-50 dark:bg-indigo-950/70 border-indigo-300 dark:border-indigo-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                      : 'bg-white dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-400 hover:bg-slate-50'
                  }`}
                >
                  💎 Inventory Value (৳)
                </button>
              )}
            </div>

            <span className="text-[10px] text-slate-400 font-medium">
              Hover bars for item metrics
            </span>
          </div>

          {/* Recharts Bar Chart */}
          <div className="h-56 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -15, bottom: 25 }}>
                <XAxis
                  dataKey="shortName"
                  tick={{ fontSize: 10, fill: '#94A3B8' }}
                  interval={0}
                  angle={rows.length > 7 ? 0 : -15}
                  textAnchor={rows.length > 7 ? "middle" : "end"}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#94A3B8' }}
                  tickFormatter={(val) =>
                    selectedMetric === 'stock'
                      ? `${val}`
                      : val >= 1000
                      ? `৳${(val / 1000).toFixed(0)}k`
                      : `৳${val}`
                  }
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const item = payload[0].payload;
                    return (
                      <div className="rounded-xl border border-slate-200/90 dark:border-zinc-700 bg-white/95 dark:bg-zinc-900/95 p-2.5 shadow-xl backdrop-blur-md text-xs space-y-2 min-w-[210px] z-50">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-9 h-9 rounded-lg object-cover border border-slate-200/80 dark:border-zinc-700 shrink-0"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = '/products/casual-fashion-style.png';
                            }}
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 dark:text-zinc-100 truncate text-xs">
                              {item.name}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-zinc-400">
                              {item.category || 'Apparel'}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-zinc-800 text-[11px]">
                          <div>
                            <span className="text-[10px] text-slate-400 block">Stock Level</span>
                            <span
                              className={`font-bold ${
                                item.stock === 0 ? 'text-rose-500' : 'text-slate-800 dark:text-zinc-200'
                              }`}
                            >
                              {item.stock} pcs
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">Selling Price</span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">
                              ৳{Number(item.price).toLocaleString()}
                            </span>
                          </div>
                        </div>

                        {item.status && (
                          <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 pt-0.5">
                            Status: {item.status}
                          </div>
                        )}
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey={selectedMetric}
                  radius={[6, 6, 0, 0]}
                  animationDuration={800}
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Quick KPI Strip underneath Chart */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/60 dark:border-zinc-800/80 text-center">
            <div className="p-2 rounded-xl bg-slate-100/70 dark:bg-zinc-800/50">
              <span className="text-[10px] text-slate-400 block">Total Units</span>
              <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">{totalUnits} pcs</span>
            </div>
            <div
              className={`p-2 rounded-xl ${
                outOfStockCount > 0
                  ? 'bg-rose-50/80 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400'
                  : 'bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
              }`}
            >
              <span className="text-[10px] opacity-80 block">Out of Stock</span>
              <span className="text-xs font-bold">{outOfStockCount} items</span>
            </div>
            <div className="p-2 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/50">
              <span className="text-[10px] text-indigo-600/80 dark:text-indigo-400/80 block">Total Valuation</span>
              <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                ৳{totalValuation.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* TABLE VIEW (WITH CRISP PRODUCT PHOTOS) */
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left text-xs border-collapse">
            {headers.length > 0 && (
              <thead>
                <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50/90 dark:bg-zinc-900/90 text-slate-500 dark:text-zinc-400 text-[10px] uppercase font-semibold tracking-wider">
                  {headers.map((h, hIdx) => {
                    // Hide duplicate explicit image column if we render photo with product name
                    if (imageColIdx === hIdx && effectiveProductColIdx !== -1) return null;
                    return (
                      <th key={hIdx} className="px-3.5 py-2.5">
                        {h}
                      </th>
                    );
                  })}
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60">
              {parsedRows.map((parsed, rIdx) => (
                <tr
                  key={rIdx}
                  className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors group"
                >
                  {parsed.rawRow.map((cell, cIdx) => {
                    // Skip separate image column since it's already embedded in product column
                    if (imageColIdx === cIdx && effectiveProductColIdx !== -1) return null;

                    // 1. PRODUCT COLUMN: Render high-res thumbnail photo alongside product name!
                    if (cIdx === effectiveProductColIdx && isProductTable) {
                      return (
                        <td key={cIdx} className="px-3.5 py-2.5 text-slate-800 dark:text-zinc-200">
                          <div className="flex items-center gap-2.5 min-w-[210px]">
                            {/* Product Image Thumbnail */}
                            <div className="relative w-10 h-10 rounded-xl overflow-hidden shrink-0 border border-slate-200/90 dark:border-zinc-700/80 bg-slate-100 dark:bg-zinc-800 shadow-2xs group-hover:scale-105 transition-transform">
                              <img
                                src={parsed.resolvedImg}
                                alt={parsed.cleanName}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = '/products/casual-fashion-style.png';
                                }}
                              />
                            </div>

                            {/* Product Title & Variant Badge */}
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold text-slate-900 dark:text-zinc-100 leading-snug line-clamp-2 text-xs">
                                {parsed.cleanName}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                {parsed.variantText && (
                                  <span className="inline-flex items-center px-1.5 py-0.2 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-medium text-[9px] border border-indigo-200/50 dark:border-indigo-800/50">
                                    {parsed.variantText}
                                  </span>
                                )}
                                {catColIdx === -1 && parsed.categoryText && (
                                  <span className="text-[10px] text-slate-400 dark:text-zinc-500">
                                    {parsed.categoryText}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                      );
                    }

                    // 2. CATEGORY COLUMN
                    if (cIdx === catColIdx) {
                      return (
                        <td key={cIdx} className="px-3.5 py-2.5">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 dark:bg-zinc-800 text-[10px] font-semibold text-slate-600 dark:text-zinc-400 uppercase tracking-wide">
                            {cell}
                          </span>
                        </td>
                      );
                    }

                    // 3. PRICE COLUMN
                    if (cIdx === priceColIdx) {
                      return (
                        <td key={cIdx} className="px-3.5 py-2.5">
                          <span className="inline-flex items-center font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md text-[11px] border border-emerald-200/60 dark:border-emerald-800/40">
                            {cell}
                          </span>
                        </td>
                      );
                    }

                    // 4. STOCK COLUMN
                    if (cIdx === stockColIdx) {
                      const isOutOfStock = parsed.totalStock === 0 || /^\s*0\s*$/.test(cell);
                      return (
                        <td key={cIdx} className="px-3.5 py-2.5">
                          {isOutOfStock ? (
                            <span className="inline-flex items-center font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-md text-[11px] border border-rose-200/60 dark:border-rose-800/40">
                              0 (Out of stock)
                            </span>
                          ) : cell.includes(',') ? (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-900 dark:text-zinc-100 text-[11px]">
                                {parsed.totalStock} total
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                ({cell})
                              </span>
                            </div>
                          ) : (
                            <span className="font-semibold text-slate-800 dark:text-zinc-200 text-xs">
                              {cell}
                            </span>
                          )}
                        </td>
                      );
                    }

                    // 5. STATUS COLUMN
                    if (cIdx === statusColIdx) {
                      const lowerStatus = cell.trim().toLowerCase();
                      if (lowerStatus.includes('healthy') || lowerStatus.includes('in stock')) {
                        return (
                          <td key={cIdx} className="px-3.5 py-2.5">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-400 font-semibold text-[10px] shadow-2xs">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              Healthy
                            </span>
                          </td>
                        );
                      }
                      if (lowerStatus.includes('out') || lowerStatus.includes('critical')) {
                        return (
                          <td key={cIdx} className="px-3.5 py-2.5">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 border border-rose-200/80 dark:border-rose-800/80 text-rose-700 dark:text-rose-400 font-bold text-[10px] shadow-2xs">
                              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                              Out of Stock
                            </span>
                          </td>
                        );
                      }
                      if (lowerStatus.includes('low')) {
                        return (
                          <td key={cIdx} className="px-3.5 py-2.5">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800/80 text-amber-700 dark:text-amber-400 font-semibold text-[10px] shadow-2xs">
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                              Low Stock
                            </span>
                          </td>
                        );
                      }
                      // Mixed or generic status
                      return (
                        <td key={cIdx} className="px-3.5 py-2.5">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/80 text-indigo-700 dark:text-indigo-400 font-semibold text-[10px] shadow-2xs">
                            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                            {cell}
                          </span>
                        </td>
                      );
                    }

                    // Default cell formatting
                    return (
                      <td key={cIdx} className="px-3.5 py-2.5 text-slate-700 dark:text-zinc-200">
                        {formatInline(cell)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Table Footer observation banner */}
      {outOfStockCount > 0 && viewMode === 'table' && (
        <div className="flex items-center justify-between px-3.5 py-2 bg-rose-50/50 dark:bg-rose-950/20 border-t border-rose-100 dark:border-rose-950/40 text-xs">
          <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400 font-medium text-[11px]">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>
              <strong>{outOfStockCount}</strong> {outOfStockCount === 1 ? 'item is' : 'items are'} out of stock (Stock = 0)
            </span>
          </div>
          {hasNumericData && (
            <button
              type="button"
              onClick={() => setViewMode('graph')}
              className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>View chart breakdown</span>
              <BarChart3 className="h-2.5 w-2.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function RichContent({ content }: { content: string }) {
  if (!content) return null;

  const rawLines = content.split('\n');
  const elements: React.ReactNode[] = [];

  let listItems: React.ReactNode[] = [];
  let tableRows: string[][] = [];
  let tableHeaders: string[] = [];
  let isInTable = false;

  const flushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`list-${elements.length}`} className="my-2.5 space-y-1.5 pl-0.5">
          {listItems}
        </ul>
      );
      listItems = [];
    }
  };

  const flushTable = () => {
    if (tableHeaders.length > 0 || tableRows.length > 0) {
      elements.push(
        <RichTable key={`table-${elements.length}`} headers={tableHeaders} rows={tableRows} />
      );
      tableHeaders = [];
      tableRows = [];
      isInTable = false;
    }
  };

  rawLines.forEach((rawLine, index) => {
    const line = rawLine.trim();

    // Table line: starts and ends with | or contains |
    if (line.startsWith('|') && line.endsWith('|')) {
      flushList();
      const cells = line
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim());

      // If it's a separator line like | :--- | :--- |
      if (cells.every((c) => /^:?-+:?$/.test(c))) {
        isInTable = true;
        return;
      }

      if (!isInTable && tableHeaders.length === 0) {
        tableHeaders = cells;
      } else {
        tableRows.push(cells);
      }
      return;
    } else {
      flushTable();
    }

    if (!line) {
      flushList();
      return;
    }

    // Heading 2 or 3
    if (line.startsWith('### ') || line.startsWith('## ') || line.startsWith('# ')) {
      flushList();
      const title = line.replace(/^#+\s*/, '');
      elements.push(
        <h4
          key={`header-${index}`}
          className="text-[13px] font-bold tracking-tight text-slate-900 dark:text-zinc-100 mt-3 mb-1.5 flex items-center gap-1.5"
        >
          {formatInline(title)}
        </h4>
      );
      return;
    }

    // Bullet list items
    if (line.startsWith('- ') || line.startsWith('* ')) {
      const bulletContent = line.slice(2);
      listItems.push(
        <li key={`li-${index}`} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-zinc-300">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400 mt-1.5 shrink-0 shadow-xs" />
          <div className="flex-1 leading-relaxed">{formatInline(bulletContent)}</div>
        </li>
      );
      return;
    }

    // Numbered list items
    const numberedMatch = line.match(/^(\d+)\.\s+(.*)$/);
    if (numberedMatch) {
      const num = numberedMatch[1];
      const itemContent = numberedMatch[2];
      listItems.push(
        <li key={`num-${index}`} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-zinc-300">
          <span className="h-4 w-4 rounded-md bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/60 dark:border-indigo-800/60 text-indigo-600 dark:text-indigo-400 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
            {num}
          </span>
          <div className="flex-1 leading-relaxed">{formatInline(itemContent)}</div>
        </li>
      );
      return;
    }

    flushList();

    // Regular paragraph line
    elements.push(
      <p key={`p-${index}`} className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed my-1">
        {formatInline(line)}
      </p>
    );
  });

  flushList();
  flushTable();

  return <div className="space-y-1">{elements}</div>;
}
