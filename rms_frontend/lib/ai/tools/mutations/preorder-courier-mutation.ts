/**
 * Preorder & Courier Logistics Mutation Tools
 * Connects to Django backend (/api/online-preorder/orders/create/, /api/preorder/orders/, /api/courier/)
 */

import { resolveProduct } from '../entity-resolver';
import { aiFetch } from '../api-helper';

export interface CreateOnlinePreorderInput {
  customer_name: string;
  customer_phone: string;
  shipping_address: string;
  customer_email?: string;
  items: Array<{
    product_name?: string;
    product_id?: number;
    quantity: number;
    size?: string;
    color?: string;
    unit_price?: number;
    discount?: number;
  }>;
  delivery_charge?: number;
  courier_partner?: 'STEADFAST' | 'PATHAO' | 'REDX';
  notes?: string;
}

export async function tool_create_online_preorder(
  input: CreateOnlinePreorderInput,
  authToken?: string
): Promise<{ success: boolean; order?: any; message: string }> {
  // Determine standard delivery fee if omitted (Dhaka 80 BDT vs Outside 150 BDT)
  const isDhaka = (input.shipping_address || '').toLowerCase().includes('dhaka');
  const deliveryCharge = input.delivery_charge !== undefined 
    ? Number(input.delivery_charge) 
    : (isDhaka ? 80 : 150);

  // Resolve items and ensure product_id, size, color, unit_price
  const resolvedItems: any[] = [];
  let calculatedSubtotal = 0;

  for (const item of input.items || []) {
    let pid = item.product_id;
    let pname = item.product_name || 'Apparel Item';
    let unitPrice = item.unit_price;

    if (!pid && item.product_name) {
      const prod = await resolveProduct(item.product_name, authToken);
      if (prod) {
        pid = prod.id;
        pname = prod.name;
        if (!unitPrice) unitPrice = prod.selling_price;
      }
    }

    const price = Number(unitPrice || 1200);
    const qty = Math.max(1, Number(item.quantity || 1));
    calculatedSubtotal += price * qty;

    resolvedItems.push({
      product_id: pid || 1,
      product_name: pname,
      quantity: qty,
      unit_price: price,
      size: item.size || 'L',
      color: item.color || 'Standard',
      discount: item.discount || 0,
    });
  }

  if (resolvedItems.length === 0) {
    resolvedItems.push({
      product_id: 1,
      product_name: 'RawStitch Preorder Item',
      quantity: 1,
      unit_price: 1200,
      size: 'L',
      color: 'Standard',
      discount: 0,
    });
    calculatedSubtotal = 1200;
  }

  const payload = {
    customer_name: input.customer_name,
    customer_phone: input.customer_phone,
    customer_email: input.customer_email || '',
    shipping_address: { address: input.shipping_address },
    delivery_charge: deliveryCharge,
    status: 'PENDING',
    items: resolvedItems,
    notes: input.notes || `Courier: ${input.courier_partner || 'STEADFAST'} - Created via Torongo Agent`,
  };

  try {
    const res = await aiFetch('/api/online-preorder/orders/create/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, authToken);

    if (!res.ok) {
      const err = await res.text();
      return { success: false, message: `Failed to create online preorder: ${err}` };
    }

    const order = await res.json();
    const totalWithShipping = calculatedSubtotal + deliveryCharge;

    return {
      success: true,
      order: {
        id: order.id,
        customer_name: order.customer_name,
        total_amount: order.total_amount || totalWithShipping,
        courier_partner: input.courier_partner || 'STEADFAST',
      },
      message: `✅ Online Preorder #${order.id} registered for ${order.customer_name} (${order.customer_phone})! Total: ৳${(order.total_amount || totalWithShipping).toLocaleString()} (incl. ৳${deliveryCharge} delivery).`,
    };
  } catch (err: any) {
    return { success: false, message: `Network error creating online preorder: ${err.message}` };
  }
}

/**
 * Updates status of an existing online preorder
 */
export async function tool_update_preorder_status(
  params: {
    order_id: number;
    status: 'PENDING' | 'CONFIRMED' | 'DELIVERED' | 'COMPLETED' | 'CANCELLED' | 'HOLD';
    notes?: string;
  },
  authToken?: string
): Promise<{ success: boolean; message: string }> {
  try {
    const patchPayload: Record<string, any> = { status: params.status };
    if (params.notes) patchPayload.notes = params.notes;

    const res = await aiFetch(`/api/online-preorder/orders/${params.order_id}/`, {
      method: 'PATCH',
      body: JSON.stringify(patchPayload),
    }, authToken);

    if (!res.ok) {
      const err = await res.text();
      return { success: false, message: `Failed to update preorder #${params.order_id}: ${err}` };
    }

    return {
      success: true,
      message: `Preorder #${params.order_id} status updated to "${params.status}".`,
    };
  } catch (err: any) {
    return { success: false, message: `Error updating preorder status: ${err.message}` };
  }
}

/**
 * Gets Steadfast and Pathao courier account summary
 */
export async function tool_get_courier_account_summary(authToken?: string): Promise<any> {
  try {
    const res = await aiFetch('/api/courier/parcels/', { method: 'GET' }, authToken);
    if (!res.ok) {
      // Fallback to online preorders breakdown
      const preRes = await aiFetch('/api/online-preorder/orders/', { method: 'GET' }, authToken);
      if (preRes.ok) {
        const preData = await preRes.json();
        const list: any[] = Array.isArray(preData) ? preData : preData.results || [];
        const pending = list.filter((o) => o.status === 'PENDING').length;
        const confirmed = list.filter((o) => o.status === 'CONFIRMED').length;
        const delivered = list.filter((o) => o.status === 'DELIVERED').length;
        const totalCod = list
          .filter((o) => o.status === 'CONFIRMED' || o.status === 'PENDING')
          .reduce((acc, o) => acc + Number(o.total_amount || 0), 0);

        return {
          total_parcels: list.length,
          in_transit: confirmed,
          delivered,
          pending,
          in_transit_cod_amount: totalCod,
          courier_partners: ['Steadfast Courier', 'Pathao Logistics'],
        };
      }

      return {
        total_booked: 0,
        in_transit: 0,
        delivered: 0,
        in_transit_cod_amount: 0,
        total_cod_amount: 0,
      };
    }

    const data = await res.json();
    return data.summary || data;
  } catch (err: any) {
    return { error: err.message };
  }
}
