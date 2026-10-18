/**
 * Expense Analytics Tool Connector
 * Queries live data from Django backend (/api/reports/expenses/ & /api/expenses/expenses/dashboard_stats/)
 */

const BACKEND_BASE_URL = process.env.INTERNAL_BACKEND_URL || process.env.NEXT_PUBLIC_BASEURL?.replace(/\/api\/?$/, '') || 'http://127.0.0.1:8000';

export interface ExpenseCategoryBreakdown {
  category_name: string;
  total_amount: number;
  count: number;
  percentage?: number;
}

export interface ExpenseSummaryResult {
  period: string;
  total_expenses: number;
  categories: ExpenseCategoryBreakdown[];
  pending_count?: number;
  approved_count?: number;
}

export async function tool_get_expense_summary(
  params: {
    period?: 'today' | 'this_month' | 'last_month' | '30d';
    category?: string;
  },
  authToken?: string
): Promise<ExpenseSummaryResult> {
  const period = params.period || 'this_month';

  const formatLocalDate = (d: Date): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const now = new Date();
  let dateFrom = '';
  let dateTo = '';

  if (period === 'this_month') {
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    dateFrom = formatLocalDate(firstDay);
    dateTo = formatLocalDate(lastDay);
  } else if (period === 'last_month') {
    const firstDay = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);
    dateFrom = formatLocalDate(firstDay);
    dateTo = formatLocalDate(lastDay);
  } else if (period === 'today') {
    dateFrom = formatLocalDate(now);
    dateTo = dateFrom;
  } else {
    const past = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    dateFrom = formatLocalDate(past);
    dateTo = formatLocalDate(now);
  }

  const url = `${BACKEND_BASE_URL}/api/reports/expenses/?date_from=${dateFrom}&date_to=${dateTo}`;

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
      // Fallback: Query dashboard stats endpoint
      const statsRes = await fetch(`${BACKEND_BASE_URL}/api/expenses/expenses/dashboard_stats/`, { headers });
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        const monthly = statsData.monthly || {};
        return {
          period,
          total_expenses: Number(monthly.total_amount || 0),
          categories: (statsData.category_distribution || []).map((c: any) => ({
            category_name: c.category__name || 'General',
            total_amount: Number(c.total || 0),
            count: Number(c.count || 0),
          })),
          pending_count: monthly.pending_count || 0,
          approved_count: monthly.approved_count || 0,
        };
      }

      return {
        period,
        total_expenses: 0,
        categories: [],
      };
    }

    const data = await res.json();
    const totalExp = Number(data.total_expenses || 0);
    const categories: ExpenseCategoryBreakdown[] = (data.expenses_by_category || []).map((c: any) => {
      const amount = Number(c.total || 0);
      return {
        category_name: c.category_name || 'General',
        total_amount: amount,
        count: Number(c.count || 0),
        percentage: totalExp > 0 ? Number(((amount / totalExp) * 100).toFixed(1)) : 0,
      };
    });

    return {
      period,
      total_expenses: totalExp,
      categories,
    };
  } catch (err: any) {
    console.error('[ExpenseAnalytics] Error fetching expense summary:', err.message);
    throw err;
  }
}
