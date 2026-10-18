/**
 * Entity Resolver Module
 * Resolves natural language entities (Category names, Product names/SKUs, Customer phones)
 * to exact Django backend database records and real-time inventory counts.
 */

import { aiFetch } from './api-helper';

export interface ResolvedCategory {
  id: number;
  name: string;
  slug?: string;
}

export interface ResolvedProduct {
  id: number;
  name: string;
  sku: string;
  cost_price: number;
  selling_price: number;
  stock_quantity: number;
  category_id?: number | null;
  image?: string | null;
  category_name?: string;
  variations?: Array<{
    id?: number;
    size: string;
    color: string;
    stock: number;
  }>;
}

export interface ResolvedCustomer {
  id: number;
  first_name: string;
  last_name: string;
  phone: string;
  total_sales?: number;
  address?: string;
  email?: string;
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
  net: 'WIFI BILL',
  broadband: 'WIFI BILL',
  'wifi bill': 'WIFI BILL',
  tea: 'STATIONARY COST',
  snacks: 'STATIONARY COST',
  snack: 'STATIONARY COST',
  coffee: 'STATIONARY COST',
  nasta: 'STATIONARY COST',
  stationary: 'STATIONARY COST',
  stationery: 'STATIONARY COST',
  'office supplies': 'STATIONARY COST',
  office: 'STATIONARY COST',
  salary: 'Nihals salery',
  salaries: 'Nihals salery',
  'staff salary': 'Nihals salery',
  nihal: 'Nihals salery',
  payroll: 'Nihals salery',
  wages: 'Nihals salery',
  ads: 'Ads Campaign Budget',
  ad: 'Ads Campaign Budget',
  facebook: 'Ads Campaign Budget',
  'facebook ads': 'Ads Campaign Budget',
  'meta ads': 'Ads Campaign Budget',
  marketing: 'Online Marketing',
  'online marketing': 'Online Marketing',
  tiktok: 'Online Marketing',
  'tiktok ads': 'Online Marketing',
  promotion: 'Online Marketing',
  courier: 'Courier Return Charges',
  'courier return': 'Courier Return Charges',
  return: 'Courier Return Charges',
  shipping: 'shipment cost',
  delivery: 'shipment cost',
  freight: 'shipment cost',
  packaging: 'Poly bag Buy',
  poly: 'Poly bag Buy',
  'poly bag': 'Poly bag Buy',
  bags: 'Poly bag Buy',
  fabric: 'Fabric Buy',
  cloth: 'Fabric Buy',
  recharge: 'mobile recharge',
  mobile: 'mobile recharge',
  phone: 'mobile recharge',
};

/**
 * Resolves a category name to a database ID in rms_backend
 */
export async function resolveCategory(
  categoryName: string,
  type: 'inventory' | 'expense' = 'inventory',
  authToken?: string
): Promise<ResolvedCategory | null> {
  const cleanTarget = categoryName.trim();
  const lowerTarget = cleanTarget.toLowerCase();

  // If expense, check synonym mapping first
  let effectiveSearchTarget = cleanTarget;
  if (type === 'expense') {
    if (EXPENSE_SYNONYMS[lowerTarget]) {
      effectiveSearchTarget = EXPENSE_SYNONYMS[lowerTarget];
    } else {
      const synKey = Object.keys(EXPENSE_SYNONYMS).find((k) => lowerTarget.includes(k));
      if (synKey) {
        effectiveSearchTarget = EXPENSE_SYNONYMS[synKey];
      }
    }
  }

  const endpoint = type === 'inventory' 
    ? `/api/inventory/categories/?search=${encodeURIComponent(effectiveSearchTarget)}` 
    : `/api/expenses/categories/`;

  try {
    const res = await aiFetch(endpoint, { method: 'GET' }, authToken);
    if (!res.ok) return null;

    const data = await res.json();
    const categories: any[] = Array.isArray(data) ? data : data.results || [];
    if (categories.length === 0) return null;

    const targetToMatch = effectiveSearchTarget.toLowerCase();

    // 1. Exact match
    const exactMatch = categories.find((c) => c.name?.toLowerCase() === targetToMatch);
    if (exactMatch) return { id: exactMatch.id, name: exactMatch.name, slug: exactMatch.slug };

    // 2. Exact match on original query
    const originalMatch = categories.find((c) => c.name?.toLowerCase() === lowerTarget);
    if (originalMatch) return { id: originalMatch.id, name: originalMatch.name, slug: originalMatch.slug };

    // 3. Partial/fuzzy match
    const partialMatch = categories.find((c) => 
      c.name?.toLowerCase().includes(targetToMatch) || 
      targetToMatch.includes(c.name?.toLowerCase()) ||
      c.name?.toLowerCase().includes(lowerTarget) || 
      lowerTarget.includes(c.name?.toLowerCase())
    );
    if (partialMatch) return { id: partialMatch.id, name: partialMatch.name, slug: partialMatch.slug };

    // 4. Fallback to first if any returned
    return { id: categories[0].id, name: categories[0].name, slug: categories[0].slug };
  } catch (err) {
    console.error(`[EntityResolver] Failed to resolve category "${categoryName}":`, err);
    return null;
  }
}

/**
 * Resolves a product by SKU, Barcode, or Name
 */
export async function resolveProduct(
  query: string,
  authToken?: string
): Promise<ResolvedProduct | null> {
  let cleanQuery = query.trim().replace(/^(?:of|for|a|the|item|product)\s+/i, '').trim();
  const endpoint = `/api/inventory/products/?search=${encodeURIComponent(cleanQuery)}`;

  try {
    const res = await aiFetch(endpoint, { method: 'GET' }, authToken);
    if (!res.ok) return null;

    const data = await res.json();
    let products: any[] = Array.isArray(data) ? data : data.results || [];
    
    // If empty and cleanQuery had multiple words, try searching without prepositions
    if (products.length === 0 && cleanQuery !== query.trim()) {
      const fallbackRes = await aiFetch(`/api/inventory/products/?search=${encodeURIComponent(query.trim())}`, { method: 'GET' }, authToken);
      if (fallbackRes.ok) {
        const fallbackData = await fallbackRes.json();
        products = Array.isArray(fallbackData) ? fallbackData : fallbackData.results || [];
      }
    }

    if (products.length === 0) return null;

    // Prefer exact SKU match
    const skuMatch = products.find((p) => p.sku && p.sku.toLowerCase() === cleanQuery.toLowerCase());
    const nameMatch = products.find((p) => p.name && (p.name.toLowerCase() === cleanQuery.toLowerCase() || cleanQuery.toLowerCase().includes(p.name.toLowerCase())));
    const matched = skuMatch || nameMatch || products[0];

    return {
      id: matched.id,
      name: matched.name,
      sku: matched.sku,
      cost_price: Number(matched.cost_price || 0),
      selling_price: Number(matched.selling_price || 0),
      stock_quantity: Number(matched.stock_quantity || 0),
      category_id: matched.category,
      category_name: matched.category_name,
      image: matched.image,
      variations: matched.variations,
    };
  } catch (err) {
    console.error(`[EntityResolver] Failed to resolve product "${query}":`, err);
    return null;
  }
}

/**
 * Resolves customer profile by phone number or name
 */
export async function resolveCustomer(
  searchQuery: string,
  authToken?: string
): Promise<ResolvedCustomer | null> {
  const clean = searchQuery.trim();
  const endpoint = `/api/customer/customers/?search=${encodeURIComponent(clean)}`;

  try {
    const res = await aiFetch(endpoint, { method: 'GET' }, authToken);
    if (!res.ok) return null;

    const data = await res.json();
    const customers: any[] = Array.isArray(data) ? data : data.results || [];
    if (customers.length === 0) return null;

    const cleanDigits = clean.replace(/\D/g, '');
    const phoneMatch = cleanDigits.length >= 7 
      ? customers.find((c) => (c.phone || '').replace(/\D/g, '').includes(cleanDigits))
      : null;

    const matched = phoneMatch || customers[0];
    return {
      id: matched.id,
      first_name: matched.first_name || '',
      last_name: matched.last_name || '',
      phone: matched.phone || '',
      total_sales: Number(matched.total_sales || 0),
      address: matched.address,
      email: matched.email,
    };
  } catch (err) {
    console.error(`[EntityResolver] Failed to resolve customer "${searchQuery}":`, err);
    return null;
  }
}
