/**
 * Sales & Revenue Analytics Tool Connectors
 * Queries live data from Django backend (/api/reports/sales/ & /api/sales/sales/summary/)
 */

const BACKEND_BASE_URL = process.env.INTERNAL_BACKEND_URL || process.env.NEXT_PUBLIC_BASEURL?.replace(/\/api\/?$/, '') || 'http://127.0.0.1:8000';

export interface TopProductItem {
  product_name: string;
  category_name?: string;
  total_sales: number;
  quantity_sold: number;
  profit?: number;
  profit_margin?: number;
}

export interface SalesAnalyticsResult {
  period: string;
  total_sales: number;
  total_orders: number;
  average_order_value: number;
  top_products: TopProductItem[];
  payment_methods?: Array<{ method: string; total: number }>;
}

export async function tool_get_top_selling_products(
  params: {
    period?: 'today' | 'yesterday' | '7d' | '30d' | 'this_month' | 'last_month';
    limit?: number;
    category?: string;
  },
  authToken?: string
): Promise<SalesAnalyticsResult> {
  const period = params.period || 'this_month';
  const limit = params.limit || 5;

  const formatLocalDate = (d: Date): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // Calculate default dates for 'this_month' if needed
  const now = new Date();
  let dateFrom = '';
  let dateTo = '';

  if (period === 'this_month') {
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    dateFrom = formatLocalDate(firstDay);
    dateTo = formatLocalDate(lastDay);
  } else if (period === 'last_month') {
    const firstDayLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastDayLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    dateFrom = formatLocalDate(firstDayLastMonth);
    dateTo = formatLocalDate(lastDayLastMonth);
  } else if (period === 'today') {
    dateFrom = formatLocalDate(now);
    dateTo = dateFrom;
  } else {
    // Default 30d
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    dateFrom = formatLocalDate(thirtyDaysAgo);
    dateTo = formatLocalDate(now);
  }

  const url = `${BACKEND_BASE_URL}/api/reports/sales/?date_from=${dateFrom}&date_to=${dateTo}`;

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
      console.warn(`[SalesAnalytics] Backend returned ${res.status} for ${url}`);
      return {
        period,
        total_sales: 0,
        total_orders: 0,
        average_order_value: 0,
        top_products: [],
      };
    }

    const data = await res.json();
    const rawTop = data.top_products || [];

    const formattedTop: TopProductItem[] = rawTop.slice(0, limit).map((p: any) => ({
      product_name: p.product_name || p.name || 'Unknown Item',
      category_name: p.category_name || '',
      total_sales: Number(p.total_sales || 0),
      quantity_sold: Number(p.quantity_sold || p.quantity || 0),
      profit: Number(p.profit || 0),
    }));

    return {
      period,
      total_sales: Number(data.total_sales || data.gross_sales || 0),
      total_orders: Number(data.total_orders || 0),
      average_order_value: Number(data.average_order_value || 0),
      top_products: formattedTop,
      payment_methods: (data.payment_methods || []).map((m: any) => ({
        method: m.payment_method,
        total: Number(m.total || 0),
      })),
    };
  } catch (err: any) {
    console.error('[SalesAnalytics] Error fetching top products:', err.message);
    throw err;
  }
}
