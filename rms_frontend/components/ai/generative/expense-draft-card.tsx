"use client";

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Receipt,
  Check,
  AlertCircle,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Clock,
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
import { useCategories, useCreateExpense } from '@/hooks/queries/use-expenses';

export interface ExpenseDraftPayload {
  action?: string;
  is_ready?: boolean;
  missing_fields?: string[];
  draft_payload: {
    amount?: number | string;
    description?: string;
    category_name?: string;
    category?: string;
    payment_method?: string;
    status?: 'APPROVED' | 'PENDING';
    notes?: string;
  };
}

interface ExpenseDraftProps {
  payload: ExpenseDraftPayload;
  onConfirm?: (finalData: any) => void;
}

const EXPENSE_SYNONYMS: Record<string, string> = {
  rent: 'dokan vara',
  'shop rent': 'dokan vara',
  'store rent': 'dokan vara',
  vara: 'dokan vara',
  dokan: 'dokan vara',
  electricity: 'current bill',
  electric: 'current bill',
  current: 'current bill',
  power: 'current bill',
  bijli: 'current bill',
  'current bill': 'current bill',
  wifi: 'WIFI BILL',
  'wi-fi': 'WIFI BILL',
  internet: 'WIFI BILL',
  'wifi bill': 'WIFI BILL',
  tea: 'STATIONARY COST',
  snacks: 'STATIONARY COST',
  snack: 'STATIONARY COST',
  coffee: 'STATIONARY COST',
  nasta: 'STATIONARY COST',
  stationary: 'STATIONARY COST',
  stationery: 'STATIONARY COST',
  'office supplies': 'STATIONARY COST',
  salary: 'Nihals salery',
  salaries: 'Nihals salery',
  'staff salary': 'Nihals salery',
  nihal: 'Nihals salery',
  payroll: 'Nihals salery',
  ads: 'Ads Campaign Budget',
  ad: 'Ads Campaign Budget',
  facebook: 'Ads Campaign Budget',
  marketing: 'Online Marketing',
  tiktok: 'Online Marketing',
  courier: 'Courier Return Charges',
  'courier return': 'Courier Return Charges',
  shipping: 'shipment cost',
  delivery: 'shipment cost',
  packaging: 'Poly bag Buy',
  poly: 'Poly bag Buy',
  fabric: 'Fabric Buy',
  cloth: 'Fabric Buy',
  recharge: 'mobile recharge',
  mobile: 'mobile recharge',
};

function normalizeCategoryKey(raw?: string): string {
  if (!raw) return 'dokan vara';
  const lower = raw.trim().toLowerCase();
  if (EXPENSE_SYNONYMS[lower]) return EXPENSE_SYNONYMS[lower];
  const matchedKey = Object.keys(EXPENSE_SYNONYMS).find((k) => lower.includes(k));
  if (matchedKey) return EXPENSE_SYNONYMS[matchedKey];
  return raw;
}

const DEFAULT_EXPENSE_CATEGORIES = [
  { id: 'dokan vara', label: 'Shop Rent (Dokan Vara)', group: 'Operations' },
  { id: 'current bill', label: 'Electricity / Current Bill', group: 'Utilities' },
  { id: 'WIFI BILL', label: 'Internet / WiFi Bill', group: 'Utilities' },
  { id: 'Ads Campaign Budget', label: 'Facebook / Ads Marketing', group: 'Marketing' },
  { id: 'Online Marketing', label: 'TikTok / Online Promotion', group: 'Marketing' },
  { id: 'Nihals salery', label: 'Staff Salaries', group: 'Payroll' },
  { id: 'STATIONARY COST', label: 'Office Supplies, Tea & Snacks', group: 'Office' },
  { id: 'Courier Return Charges', label: 'Courier Return Charges', group: 'Logistics' },
  { id: 'shipment cost', label: 'Shipping & Freight', group: 'Logistics' },
  { id: 'Poly bag Buy', label: 'Packaging & Poly Bags', group: 'Supplies' },
  { id: 'Fabric Buy', label: 'Fabric & Raw Materials', group: 'Production' },
  { id: 'mobile recharge', label: 'Mobile Recharge', group: 'Utilities' },
  { id: 'General', label: 'General / Miscellaneous', group: 'Other' },
];

const QUICK_EXPENSE_CHIPS = [
  { id: 'dokan vara', label: '🏢 Shop Rent', defaultDesc: 'Shop rent (Dokan vara)' },
  { id: 'current bill', label: '⚡ Electricity', defaultDesc: 'Store electricity bill' },
  { id: 'WIFI BILL', label: '🌐 WiFi Bill', defaultDesc: 'Monthly internet & WiFi' },
  { id: 'Ads Campaign Budget', label: '📢 Ads Marketing', defaultDesc: 'Facebook ads budget' },
  { id: 'STATIONARY COST', label: '☕ Tea & Snacks', defaultDesc: 'Tea, snacks & office supplies' },
  { id: 'Courier Return Charges', label: '📦 Courier Return', defaultDesc: 'Courier return charges' },
  { id: 'Nihals salery', label: '👥 Staff Salary', defaultDesc: 'Staff monthly salary' },
  { id: 'mobile recharge', label: '📱 Mobile Recharge', defaultDesc: 'Store phone recharge' },
];

const PAYMENT_METHODS = [
  { id: 'CASH', label: '💵 Cash', shortLabel: '💵 Cash' },
  { id: 'MOBILE_BANKING', label: '📱 Mobile Banking (bKash/Nagad)', shortLabel: '📱 bKash/Nagad' },
  { id: 'CARD', label: '💳 Card (POS Terminal)', shortLabel: '💳 Card' },
  { id: 'BANK_TRANSFER', label: '🏦 Bank Transfer', shortLabel: '🏦 Bank' },
  { id: 'OTHER', label: '🔄 Other', shortLabel: '🔄 Other' },
];

export function ExpenseDraftCard({ payload, onConfirm }: ExpenseDraftProps) {
  const router = useRouter();
  const initial = payload?.draft_payload || {};

  // Fetch real categories from Django backend React Query
  const { data: dbCategories = [] } = useCategories();

  // Merge live categories with fallback list
  const categoriesList = useMemo(() => {
    const list = [...DEFAULT_EXPENSE_CATEGORIES];
    if (Array.isArray(dbCategories)) {
      dbCategories.forEach((c: any) => {
        if (c.name && !list.some((existing) => existing.id.toLowerCase() === c.name.toLowerCase())) {
          list.push({
            id: c.name,
            label: c.name,
            group: 'Database Categories',
          });
        }
      });
    }
    return list;
  }, [dbCategories]);

  const rawInitCategory = initial.category_name || initial.category || '';
  const initialCategoryResolved = useMemo(() => {
    return normalizeCategoryKey(rawInitCategory);
  }, [rawInitCategory]);

  const [amount, setAmount] = useState<string>(
    initial.amount !== undefined && initial.amount !== '' ? String(initial.amount) : ''
  );
  const [description, setDescription] = useState<string>(initial.description || '');
  const [category, setCategory] = useState<string>(initialCategoryResolved);
  const [paymentMethod, setPaymentMethod] = useState<string>(
    initial.payment_method || 'CASH'
  );
  const [status, setStatus] = useState<'APPROVED' | 'PENDING'>(
    initial.status || 'APPROVED'
  );
  const [notes, setNotes] = useState<string>(initial.notes || '');
  const createExpense = useCreateExpense();
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdExpense, setCreatedExpense] = useState<any>(null);

  const numAmount = parseFloat(amount);
  const isComplete = !isNaN(numAmount) && numAmount > 0 && description.trim().length > 0;

  const handleQuickAmount = (delta: number) => {
    const cur = parseFloat(amount) || 0;
    setAmount(String(cur + delta));
  };

  const handleSelectQuickCategory = (chip: typeof QUICK_EXPENSE_CHIPS[0]) => {
    setCategory(chip.id);
    if (!description.trim() || QUICK_EXPENSE_CHIPS.some((q) => q.defaultDesc === description)) {
      setDescription(chip.defaultDesc);
    }
  };

  const handleSave = async () => {
    if (!isComplete || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      let categoryId: number = 1;
      const target = category.trim().toLowerCase();
      const normalizedTarget = normalizeCategoryKey(target).toLowerCase();

      if (Array.isArray(dbCategories) && dbCategories.length > 0) {
        // Match by ID if numeric string
        const byId = dbCategories.find((c: any) => c.id?.toString() === category);
        if (byId) {
          categoryId = byId.id;
        } else {
          // Match by exact name or normalized synonym
          const byName = dbCategories.find(
            (c: any) =>
              c.name?.toLowerCase() === normalizedTarget ||
              c.name?.toLowerCase() === target ||
              c.name?.toLowerCase().includes(normalizedTarget) ||
              normalizedTarget.includes(c.name?.toLowerCase())
          );
          if (byName) {
            categoryId = byName.id;
          } else {
            categoryId = dbCategories[0]?.id || 1;
          }
        }
      } else {
        // Fallback map if categories not yet loaded
        const FALLBACK_MAP: Record<string, number> = {
          'dokan vara': 3,
          'current bill': 12,
          'WIFI BILL': 19,
          'STATIONARY COST': 6,
          'Ads Campaign Budget': 26,
          'Nihals salery': 27,
          'Online Marketing': 28,
          'Fabric Buy': 31,
          'Courier Return Charges': 39,
          'shipment cost': 18,
          'mobile recharge': 1,
        };
        categoryId = FALLBACK_MAP[normalizedTarget] || 1;
      }

      const res = await createExpense.mutateAsync({
        amount: numAmount,
        description: description.trim(),
        category: categoryId,
        payment_method: paymentMethod as any,
        status: status as any,
        notes: notes.trim() || undefined,
        date: new Date().toISOString().split('T')[0],
      } as any);

      setCreatedExpense(res);
      setIsSubmitted(true);
      onConfirm?.(res);
    } catch (err: any) {
      console.error('[ExpenseDraftCard] Failed to create expense:', err);
      const backendErr = err?.response?.data;
      const msg = typeof backendErr === 'string'
        ? backendErr
        : backendErr
        ? Object.entries(backendErr).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' | ')
        : err.message || 'Failed to record expense.';
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    const displayAmount = createdExpense?.amount ?? numAmount;
    const displayDesc = createdExpense?.description || description;
    const displayCat = createdExpense?.category_name || category;
    const displayStatus = createdExpense?.status || status;

    return (
      <div className="my-3 p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/60 dark:from-slate-900 dark:via-emerald-950/30 dark:to-slate-900 text-slate-800 dark:text-slate-100 shadow-sm space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white flex items-center justify-center shadow-xs">
            <Check className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Expense Submitted to Ledger
              </h4>
              <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase ${
                displayStatus === 'APPROVED'
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
              }`}>
                {displayStatus}
              </span>
            </div>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 truncate">
              ৳{displayAmount.toLocaleString()} • {displayDesc} • {displayCat}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800">
          <Button
            size="sm"
            variant="outline"
            onClick={() => router.push('/expenses')}
            className="flex-1 h-7 text-[11px] font-medium border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 gap-1"
          >
            <ExternalLink className="h-3 w-3 text-emerald-600" />
            <span>Open Expense Ledger</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setIsSubmitted(false);
              setCreatedExpense(null);
              setAmount('');
              setDescription('');
              setNotes('');
            }}
            className="h-7 text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
          >
            Log Another
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="my-3 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-gradient-to-br from-white via-emerald-50/20 to-slate-50 dark:from-slate-900 dark:via-emerald-950/20 dark:to-slate-950 p-4 shadow-sm space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-emerald-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-xs">
            <Receipt className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              Log Store Expense
              <TorongoIcon className="h-3 w-3" />
            </h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Select details using dropdown or quick-pick chips below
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
          {isComplete ? 'Ready to Record' : 'Fill Details'}
        </span>
      </div>

      {/* Form Grid */}
      <div className="space-y-3">
        {/* Description Field */}
        <div>
          <Label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between mb-1">
            <span>Expense Description / Purpose *</span>
            {!description && <span className="text-[10px] text-amber-600 font-normal">Required</span>}
          </Label>
          <Input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Dokan vara, Electricity bill, Tea & snacks, Courier charge"
            className="h-8 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus-visible:ring-emerald-500"
          />
        </div>

        {/* Amount Field + Quick Presets */}
        <div>
          <Label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between mb-1">
            <span>Amount (BDT / ৳) *</span>
            {!numAmount && <span className="text-[10px] text-amber-600 font-normal">Required</span>}
          </Label>
          <div className="relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
              ৳
            </span>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="h-8 pl-7 text-xs font-semibold bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus-visible:ring-emerald-500 text-emerald-600 dark:text-emerald-400"
            />
          </div>

          {/* Quick preset buttons */}
          <div className="flex items-center gap-1.5 mt-1.5">
            <span className="text-[9px] text-slate-400 font-medium mr-0.5">Quick add:</span>
            {[100, 500, 1000, 5000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleQuickAmount(preset)}
                className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:text-emerald-600 dark:hover:text-emerald-400 border border-slate-200/60 dark:border-slate-700/60 transition-colors"
              >
                +৳{preset.toLocaleString()}
              </button>
            ))}
          </div>
        </div>

        {/* Category Dropdown Menu + Quick Chips */}
        <div>
          <Label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1">
            <span>Expense Category *</span>
            <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-normal">(Dropdown menu)</span>
          </Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="h-8 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:ring-emerald-500">
              <SelectValue placeholder="Select an expense category" />
            </SelectTrigger>
            <SelectContent className="max-h-56">
              <SelectGroup>
                <SelectLabel className="text-[10px] uppercase tracking-wider text-slate-400">
                  Store Expense Categories
                </SelectLabel>
                {categoriesList.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id} className="text-xs">
                    <span className="font-medium">{cat.label}</span>
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          {/* 1-Tap Quick Category Pills */}
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            <span className="text-[9px] text-slate-400 font-medium mr-0.5">Quick picks:</span>
            {QUICK_EXPENSE_CHIPS.map((chip) => {
              const isSelected = category.toLowerCase() === chip.id.toLowerCase();
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => handleSelectQuickCategory(chip)}
                  className={`text-[10px] font-medium px-2 py-0.5 rounded-md border transition-all ${
                    isSelected
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200/60 dark:border-slate-700/60 hover:border-emerald-400 hover:text-emerald-600'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Payment Method Quick Chips */}
        <div>
          <Label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between mb-1">
            <span>Payment Method *</span>
            <span className="text-[9px] text-slate-400 font-normal">{paymentMethod}</span>
          </Label>
          <div className="grid grid-cols-4 gap-1.5 mb-1.5">
            {PAYMENT_METHODS.slice(0, 4).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPaymentMethod(m.id)}
                className={`text-[10px] py-1 px-1 rounded-md border font-medium transition-all text-center truncate ${
                  paymentMethod === m.id
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                {m.shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Status Mode (Approved vs Pending Review) */}
        <div>
          <Label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between mb-1">
            <span>Ledger Status</span>
            <span className="text-[9px] text-slate-400 font-normal">{status}</span>
          </Label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setStatus('APPROVED')}
              className={`flex items-center justify-center gap-1.5 py-1 px-2 rounded-lg border text-[11px] font-medium transition-all ${
                status === 'APPROVED'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-500 ring-1 ring-emerald-500/20'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Approved (Direct to Ledger)</span>
            </button>
            <button
              type="button"
              onClick={() => setStatus('PENDING')}
              className={`flex items-center justify-center gap-1.5 py-1 px-2 rounded-lg border text-[11px] font-medium transition-all ${
                status === 'PENDING'
                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-500 ring-1 ring-amber-500/20'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <Clock className="h-3.5 w-3.5 text-amber-600" />
              <span>Pending Review</span>
            </button>
          </div>
        </div>

        {/* Optional Notes */}
        <div>
          <Label className="text-[10px] font-medium text-slate-400 block mb-1">
            Optional Notes / Reference
          </Label>
          <Input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Paid by cashier, voucher #104"
            className="h-7 text-[11px] bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-2 pt-2 border-t border-emerald-100/80 dark:border-slate-800">
        {submitError && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-[11px] flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="leading-tight">{submitError}</span>
          </div>
        )}
        <Button
          onClick={handleSave}
          disabled={!isComplete || isSubmitting}
          className="w-full h-8 text-xs font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl shadow-xs gap-1.5 disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Recording Expense...</span>
            </>
          ) : (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Confirm & Record Expense</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
