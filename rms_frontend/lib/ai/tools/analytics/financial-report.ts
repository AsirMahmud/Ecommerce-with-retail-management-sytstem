/**
 * Financial Reports & System Settings Analytics Tool
 * Connects the AI agent to the Django Reports engine (/api/reports/overview/)
 * and Ecommerce Delivery configuration.
 */

import { aiFetch } from '../api-helper';

export interface FinancialReportParams {
  period?: 'today' | 'this_week' | 'this_month' | 'this_year' | 'custom';
  date_from?: string; // YYYY-MM-DD
  date_to?: string;   // YYYY-MM-DD
}

export async function tool_get_financial_report(
  params?: FinancialReportParams,
  authToken?: string
): Promise<{ success: boolean; message: string; report?: any; ui_action?: any }> {
  const period = params?.period || 'this_month';
  const now = new Date();

  let sDate = new Date();
  let eDate = new Date();

  if (params?.date_from && params?.date_to) {
    sDate = new Date(params.date_from);
    eDate = new Date(params.date_to);
  } else if (period === 'today') {
    sDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    eDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (period === 'this_week') {
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    sDate = new Date(now.setDate(diff));
    eDate = new Date();
  } else if (period === 'this_year') {
    sDate = new Date(now.getFullYear(), 0, 1);
    eDate = new Date();
  } else {
    // this_month
    sDate = new Date(now.getFullYear(), now.getMonth(), 1);
    eDate = new Date();
  }

  const dateFromStr = sDate.toISOString().split('T')[0];
  const dateToStr = eDate.toISOString().split('T')[0];

  try {
    const res = await aiFetch(
      `/api/reports/overview/?date_from=${dateFromStr}&date_to=${dateToStr}`,
      { method: 'GET' },
      authToken
    );

    if (!res.ok) {
      return {
        success: false,
        message: `Failed to fetch financial report: Server returned ${res.status}`,
      };
    }

    const data = await res.json();

    const totalSales = Number(data.total_sales || 0);
    const netSales = Number(data.net_sales || 0);
    const grossProfit = Number(data.gross_profit || 0);
    const totalExpenses = Number(data.total_expenses || 0);
    const netProfit = Number(data.net_profit || 0);
    const profitMargin = Number(data.profit_margin || 0);
    const totalOrders = Number(data.total_orders || 0);
    const totalRefunds = Number(data.total_refunds || 0);
    const preorderRevenue = Number(data.preorder_total_revenue || 0);

    const fmt = (v: number) => `৳${v.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

    let md = `📊 **Store Financial Statement & P&L (${dateFromStr} to ${dateToStr})**\n\n`;
    md += `| Financial Metric | Amount |\n`;
    md += `| :--- | :--- |\n`;
    md += `| **Gross Completed Sales** | **${fmt(totalSales)}** (${totalOrders} orders) |\n`;
    if (totalRefunds > 0) {
      md += `| Customer Refunds & Returns | -${fmt(totalRefunds)} |\n`;
    }
    md += `| **Net Sales** | **${fmt(netSales)}** |\n`;
    md += `| Cost of Goods Sold (COGS) | -${fmt(Number(data.cogs || 0))} |\n`;
    md += `| **Gross Profit** | **${fmt(grossProfit)}** |\n`;
    md += `| Total Operating Expenses | -${fmt(totalExpenses)} |\n`;
    md += `| **Net Profit / (Loss)** | **${netProfit >= 0 ? '🟢 ' : '🔴 '}${fmt(netProfit)}** |\n`;
    md += `| **Profit Margin** | **${profitMargin}%** |\n`;
    if (preorderRevenue > 0) {
      md += `| Preorder Completed Revenue | ${fmt(preorderRevenue)} |\n`;
    }

    return {
      success: true,
      message: md,
      report: data,
      ui_action: {
        type: 'FINANCIAL_REPORT_CARD',
        payload: {
          period: `${dateFromStr} to ${dateToStr}`,
          totalSales,
          netSales,
          cogs: Number(data.cogs || 0),
          grossProfit,
          totalExpenses,
          netProfit,
          profitMargin,
          totalOrders,
          totalRefunds,
        },
      },
    };
  } catch (err: any) {
    return { success: false, message: `Error generating financial statement: ${err.message}` };
  }
}

export async function tool_get_customer_details(
  params: { phone_or_id: string | number },
  authToken?: string
): Promise<{ success: boolean; message: string; customer?: any }> {
  const query = String(params.phone_or_id).trim();

  try {
    // If numeric ID, try directly; otherwise search
    let customerId = !isNaN(Number(query)) && query.length < 6 ? Number(query) : null;

    if (!customerId) {
      const searchRes = await aiFetch(`/api/customer/customers/?search=${encodeURIComponent(query)}`, { method: 'GET' }, authToken);
      if (searchRes.ok) {
        const searchData = await searchRes.json();
        const results = Array.isArray(searchData) ? searchData : searchData.results || [];
        if (results.length > 0) {
          customerId = results[0].id;
        }
      }
    }

    if (!customerId) {
      return { success: false, message: `No customer record found matching "${query}".` };
    }

    const detailRes = await aiFetch(`/api/customer/customers/${customerId}/`, { method: 'GET' }, authToken);
    if (!detailRes.ok) {
      return { success: false, message: `Could not retrieve profile for customer ID #${customerId}.` };
    }

    const c = await detailRes.json();
    const fullName = `${c.first_name || ''} ${c.last_name || ''}`.trim() || 'Anonymous Customer';
    const totalSpend = Number(c.total_sales || 0);
    const orderCount = Number(c.sales_count || 0);
    const dueAmount = Number(c.total_due_amount || 0);
    const rank = c.ranking ? `#${c.ranking}` : 'Unranked';

    let md = `👤 **Customer Profile: ${fullName}**\n\n`;
    md += `- **Phone:** \`${c.phone}\`\n`;
    if (c.email) md += `- **Email:** ${c.email}\n`;
    if (c.address) md += `- **Address:** ${c.address}\n`;
    md += `- **Store Ranking:** ${rank} ${c.is_top_customer ? '⭐ (VIP Top 5)' : ''}\n`;
    md += `- **Lifetime Spend:** **৳${totalSpend.toLocaleString()}** across ${orderCount} orders\n`;
    if (dueAmount > 0) {
      md += `- **Current Outstanding Due:** ⚠️ **৳${dueAmount.toLocaleString()}**\n`;
    }
    if (c.last_sale_date) {
      md += `- **Last Purchase Date:** ${new Date(c.last_sale_date).toLocaleDateString()}\n`;
    }

    // Purchase history preview
    if (c.purchase_history && c.purchase_history.length > 0) {
      md += `\n**Recent Orders (${c.purchase_history.length}):**\n`;
      c.purchase_history.slice(0, 5).forEach((sale: any) => {
        md += `- **INV #${sale.id}** (${new Date(sale.date).toLocaleDateString()}): ৳${Number(sale.total_amount).toLocaleString()} via ${sale.payment_method?.toUpperCase()} (${sale.status})\n`;
      });
    }

    return {
      success: true,
      message: md,
      customer: c,
    };
  } catch (err: any) {
    return { success: false, message: `Error retrieving customer details: ${err.message}` };
  }
}

export async function tool_get_delivery_settings(
  authToken?: string
): Promise<{ success: boolean; message: string; settings?: any }> {
  try {
    const res = await aiFetch('/api/ecommerce/delivery-settings/', { method: 'GET' }, authToken);
    if (!res.ok) return { success: false, message: `Failed to fetch delivery settings: ${res.statusText}` };

    const data = await res.json();
    const settings = Array.isArray(data) ? data[0] : data;

    let md = `🚚 **Current Store Delivery Rates:**\n\n`;
    md += `- **Inside Dhaka:** **৳${settings?.inside_dhaka_charge ?? 80}**\n`;
    md += `- **Inside Gazipur:** **৳${settings?.inside_gazipur_charge ?? 100}**\n`;
    md += `- **Outside Dhaka (All Bangladesh):** **৳${settings?.outside_dhaka_charge ?? 150}**\n`;

    return {
      success: true,
      message: md,
      settings,
    };
  } catch (err: any) {
    return { success: false, message: `Error retrieving delivery settings: ${err.message}` };
  }
}

export async function tool_update_delivery_charge(
  params: { inside_dhaka_charge?: number; outside_dhaka_charge?: number; inside_gazipur_charge?: number },
  authToken?: string
): Promise<{ success: boolean; message: string; settings?: any }> {
  try {
    const res = await aiFetch('/api/ecommerce/delivery-settings/', {
      method: 'PATCH',
      body: JSON.stringify(params),
    }, authToken);

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return { success: false, message: `Failed to update delivery rates: ${JSON.stringify(errData)}` };
    }

    const updated = await res.json();
    return {
      success: true,
      message: `🚚 **Delivery Charges Updated Successfully!**\n\n- **Inside Dhaka:** ৳${updated.inside_dhaka_charge}\n- **Outside Dhaka:** ৳${updated.outside_dhaka_charge}\n- **Inside Gazipur:** ৳${updated.inside_gazipur_charge}`,
      settings: updated,
    };
  } catch (err: any) {
    return { success: false, message: `Error updating delivery charges: ${err.message}` };
  }
}
