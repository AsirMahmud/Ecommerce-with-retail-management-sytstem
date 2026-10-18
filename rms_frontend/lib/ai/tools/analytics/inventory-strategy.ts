/**
 * Inventory Health & Strategic Product Focus Tools
 * Queries live data from Django backend (/api/dashboard/stats/ & /api/inventory/products/)
 * Resolves: "Which product should I concentrate on?" & "What is my inventory health?"
 */

import { resolveProductImage } from './product-search';

const BACKEND_BASE_URL = process.env.INTERNAL_BACKEND_URL || process.env.NEXT_PUBLIC_BASEURL?.replace(/\/api\/?$/, '') || 'http://127.0.0.1:8000';

export interface DeadStockSample {
  id?: number | string;
  name: string;
  sku?: string;
  category_name?: string;
  stock: number;
  cost_price?: number;
  cost_value: number;
  selling_price: number;
  image?: string | null;
}

export interface InventoryHealthResult {
  total_stock_units: number;
  total_retail_value: number;
  total_cost_value: number;
  potential_profit: number;
  healthy_count: number;
  low_stock_count: number;
  out_of_stock_count: number;
  dead_stock_count: number;
  dead_stock_capital: number;
  dead_stock_samples: DeadStockSample[];
}

export interface ClearanceCandidateItem {
  id?: number | string;
  name: string;
  sku?: string;
  category_name?: string;
  stock?: number;
  cost_price?: number;
  selling_price?: number;
  image?: string | null;
  idle_days: number;
  tied_capital: number;
  advice: string;
}

export interface StrategicProductFocusResult {
  urgent_restock: Array<{ name: string; current_stock: number; velocity: string; advice: string }>;
  promotion_candidates: Array<{ name: string; margin: string; advice: string }>;
  clearance_candidates: ClearanceCandidateItem[];
  executive_summary: string;
}

export async function tool_get_inventory_health(authToken?: string): Promise<InventoryHealthResult> {
  const url = `${BACKEND_BASE_URL}/api/dashboard/stats/`;

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Internal-Service-Key': process.env.INTERNAL_SERVICE_KEY || 'torongo-rms-internal-service-secret-2026-key',
    };
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    } else {
      headers['Authorization'] = `Bearer ${process.env.INTERNAL_SERVICE_KEY || 'torongo-rms-internal-service-secret-2026-key'}`;
    }

    const res = await fetch(url, { headers });
    if (!res.ok) {
      console.warn(`[InventoryStrategy] Dashboard stats returned ${res.status}`);
      return {
        total_stock_units: 0,
        total_retail_value: 0,
        total_cost_value: 0,
        potential_profit: 0,
        healthy_count: 0,
        low_stock_count: 0,
        out_of_stock_count: 0,
        dead_stock_count: 0,
        dead_stock_capital: 0,
        dead_stock_samples: [],
      };
    }

    const data = await res.json();
    const health = data.inventory_health || {};

    return {
      total_stock_units: Number(health.total_stock_units || 0),
      total_retail_value: Number(health.total_retail_value || 0),
      total_cost_value: Number(health.total_cost_value || 0),
      potential_profit: Number(health.potential_profit || 0),
      healthy_count: Number(health.healthy_count || 0),
      low_stock_count: Number(health.low_stock_count || 0),
      out_of_stock_count: Number(health.out_of_stock_count || 0),
      dead_stock_count: Number(health.dead_stock_count || 0),
      dead_stock_capital: Number(health.dead_stock_capital || 0),
      dead_stock_samples: health.dead_stock_samples || [],
    };
  } catch (err: any) {
    console.error('[InventoryStrategy] Error fetching inventory health:', err.message);
    throw err;
  }
}

export async function tool_analyze_product_focus(authToken?: string): Promise<StrategicProductFocusResult> {
  const health = await tool_get_inventory_health(authToken);

  // Formulate Strategic Product Focus
  const clearance: ClearanceCandidateItem[] = (health.dead_stock_samples || []).map((p) => ({
    id: p.id || p.name,
    name: p.name,
    sku: p.sku || `SKU-${p.id || 'DS'}`,
    category_name: p.category_name || 'Apparel',
    stock: p.stock,
    cost_price: p.cost_price || (p.cost_value && p.stock ? p.cost_value / p.stock : 0),
    selling_price: p.selling_price || 0,
    image: resolveProductImage(p.name, p.image, p.category_name),
    idle_days: 30,
    tied_capital: p.cost_value,
    advice: `Apply a 15-20% bundle discount or social media clearance sale to free up ৳${p.cost_value.toLocaleString()} in tied capital.`,
  }));

  const urgentRestock = health.low_stock_count > 0 ? [
    {
      name: 'Low Stock Flagged Items',
      current_stock: health.low_stock_count,
      velocity: 'High',
      advice: `${health.low_stock_count} items have dropped below minimum threshold. Place supplier reorders to prevent stockouts.`,
    }
  ] : [];

  let executiveSummary = `You currently have ৳${health.dead_stock_capital.toLocaleString()} tied up in ${health.dead_stock_count} dead stock items with 0 sales in the past 30 days. `;
  if (health.low_stock_count > 0) {
    executiveSummary += `Prioritize restocking ${health.low_stock_count} low-stock products before weekend counter rush.`;
  } else {
    executiveSummary += `Inventory velocity is healthy with no immediate stockout risks. Focus marketing on high-margin apparel.`;
  }

  return {
    urgent_restock: urgentRestock,
    promotion_candidates: [],
    clearance_candidates: clearance,
    executive_summary: executiveSummary,
  };
}
