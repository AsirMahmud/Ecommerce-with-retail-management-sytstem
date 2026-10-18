/**
 * Discount & Coupon Management Tool
 * Allows the AI agent to create, list, and inspect discounts and promo coupons.
 */

import { aiFetch } from '../api-helper';

export interface CreateDiscountParams {
  name: string;
  code?: string;
  discount_type?: 'PERCENTAGE' | 'FIXED';
  value: number;
  minimum_spend?: number;
  maximum_discount?: number;
  start_date?: string;
  end_date?: string;
}

export async function tool_create_discount(
  params: CreateDiscountParams,
  authToken?: string
): Promise<{ success: boolean; message: string; discount?: any; ui_action?: any }> {
  const {
    name,
    code,
    discount_type = 'PERCENTAGE',
    value,
    minimum_spend = 0,
    maximum_discount,
    start_date,
    end_date,
  } = params;

  if (!name || value === undefined || value <= 0) {
    return {
      success: false,
      message: 'Name and a valid discount value (> 0) are required.',
    };
  }

  // Format dates or fallback to today -> 30 days ahead
  const now = new Date();
  const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const startStr = start_date || now.toISOString();
  const endStr = end_date || thirtyDaysLater.toISOString();

  // If a promo code was specified, create a Coupon
  if (code && code.trim().length > 0) {
    const couponPayload: any = {
      name: name.trim(),
      code: code.trim().toUpperCase(),
      discount_type: discount_type.toUpperCase(),
      value: Number(value),
      interaction_mode: 'STACK',
      start_date: startStr,
      end_date: endStr,
      minimum_spend: Number(minimum_spend) || 0,
      is_active: true,
    };

    if (discount_type === 'PERCENTAGE' && maximum_discount) {
      couponPayload.maximum_discount = Number(maximum_discount);
    }

    try {
      const res = await aiFetch('/api/ecommerce/coupons/', {
        method: 'POST',
        body: JSON.stringify(couponPayload),
      }, authToken);

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const errMsg = Object.entries(errData)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
          .join('; ') || `Server returned ${res.status}`;
        return { success: false, message: `Failed to create coupon: ${errMsg}` };
      }

      const created = await res.json();
      const valDisplay = created.discount_type === 'PERCENTAGE' ? `${created.value}% OFF` : `৳${created.value} OFF`;
      return {
        success: true,
        message: `🎟️ **Coupon Code Created Successfully!**\n\n- **Campaign:** ${created.name}\n- **Code:** \`${created.code}\`\n- **Discount:** **${valDisplay}**\n- **Minimum Spend:** ৳${created.minimum_spend || 0}\n- **Status:** Active`,
        discount: created,
        ui_action: {
          type: 'DISCOUNT_CARD',
          payload: { ...created, is_coupon: true, formatted_value: valDisplay },
        },
      };
    } catch (err: any) {
      return { success: false, message: `Error creating coupon: ${err.message}` };
    }
  }

  // Otherwise create a storewide/category Discount campaign
  const discountPayload = {
    name: name.trim(),
    discount_type: 'APP_WIDE',
    value: Number(value),
    description: `Created via AI Agent for ${name}`,
    start_date: startStr,
    end_date: endStr,
    is_active: true,
  };

  try {
    const res = await aiFetch('/api/ecommerce/discounts/', {
      method: 'POST',
      body: JSON.stringify(discountPayload),
    }, authToken);

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const errMsg = Object.entries(errData)
        .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
        .join('; ') || `Server returned ${res.status}`;
      return { success: false, message: `Failed to create discount: ${errMsg}` };
    }

    const created = await res.json();
    const valDisplay = created.discount_type === 'PERCENTAGE' ? `${created.value}% OFF` : `৳${created.value} OFF`;
    return {
      success: true,
      message: `🏷️ **Store Discount Campaign Created!**\n\n- **Title:** ${created.name}\n- **Discount:** **${valDisplay}**\n- **Status:** Active\n- **Valid Until:** ${new Date(created.end_date).toLocaleDateString()}`,
      discount: created,
      ui_action: {
        type: 'DISCOUNT_CARD',
        payload: { ...created, is_coupon: false, formatted_value: valDisplay },
      },
    };
  } catch (err: any) {
    return { success: false, message: `Error creating discount: ${err.message}` };
  }
}

export async function tool_list_discounts(
  authToken?: string
): Promise<{ success: boolean; message: string; discounts: any[]; coupons: any[] }> {
  try {
    const discRes = await aiFetch('/api/ecommerce/discounts/', { method: 'GET' }, authToken);
    const coupRes = await aiFetch('/api/ecommerce/coupons/', { method: 'GET' }, authToken);

    const discountsData = discRes.ok ? await discRes.json() : [];
    const couponsData = coupRes.ok ? await coupRes.json() : [];

    const discounts: any[] = Array.isArray(discountsData) ? discountsData : discountsData.results || [];
    const coupons: any[] = Array.isArray(couponsData) ? couponsData : couponsData.results || [];

    let md = `🏷️ **Active Discounts & Promotional Coupons:**\n\n`;

    if (coupons.length > 0) {
      md += `### Promo Coupons (${coupons.length})\n`;
      md += `| Code | Campaign | Discount | Min Spend | Active |\n`;
      md += `| :--- | :--- | :--- | :--- | :--- |\n`;
      coupons.slice(0, 10).forEach((c) => {
        const valStr = c.discount_type === 'PERCENTAGE' ? `${c.value}%` : `৳${c.value}`;
        md += `| \`${c.code}\` | ${c.name} | **${valStr}** | ৳${c.minimum_spend || 0} | ${c.is_active ? '✅' : '❌'} |\n`;
      });
      md += `\n`;
    }

    if (discounts.length > 0) {
      md += `### Store Discounts (${discounts.length})\n`;
      md += `| Campaign | Discount | Type | Status |\n`;
      md += `| :--- | :--- | :--- | :--- |\n`;
      discounts.slice(0, 10).forEach((d) => {
        const valStr = d.discount_type === 'PERCENTAGE' ? `${d.value}%` : `৳${d.value}`;
        md += `| **${d.name}** | **${valStr}** | ${d.discount_type} | ${d.is_active ? 'Active' : 'Inactive'} |\n`;
      });
    }

    if (coupons.length === 0 && discounts.length === 0) {
      md = `No active discounts or coupons currently configured. You can ask me to create one anytime!`;
    }

    return {
      success: true,
      message: md,
      discounts,
      coupons,
    };
  } catch (err: any) {
    return { success: false, message: `Error retrieving discounts: ${err.message}`, discounts: [], coupons: [] };
  }
}
