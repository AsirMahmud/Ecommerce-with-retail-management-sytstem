"use client";

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Package,
  ShoppingBag,
  ExternalLink,
  Copy,
  Check,
  TrendingUp,
  Tag,
  Layers,
  AlertCircle,
  Percent,
  Eye,
  Boxes,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { TorongoIcon } from '../torongo-icon';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useAICopilot } from '@/contexts/ai-copilot-context';
import { resolveProductImage } from '@/lib/ai/tools/analytics/product-search';

export interface ProductShowcaseItem {
  id: number | string;
  name: string;
  sku: string;
  barcode?: string;
  category_name?: string;
  selling_price: number;
  cost_price?: number;
  stock_quantity: number;
  image?: string | null;
  variations_count?: number;
  total_sales?: number;
  quantity_sold?: number;
  tied_capital?: number;
  action_advice?: string;
}

export interface ProductShowcasePayload {
  title?: string;
  products: ProductShowcaseItem[];
}

export function ProductShowcaseCard({ payload }: { payload: ProductShowcasePayload }) {
  const router = useRouter();
  const { sendMessage } = useAICopilot();
  const [copiedSku, setCopiedSku] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<ProductShowcaseItem | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchDeltaX, setTouchDeltaX] = useState<number>(0);

  const products = payload?.products || [];
  if (products.length === 0) return null;

  const handlePrev = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : products.length - 1));
  };

  const handleNext = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCurrentIndex((prev) => (prev < products.length - 1 ? prev + 1 : 0));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
    setTouchDeltaX(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    setTouchDeltaX(e.touches[0].clientX - touchStartX);
  };

  const handleTouchEnd = () => {
    if (touchStartX !== null) {
      if (touchDeltaX < -40) {
        handleNext();
      } else if (touchDeltaX > 40) {
        handlePrev();
      }
    }
    setTouchStartX(null);
    setTouchDeltaX(0);
  };

  const handleCopySku = (sku: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(sku);
    setCopiedSku(sku);
    setTimeout(() => setCopiedSku(null), 1800);
  };

  const handleSellAtPos = (product: ProductShowcaseItem, e: React.MouseEvent) => {
    e.stopPropagation();
    sendMessage(`Sell 1 unit of "${product.name}" (SKU: ${product.sku}) at POS counter for ৳${product.selling_price}`);
  };

  const handleInspectDetails = (product: ProductShowcaseItem, e: React.MouseEvent) => {
    e.stopPropagation();
    sendMessage(`Show detailed sales and inventory analysis for "${product.name}"`);
  };

  const handleClearanceAction = (product: ProductShowcaseItem, e: React.MouseEvent) => {
    e.stopPropagation();
    sendMessage(`Apply a 15% clearance discount on "${product.name}" (SKU: ${product.sku}) to recover ৳${product.tied_capital?.toLocaleString()} in tied capital`);
  };

  return (
    <div className="my-2.5 space-y-2 w-full max-w-full">
      {/* Slider Top Bar: Title & Navigation Controls */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-zinc-200 min-w-0">
          <TorongoIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{payload.title || `Found ${products.length} Products`}</span>
        </div>

        {products.length > 1 && (
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] font-mono font-semibold text-slate-600 dark:text-zinc-300 bg-slate-100 dark:bg-zinc-800/80 px-2 py-0.5 rounded-full border border-slate-200/60 dark:border-zinc-700/60">
              {currentIndex + 1} / {products.length}
            </span>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={handlePrev}
                className="h-6 w-6 rounded-full border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 shadow-2xs hover:bg-slate-50 hover:text-indigo-600 p-0 cursor-pointer"
                title="Previous product"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={handleNext}
                className="h-6 w-6 rounded-full border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 shadow-2xs hover:bg-slate-50 hover:text-indigo-600 p-0 cursor-pointer"
                title="Next product"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* True Carousel Slider Container */}
      <div
        className="relative w-full overflow-hidden rounded-2xl select-none"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex w-full transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
        >
          {products.map((p, idx) => {
            const isLowStock = p.stock_quantity > 0 && p.stock_quantity <= 10;
            const isOutOfStock = p.stock_quantity <= 0;
            const isDeadStock = p.tied_capital !== undefined && p.tied_capital > 0;
            const marginPercent =
              p.cost_price && p.selling_price && p.selling_price > 0
                ? Math.round(((p.selling_price - p.cost_price) / p.selling_price) * 100)
                : null;
            const resolvedImg = resolveProductImage(p.name, p.image, p.category_name);

            return (
              <div key={p.id} className="w-full shrink-0">
                <div className="relative flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-all overflow-hidden w-full">
                  {/* Product Visual Header (Guaranteed Visible Photo) */}
                  <div
                    onClick={() => setSelectedProduct(p)}
                    className="group/photo cursor-pointer relative h-44 w-full bg-slate-100 dark:bg-slate-950 flex items-center justify-center overflow-hidden border-b border-slate-100 dark:border-slate-800"
                    title="Click photo to view product details"
                  >
                    <img
                      src={resolvedImg}
                      alt={p.name}
                      className="w-full h-full object-cover group-hover/photo:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        const target = e.currentTarget;
                        const fallback = resolveProductImage(p.name, null, p.category_name);
                        if (target.src !== fallback && !target.src.endsWith(fallback)) {
                          target.src = fallback;
                        } else if (!target.src.includes('/products/casual-fashion-style.png')) {
                          target.src = '/products/casual-fashion-style.png';
                        }
                      }}
                    />

                    {/* Hover Quick View Overlay */}
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] opacity-0 group-hover/photo:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-[11px] font-semibold">
                      <Eye className="h-3.5 w-3.5" />
                      <span>View Details</span>
                    </div>

                    {/* Top-Left Category Badge */}
                    <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs border border-slate-200/60 dark:border-slate-700/60 text-[9px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1 shadow-2xs">
                      <Tag className="h-2.5 w-2.5 text-indigo-500" />
                      <span className="truncate max-w-[120px]">{p.category_name || 'Apparel'}</span>
                    </div>

                    {/* Top-Right Stock Badge */}
                    <div className="absolute top-2.5 right-2.5">
                      {isDeadStock ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold shadow-2xs flex items-center gap-1">
                          <AlertCircle className="h-2.5 w-2.5" />
                          <span>Dead Stock</span>
                        </span>
                      ) : isOutOfStock ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold shadow-2xs">
                          Out of Stock
                        </span>
                      ) : isLowStock ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[9px] font-bold shadow-2xs animate-pulse">
                          Low: {p.stock_quantity} left
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[9px] font-bold shadow-2xs">
                          Stock: {p.stock_quantity}
                        </span>
                      )}
                    </div>

                    {/* Bottom-Right Item Index Indicator */}
                    {products.length > 1 && (
                      <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-[9px] font-mono font-medium text-white shadow-xs">
                        {idx + 1} of {products.length}
                      </div>
                    )}
                  </div>

              {/* Card Body */}
              <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  {/* SKU & Barcode Row */}
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                    <button
                      onClick={(e) => handleCopySku(p.sku, e)}
                      className="font-mono hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 group/sku"
                      title="Click to copy SKU"
                    >
                      <span>{p.sku}</span>
                      {copiedSku === p.sku ? (
                        <Check className="h-2.5 w-2.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-2.5 w-2.5 opacity-60 group-hover/sku:opacity-100" />
                      )}
                    </button>

                    {p.variations_count ? (
                      <span className="flex items-center gap-0.5 text-slate-400">
                        <Layers className="h-2.5 w-2.5" />
                        <span>{p.variations_count} sizes</span>
                      </span>
                    ) : null}
                  </div>

                  {/* Title (Clickable for Quick View) */}
                  <h4
                    onClick={() => setSelectedProduct(p)}
                    className="font-semibold text-xs text-slate-900 dark:text-slate-100 leading-snug line-clamp-2 cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    title="Click to view product details"
                  >
                    {p.name}
                  </h4>
                </div>

                {/* Pricing & Performance Stats */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-1.5">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400">Price: </span>
                      <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                        ৳{p.selling_price.toLocaleString()}
                      </span>
                    </div>

                    {marginPercent !== null && !isDeadStock && (
                      <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded-md border border-emerald-200/50 dark:border-emerald-800/50">
                        {marginPercent}% Margin
                      </span>
                    )}
                  </div>

                  {/* Dead Stock Tied Capital Tag */}
                  {p.tied_capital !== undefined && p.tied_capital > 0 && (
                    <div className="flex items-center gap-1.5 text-[10px] text-rose-700 dark:text-rose-300 font-semibold bg-rose-50 dark:bg-rose-950/60 px-2 py-1 rounded-lg border border-rose-200/80 dark:border-rose-900/60">
                      <AlertCircle className="h-3 w-3 text-rose-500 shrink-0" />
                      <span className="truncate">
                        ৳{p.tied_capital.toLocaleString()} Tied Capital
                      </span>
                    </div>
                  )}

                  {/* Monthly Sales Trophy Tag if available */}
                  {p.quantity_sold !== undefined && p.quantity_sold > 0 && (
                    <div className="flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-400 font-medium bg-amber-50 dark:bg-amber-950/40 px-2 py-1 rounded-lg border border-amber-200/60 dark:border-amber-800/60">
                      <TrendingUp className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        <strong>{p.quantity_sold} sold</strong> • ৳{p.total_sales?.toLocaleString()} this month
                      </span>
                    </div>
                  )}
                </div>

                {/* Action Buttons Row */}
                <div className="pt-2 flex items-center gap-1.5">
                  {/* Dedicated View Details Option */}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedProduct(p);
                    }}
                    className="h-7 text-[10px] font-semibold border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/50 rounded-lg px-2 gap-1 shrink-0"
                    title="View complete product details"
                  >
                    <Eye className="h-3 w-3" />
                    <span>View Details</span>
                  </Button>

                  {/* Operational Action Button */}
                  {isDeadStock ? (
                    <Button
                      size="sm"
                      onClick={(e) => handleClearanceAction(p, e)}
                      className="flex-1 h-7 text-[10px] font-medium bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 text-white rounded-lg shadow-2xs gap-1"
                    >
                      <Percent className="h-3 w-3" />
                      <span>Clearance</span>
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={(e) => handleSellAtPos(p, e)}
                      className="flex-1 h-7 text-[10px] font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-2xs gap-1"
                    >
                      <ShoppingBag className="h-3 w-3" />
                      <span>POS Sale</span>
                    </Button>
                  )}

                  {/* Quick Link to full Inventory page */}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      router.push(`/inventory/products/${p.id}`);
                    }}
                    className="h-7 w-7 p-0 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg shrink-0"
                    title="Open in full inventory page"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>

      {/* Floating Side Arrow Left (Overlay on slider viewport) */}
      {products.length > 1 && (
        <button
          type="button"
          onClick={handlePrev}
          className="absolute left-2.5 top-[88px] -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white shadow-xl flex items-center justify-center backdrop-blur-xs transition-all active:scale-90 cursor-pointer border border-white/20"
          title="Previous product"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      )}

      {/* Floating Side Arrow Right (Overlay on slider viewport) */}
      {products.length > 1 && (
        <button
          type="button"
          onClick={handleNext}
          className="absolute right-2.5 top-[88px] -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white shadow-xl flex items-center justify-center backdrop-blur-xs transition-all active:scale-90 cursor-pointer border border-white/20"
          title="Next product"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      )}
    </div>

    {/* Bottom Controls: Direct Pagination Dots & Navigation Hints */}
    {products.length > 1 && (
      <div className="flex items-center justify-between px-1 pt-0.5">
        <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-medium">
          Product {currentIndex + 1} of {products.length}
        </span>

        <div className="flex items-center gap-1.5">
          {products.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                currentIndex === idx
                  ? 'w-6 bg-indigo-600 dark:bg-indigo-400'
                  : 'w-2 bg-slate-300 dark:bg-zinc-700 hover:bg-slate-400 dark:hover:bg-zinc-600'
              }`}
              title={`View product ${idx + 1}`}
            />
          ))}
        </div>
      </div>
    )}

      {/* Product Quick-View Details Dialog */}
      <Dialog open={!!selectedProduct} onOpenChange={(open) => !open && setSelectedProduct(null)}>
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl">
          {selectedProduct && (
            <div>
              {/* Product Photo Banner */}
              <div className="relative h-48 w-full bg-slate-100 dark:bg-slate-950 flex items-center justify-center overflow-hidden border-b border-slate-100 dark:border-slate-800">
                {(() => {
                  const modalImg = resolveProductImage(
                    selectedProduct.name,
                    selectedProduct.image,
                    selectedProduct.category_name
                  );
                  return (
                    <img
                      src={modalImg}
                      alt={selectedProduct.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.currentTarget;
                        const fallback = resolveProductImage(selectedProduct.name, null, selectedProduct.category_name);
                        if (target.src !== fallback && !target.src.endsWith(fallback)) {
                          target.src = fallback;
                        } else if (!target.src.includes('/products/casual-fashion-style.png')) {
                          target.src = '/products/casual-fashion-style.png';
                        }
                      }}
                    />
                  );
                })()}

                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/60 dark:border-slate-700/60 text-[10px] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1 shadow-sm">
                  <Tag className="h-3 w-3 text-indigo-500" />
                  <span>{selectedProduct.category_name || 'Apparel'}</span>
                </div>

                <div className="absolute top-3 right-3">
                  {selectedProduct.tied_capital !== undefined && selectedProduct.tied_capital > 0 ? (
                    <span className="px-2.5 py-1 rounded-full bg-rose-500 text-white text-[10px] font-bold shadow-md flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      <span>Dead Stock</span>
                    </span>
                  ) : selectedProduct.stock_quantity <= 0 ? (
                    <span className="px-2.5 py-1 rounded-full bg-rose-500 text-white text-[10px] font-bold shadow-md">
                      Out of Stock
                    </span>
                  ) : selectedProduct.stock_quantity <= 10 ? (
                    <span className="px-2.5 py-1 rounded-full bg-amber-500 text-white text-[10px] font-bold shadow-md animate-pulse">
                      Low Stock ({selectedProduct.stock_quantity} left)
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500 text-white text-[10px] font-bold shadow-md">
                      Stock: {selectedProduct.stock_quantity} pcs
                    </span>
                  )}
                </div>
              </div>

              {/* Modal Content */}
              <div className="p-5 space-y-4">
                <DialogHeader className="text-left space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-400 flex items-center gap-1">
                      <span>SKU: {selectedProduct.sku}</span>
                      <button
                        onClick={(e) => handleCopySku(selectedProduct.sku, e)}
                        className="hover:text-indigo-600 transition-colors"
                        title="Copy SKU"
                      >
                        {copiedSku === selectedProduct.sku ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </span>
                  </div>
                  <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {selectedProduct.name}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
                    Retail Inventory & Performance Details
                  </DialogDescription>
                </DialogHeader>

                {/* Key Metrics Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block mb-0.5">
                      Selling Price
                    </span>
                    <span className="text-base font-bold text-indigo-600 dark:text-indigo-400">
                      ৳{selectedProduct.selling_price.toLocaleString()}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block mb-0.5">
                      Stock Quantity
                    </span>
                    <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {selectedProduct.stock_quantity} units
                    </span>
                  </div>

                  {selectedProduct.cost_price ? (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block mb-0.5">
                        Cost Price
                      </span>
                      <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        ৳{selectedProduct.cost_price.toLocaleString()}
                      </span>
                    </div>
                  ) : null}

                  {selectedProduct.cost_price && selectedProduct.selling_price ? (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block mb-0.5">
                        Gross Margin
                      </span>
                      <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                        {Math.round(((selectedProduct.selling_price - selectedProduct.cost_price) / selectedProduct.selling_price) * 100)}% Profit
                      </span>
                    </div>
                  ) : null}
                </div>

                {/* Dead Stock / Capital Recovery Note if present */}
                {selectedProduct.tied_capital !== undefined && selectedProduct.tied_capital > 0 && (
                  <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-900/40 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                      <AlertCircle className="h-3.5 w-3.5 text-rose-500" />
                      <span>৳{selectedProduct.tied_capital.toLocaleString()} Capital Tied Up</span>
                    </div>
                    {selectedProduct.action_advice && (
                      <p className="text-[11px] text-rose-600 dark:text-rose-400 leading-relaxed">
                        {selectedProduct.action_advice}
                      </p>
                    )}
                  </div>
                )}

                {/* Action Buttons inside Dialog */}
                <div className="pt-2 flex flex-col sm:flex-row gap-2">
                  <Button
                    onClick={() => {
                      const id = selectedProduct.id;
                      setSelectedProduct(null);
                      router.push(`/inventory/products/${id}`);
                    }}
                    className="flex-1 h-9 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl gap-1.5 shadow-sm"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Open Full Product Page</span>
                  </Button>

                  <Button
                    variant="outline"
                    onClick={(e) => {
                      const prod = selectedProduct;
                      setSelectedProduct(null);
                      handleSellAtPos(prod, e);
                    }}
                    className="h-9 text-xs font-medium border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-indigo-600 rounded-xl gap-1.5"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>POS Checkout</span>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
