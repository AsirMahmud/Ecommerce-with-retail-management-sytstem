"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Package,
  Check,
  Upload,
  AlertCircle,
  TrendingUp,
  Tag,
  ExternalLink,
  Plus,
  X,
  Layers,
  Loader2,
} from 'lucide-react';
import { TorongoIcon } from '../torongo-icon';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCategories, useCreateProduct } from '@/hooks/queries/useInventory';

interface ProductDraftProps {
  payload: {
    action?: string;
    is_ready?: boolean;
    missing_fields?: string[];
    draft_payload: {
      name?: string;
      selling_price?: number;
      cost_price?: number;
      stock_quantity?: number;
      category?: string;
      category_name?: string;
      sku?: string;
      gender?: string;
      size?: string;
      size_type?: string;
    };
  };
  onConfirm: (finalData: any) => void;
}

// High-frequency apparel categories verified in RawStitch inventory
const CURATED_CATEGORIES = [
  'DROP SHOULDER',
  'CASUAL SHIRT',
  'FORMAL SHIRT',
  'Panjabi',
  'DENIM JEANS',
  'Polo T-Shirt',
  'T SHIRT',
  'CARGO PANT',
  'JOGGERS HIGH QUALITY',
  'BANGLADESH JERSSY',
  'Hoodie',
  'Sweater',
];

const QUICK_CATEGORY_CHIPS = [
  'Drop Shoulder',
  'Casual Shirt',
  'Formal Shirt',
  'Panjabi',
  'Denim Jeans',
  'Polo T-Shirt',
  'Cargo Pant',
  'T-Shirt',
];

const GENDERS = ['Men', 'Women', 'Unisex'];
const SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'Free Size'];
const SIZE_TYPES = [
  { value: 'REGULAR', label: 'Regular Fit' },
  { value: 'SLIM_FIT', label: 'Slim Fit' },
  { value: 'OVERSIZED', label: 'Oversized Fit' },
];

export function ProductDraftCard({ payload, onConfirm }: ProductDraftProps) {
  const router = useRouter();
  const initial = payload?.draft_payload || {};

  // Fetch real categories from backend React Query cache
  const { data: dbCategories = [] } = useCategories();

  // Merge database categories with curated fallback apparel categories
  const categoryOptions = useMemo(() => {
    const list: string[] = [];
    if (Array.isArray(dbCategories)) {
      dbCategories.forEach((c: any) => {
        if (c.name && !list.includes(c.name)) list.push(c.name);
      });
    }
    CURATED_CATEGORIES.forEach((c) => {
      if (!list.some((existing) => existing.toLowerCase() === c.toLowerCase())) {
        list.push(c);
      }
    });
    return list;
  }, [dbCategories]);

  const [name, setName] = useState(initial.name || '');
  const [sellingPrice, setSellingPrice] = useState<string>(
    initial.selling_price ? String(initial.selling_price) : ''
  );
  const [costPrice, setCostPrice] = useState<string>(
    initial.cost_price ? String(initial.cost_price) : ''
  );
  const [stockQuantity, setStockQuantity] = useState<number>(
    initial.stock_quantity ?? 10
  );
  const [category, setCategory] = useState<string>(
    initial.category_name || initial.category || 'DROP SHOULDER'
  );
  const [isCustomCategory, setIsCustomCategory] = useState<boolean>(false);
  const [customCategoryName, setCustomCategoryName] = useState<string>('');

  const [gender, setGender] = useState<string>(initial.gender || 'Men');
  const [size, setSize] = useState<string>(initial.size || 'L');
  const [sizeType, setSizeType] = useState<string>(initial.size_type || 'REGULAR');
  const [sku, setSku] = useState<string>(
    initial.sku || `RAW-${(category || 'ITEM').replace(/\s+/g, '').slice(0, 4).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`
  );
  const createProduct = useCreateProduct();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdProduct, setCreatedProduct] = useState<any>(null);

  // Update auto-generated SKU if category changes and SKU was default
  useEffect(() => {
    if (!initial.sku) {
      const catCode = (category || 'ITEM').replace(/\s+/g, '').slice(0, 4).toUpperCase();
      setSku(`RAW-${catCode}-${Math.floor(100 + Math.random() * 900)}`);
    }
  }, [category, initial.sku]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleQuickStock = (amount: number) => {
    setStockQuantity((prev) => Math.max(0, prev + amount));
  };

  const numSell = parseFloat(sellingPrice) || 0;
  const numCost = parseFloat(costPrice) || 0;
  const profit = numSell - numCost;
  const margin = numSell > 0 ? Math.round((profit / numSell) * 100) : 0;

  const activeCategory = isCustomCategory ? customCategoryName.trim() : category;
  const isComplete = Boolean(name.trim() && numSell > 0 && numCost > 0 && activeCategory);

  const handleSave = async () => {
    if (!isComplete || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // Find matching category ID from loaded dbCategories
      const matched = Array.isArray(dbCategories)
        ? dbCategories.find((c: any) => c.name?.toLowerCase() === activeCategory?.toLowerCase())
        : undefined;
      const categoryId = matched ? matched.id : undefined;

      // Normalize gender to Django choices: 'MALE', 'FEMALE', 'UNISEX'
      const rawGender = (gender || 'Men').trim().toLowerCase();
      let normalizedGender: 'MALE' | 'FEMALE' | 'UNISEX' = 'UNISEX';
      if (rawGender === 'men' || rawGender === 'male' || rawGender === 'man') {
        normalizedGender = 'MALE';
      } else if (rawGender === 'women' || rawGender === 'female' || rawGender === 'woman') {
        normalizedGender = 'FEMALE';
      }

      const res = await createProduct.mutateAsync({
        name: name.trim(),
        selling_price: numSell,
        cost_price: numCost,
        category: categoryId,
        gender: normalizedGender,
        size_type: sizeType,
        description: `${name.trim()} in category ${activeCategory}`,
        variations: [
          {
            size: size || 'L',
            color: 'Standard',
            stock: stockQuantity,
          },
        ],
      } as any);

      setCreatedProduct(res);
      setIsSubmitted(true);
      onConfirm?.(res);
    } catch (err: any) {
      console.error('[ProductDraftCard] Failed to create product:', err);
      const backendErr = err?.response?.data;
      const msg = typeof backendErr === 'string'
        ? backendErr
        : backendErr
        ? Object.entries(backendErr).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' | ')
        : err.message || 'Failed to create product in inventory.';
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    const displayName = createdProduct?.name || name;
    const displaySku = createdProduct?.sku || sku;
    return (
      <div className="my-3 p-4 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-50/80 via-white to-blue-50/60 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900 text-slate-800 dark:text-slate-100 shadow-sm space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-blue-600 text-white flex items-center justify-center shadow-xs">
            <Check className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Product Submitted to Inventory
            </h4>
            <p className="text-[11px] text-indigo-600 dark:text-indigo-400 truncate">
              {displayName} ({displaySku}) • ৳{numSell.toLocaleString()} • {stockQuantity} pcs in stock
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800">
          <Button
            size="sm"
            variant="outline"
            onClick={() => router.push('/inventory/products')}
            className="flex-1 h-7 text-[11px] font-medium border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 gap-1"
          >
            <ExternalLink className="h-3 w-3 text-indigo-500" />
            <span>Open in Inventory</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setIsSubmitted(false);
              setCreatedProduct(null);
              setName('');
              setSellingPrice('');
              setCostPrice('');
            }}
            className="h-7 text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
          >
            Draft Another
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="my-3 rounded-2xl border border-indigo-200/90 dark:border-indigo-900/70 bg-gradient-to-br from-white via-indigo-50/20 to-slate-50 dark:from-slate-900 dark:via-indigo-950/20 dark:to-slate-950 p-4 shadow-sm space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-indigo-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-blue-600 text-white flex items-center justify-center shadow-xs">
            <Package className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              Draft New Product
              <TorongoIcon className="h-3 w-3" />
            </h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Select category & details below to commit to inventory
            </p>
          </div>
        </div>

        <span
          className={`text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
            isComplete
              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
              : 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
          }`}
        >
          {isComplete ? 'Ready to Save' : 'Fill Details'}
        </span>
      </div>

      {/* Form Fields */}
      <div className="space-y-3 text-xs">
        {/* Product Title */}
        <div>
          <Label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between mb-1">
            <span>Product Title / Name *</span>
            {!name && <span className="text-[10px] text-amber-600 font-normal">Required</span>}
          </Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Vintage Wash Denim Jacket, Drop Shoulder Tee"
            className="h-8 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus-visible:ring-indigo-500"
          />
        </div>

        {/* Category Selection: Pre-loaded Dropdown + Quick Chips */}
        <div>
          <Label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between mb-1">
            <span className="flex items-center gap-1">
              <span>Category *</span>
              <span className="text-[9px] text-indigo-500 font-normal">(Pre-loaded dropdown)</span>
            </span>
            <button
              type="button"
              onClick={() => setIsCustomCategory(!isCustomCategory)}
              className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline font-normal"
            >
              {isCustomCategory ? 'Choose from list' : '+ Add custom category'}
            </button>
          </Label>

          {isCustomCategory ? (
            <Input
              value={customCategoryName}
              onChange={(e) => setCustomCategoryName(e.target.value)}
              placeholder="Enter new category name..."
              className="h-8 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
            />
          ) : (
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="h-8 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:ring-indigo-500">
                <SelectValue placeholder="Select inventory category" />
              </SelectTrigger>
              <SelectContent className="max-h-56">
                <SelectGroup>
                  <SelectLabel className="text-[10px] uppercase tracking-wider text-slate-400">
                    Store Categories ({categoryOptions.length})
                  </SelectLabel>
                  {categoryOptions.map((cat) => (
                    <SelectItem key={cat} value={cat} className="text-xs">
                      {cat}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          )}

          {/* Quick Category 1-Tap Chips */}
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            <span className="text-[9px] text-slate-400 font-medium mr-0.5">Quick picks:</span>
            {QUICK_CATEGORY_CHIPS.map((chip) => {
              const isSelected = !isCustomCategory && category.toLowerCase() === chip.toLowerCase();
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setIsCustomCategory(false);
                    // Match casing if present in options
                    const matched = categoryOptions.find((o) => o.toLowerCase() === chip.toLowerCase()) || chip;
                    setCategory(matched);
                  }}
                  className={`text-[10px] font-medium px-2 py-0.5 rounded-md border transition-all ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200/60 dark:border-slate-700/60 hover:border-indigo-400 hover:text-indigo-600'
                  }`}
                >
                  {chip}
                </button>
              );
            })}
          </div>
        </div>

        {/* Pricing & Live Margin Calculator */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <Label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between mb-1">
              <span>Selling Price (৳) *</span>
              {!numSell && <span className="text-[10px] text-amber-600 font-normal">Req</span>}
            </Label>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                ৳
              </span>
              <Input
                type="number"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                placeholder="1200"
                className="h-8 pl-7 text-xs font-semibold bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus-visible:ring-indigo-500 text-indigo-600 dark:text-indigo-400"
              />
            </div>
          </div>

          <div>
            <Label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between mb-1">
              <span>Cost Price (৳) *</span>
              {!numCost && <span className="text-[10px] text-amber-600 font-normal">Req</span>}
            </Label>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                ৳
              </span>
              <Input
                type="number"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                placeholder="650"
                className="h-8 pl-7 text-xs font-semibold bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus-visible:ring-indigo-500 text-slate-700 dark:text-slate-300"
              />
            </div>
          </div>

          {/* Real-time Profit & Margin Display */}
          {numSell > 0 && numCost > 0 && (
            <div className="col-span-2 flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-[11px]">
              <div className="flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-indigo-500" />
                <span className="text-slate-500 dark:text-slate-400">Profit:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  ৳{profit > 0 ? profit.toLocaleString() : 0}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 dark:text-slate-400">Gross Margin:</span>
                <span
                  className={`font-bold px-1.5 py-0.2 rounded-md ${
                    margin >= 35
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                      : margin >= 15
                      ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                      : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {margin}%
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Stock Units & Quick Presets */}
        <div>
          <Label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between mb-1">
            <span>Initial Stock Quantity</span>
            <span className="text-[10px] text-slate-400 font-normal">{stockQuantity} units</span>
          </Label>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              value={stockQuantity}
              onChange={(e) => setStockQuantity(Math.max(0, parseInt(e.target.value) || 0))}
              className="h-8 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 w-24 font-semibold"
            />
            <div className="flex items-center gap-1 flex-1">
              {[10, 25, 50, 100].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleQuickStock(preset)}
                  className="flex-1 text-[10px] font-medium py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 border border-slate-200/60 dark:border-slate-700/60 transition-colors"
                >
                  +{preset}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Apparel Options: Gender & Size Chips */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          {/* Gender */}
          <div>
            <Label className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
              Department / Gender
            </Label>
            <div className="flex items-center gap-1">
              {GENDERS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={`flex-1 text-[10px] py-1 rounded-md border font-medium transition-all ${
                    gender === g
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Size Type */}
          <div>
            <Label className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
              Fit Type
            </Label>
            <Select value={sizeType} onValueChange={setSizeType}>
              <SelectTrigger className="h-7 text-[11px] bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SIZE_TYPES.map((st) => (
                  <SelectItem key={st.value} value={st.value} className="text-xs">
                    {st.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Sizes */}
          <div className="col-span-2">
            <Label className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
              Primary Size Tag
            </Label>
            <div className="flex items-center gap-1.5 flex-wrap">
              {SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={`text-[10px] font-medium px-2.5 py-0.5 rounded-md border transition-all ${
                    size === s
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Auto-generated SKU */}
        <div>
          <Label className="text-[10px] font-medium text-slate-500 dark:text-slate-400 flex items-center justify-between mb-1">
            <span>Product SKU (Auto-generated)</span>
            <span className="text-[9px] text-slate-400 font-mono">Inventory Code</span>
          </Label>
          <Input
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            className="h-7 font-mono text-[11px] bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
          />
        </div>

        {/* Optional Image Upload Dropzone */}
        <div>
          <Label className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
            Product Photo (Optional)
          </Label>
          <div className="flex items-center gap-2.5">
            {imagePreview ? (
              <div className="relative">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="h-10 w-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                />
                <button
                  type="button"
                  onClick={() => setImagePreview(null)}
                  className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-rose-500 text-white flex items-center justify-center hover:bg-rose-600"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
            ) : null}
            <label className="flex-1 cursor-pointer flex items-center justify-center gap-1.5 h-8 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-800/60 text-xs text-slate-600 dark:text-slate-400 transition-colors">
              <Upload className="h-3.5 w-3.5" />
              <span>{imagePreview ? 'Replace Photo' : 'Upload Image'}</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
            </label>
          </div>
        </div>
      </div>

      {/* Action Confirmation Footer */}
      <div className="space-y-2 pt-2 border-t border-slate-200/60 dark:border-slate-800">
        {submitError && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-[11px] flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="leading-tight">{submitError}</span>
          </div>
        )}
        <Button
          size="sm"
          disabled={!isComplete || isSubmitting}
          onClick={handleSave}
          className="w-full h-8 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-xs font-semibold rounded-xl shadow-xs gap-1.5 disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Saving to Inventory...</span>
            </>
          ) : (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Confirm & Create Product</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
