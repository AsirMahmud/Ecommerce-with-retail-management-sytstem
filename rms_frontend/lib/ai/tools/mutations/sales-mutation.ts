/**
 * Sales, Counter POS, Due Collection & Return Mutation Tools
 * Connects to Django backend (/api/sales/sales/, /api/sales/due-payments/, /api/sales/returns/)
 */

import { resolveProduct, resolveCustomer } from '../entity-resolver';
import { aiFetch } from '../api-helper';

export interface PosSaleItemInput {
  product_name_or_sku: string;
  quantity: number;
  unit_price?: number;
  size?: string;
  color?: string;
}

export interface CreatePosSaleInput {
  items: PosSaleItemInput[];
  customer_phone?: string;
  customer_name?: string;
  discount_percent?: number;
  discount_amount?: number;
  payment_method?: 'cash' | 'card' | 'mobile' | 'split';
  paid_amount?: number;
  notes?: string;
}

export interface CollectDuePaymentInput {
  due_payment_id?: number;
  sale_id?: number;
  invoice_number?: string;
  customer_phone?: string;
  amount: number;
  payment_method?: 'cash' | 'card' | 'mobile';
  notes?: string;
}

export interface ProcessReturnInput {
  sale_id?: number;
  invoice_number?: string;
  items: Array<{
    product_name_or_id?: string | number;
    sale_item_id?: number;
    quantity: number;
    reason?: string;
  }>;
  reason?: string;
  refund_amount?: number;
  refund_method?: 'cash' | 'card' | 'mobile';
}

export async function tool_create_pos_sale(
  input: CreatePosSaleInput,
  authToken?: string
): Promise<{ success: boolean; sale?: any; message: string; ui_action?: any }> {
  if (!input.items || input.items.length === 0) {
    return { success: false, message: 'No items provided for POS counter checkout.' };
  }

  // 1. Resolve all products and verify stock availability
  const resolvedItems: any[] = [];
  let subtotal = 0;

  for (const item of input.items) {
    const product = await resolveProduct(item.product_name_or_sku, authToken);
    if (!product) {
      return {
        success: false,
        message: `Product "${item.product_name_or_sku}" was not found in inventory.`,
      };
    }

    const qty = Math.max(1, Number(item.quantity || 1));
    if (product.stock_quantity < qty) {
      return {
        success: false,
        message: `Insufficient stock for "${product.name}". Available: ${product.stock_quantity} units, Requested: ${qty} units.`,
      };
    }

    const price = item.unit_price !== undefined ? Number(item.unit_price) : Number(product.selling_price || 0);
    const itemTotal = price * qty;
    subtotal += itemTotal;

    resolvedItems.push({
      product_id: product.id,
      product_name: product.name,
      sku: product.sku,
      size: item.size || 'L',
      color: item.color || 'Standard',
      quantity: qty,
      unit_price: price,
      discount: 0,
      total: itemTotal,
    });
  }

  // 2. Resolve customer if provided
  let customerId: number | null = null;
  let customerName = input.customer_name || 'Walk-in Customer';
  let customerPhone = input.customer_phone || '';

  if (customerPhone) {
    const cust = await resolveCustomer(customerPhone, authToken);
    if (cust) {
      customerId = cust.id;
      customerName = `${cust.first_name} ${cust.last_name}`.trim() || customerName;
    }
  }

  // Calculate discount & totals
  let discountAmount = 0;
  if (input.discount_amount !== undefined) {
    discountAmount = Number(input.discount_amount);
  } else if (input.discount_percent !== undefined) {
    discountAmount = (subtotal * Number(input.discount_percent)) / 100;
  }

  const netTotal = Math.max(0, subtotal - discountAmount);
  const paidAmount = input.paid_amount !== undefined ? Number(input.paid_amount) : netTotal;
  const paymentMethod = input.payment_method || 'cash';

  const payload: Record<string, any> = {
    sale_type: 'shop',
    status: paidAmount >= netTotal ? 'completed' : 'partially_paid',
    items: resolvedItems.map((item) => ({
      product_id: item.product_id,
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      unit_price: item.unit_price,
      discount: item.discount || 0,
    })),
    subtotal,
    tax: 0,
    discount: discountAmount,
    total: netTotal,
    amount_paid: paidAmount,
    payment_method: paymentMethod,
    payment_data: [
      {
        amount: paidAmount,
        method: paymentMethod,
      },
    ],
    notes: input.notes || 'Counter POS Sale processed by Torongo Agent',
  };

  if (customerId) payload.customer_id = customerId;
  if (customerPhone) payload.customer_phone = customerPhone;
  if (customerName) payload.customer_name = customerName;

  try {
    const res = await aiFetch('/api/sales/sales/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, authToken);

    if (!res.ok) {
      const err = await res.text();
      return { success: false, message: `POS sale creation failed (HTTP ${res.status}): ${err}` };
    }

    const sale = await res.json();
    const invoiceNum = sale.invoice_number || `INV-${sale.id}`;

    const receiptPayload = {
      id: sale.id,
      invoice_number: invoiceNum,
      customer_name: customerName,
      customer_phone: customerPhone,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      items: resolvedItems,
      subtotal,
      discount: discountAmount,
      total: netTotal,
      amount_paid: paidAmount,
      amount_due: Math.max(0, netTotal - paidAmount),
      payment_method: paymentMethod.toUpperCase(),
      status: sale.status || 'COMPLETED',
    };

    return {
      success: true,
      sale: receiptPayload,
      message: `✅ POS Sale #${invoiceNum} successfully completed! Total: ৳${netTotal.toLocaleString()}, Paid: ৳${paidAmount.toLocaleString()} (${paymentMethod.toUpperCase()}).`,
      ui_action: {
        type: 'RECEIPT_CARD',
        payload: receiptPayload,
      },
    };
  } catch (err: any) {
    return { success: false, message: `Network error creating POS sale: ${err.message}` };
  }
}

/**
 * Collects a due payment against an existing due invoice
 */
export async function tool_collect_due_payment(
  input: CollectDuePaymentInput,
  authToken?: string
): Promise<{ success: boolean; message: string; payment?: any }> {
  try {
    // 1. Locate the DuePayment record
    let targetDuePayment: any = null;

    if (input.due_payment_id) {
      const res = await aiFetch(`/api/sales/due-payments/${input.due_payment_id}/`, { method: 'GET' }, authToken);
      if (res.ok) targetDuePayment = await res.json();
    } else {
      let queryParam = 'status=pending';
      if (input.invoice_number) queryParam += `&search=${encodeURIComponent(input.invoice_number)}`;
      if (input.customer_phone) queryParam += `&customer_phone=${encodeURIComponent(input.customer_phone)}`;

      const res = await aiFetch(`/api/sales/due-payments/?${queryParam}`, { method: 'GET' }, authToken);
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : data.results || [];
        if (list.length > 0) targetDuePayment = list[0];
      }
    }

    if (!targetDuePayment) {
      return {
        success: false,
        message: `No active pending due payment record found for query: ${input.invoice_number || input.customer_phone || input.due_payment_id || 'unspecified'}.`,
      };
    }

    const payAmount = Number(input.amount);
    if (!payAmount || payAmount <= 0) {
      return {
        success: false,
        message: `Payment amount must be greater than 0. Remaining due is ৳${targetDuePayment.remaining_amount || targetDuePayment.amount_due}.`,
      };
    }

    // Call make_payment action endpoint
    const payRes = await aiFetch(`/api/sales/due-payments/${targetDuePayment.id}/make_payment/`, {
      method: 'POST',
      body: JSON.stringify({
        amount: payAmount,
        payment_method: input.payment_method || 'cash',
        notes: input.notes || 'Due collection collected via Torongo Agent',
      }),
    }, authToken);

    if (!payRes.ok) {
      const err = await payRes.text();
      return { success: false, message: `Failed to record due payment: ${err}` };
    }

    const result = await payRes.json();
    const updatedRemaining = result.due_payment?.remaining_amount ?? Math.max(0, (targetDuePayment.remaining_amount || 0) - payAmount);

    return {
      success: true,
      payment: result,
      message: `✅ Due payment of ৳${payAmount.toLocaleString()} recorded successfully for Sale #${result.sale?.invoice_number || targetDuePayment.sale}. Remaining Due: ৳${updatedRemaining.toLocaleString()}.`,
    };
  } catch (err: any) {
    return { success: false, message: `Error collecting due payment: ${err.message}` };
  }
}

/**
 * Gets summary of customer dues
 */
export async function tool_get_due_summary(authToken?: string): Promise<any> {
  try {
    const res = await aiFetch('/api/sales/due-payments/summary/', { method: 'GET' }, authToken);
    if (!res.ok) {
      return {
        total_due: 0,
        overdue_amount: 0,
        due_this_week: 0,
        pending_count: 0,
        overdue_count: 0,
      };
    }
    const summary = await res.json();

    // Fetch top pending due records
    const listRes = await aiFetch('/api/sales/due-payments/?status=pending&ordering=-amount_due', { method: 'GET' }, authToken);
    let pendingSamples: any[] = [];
    if (listRes.ok) {
      const listData = await listRes.json();
      pendingSamples = (Array.isArray(listData) ? listData : listData.results || []).slice(0, 5);
    }

    return {
      ...summary,
      pending_samples: pendingSamples.map((d: any) => ({
        id: d.id,
        sale_id: d.sale,
        amount_due: d.amount_due,
        amount_paid: d.amount_paid,
        remaining_amount: d.remaining_amount,
        due_date: d.due_date,
      })),
    };
  } catch (err: any) {
    return { error: err.message };
  }
}

/**
 * Processes product returns and restores inventory
 */
export async function tool_process_product_return(
  input: ProcessReturnInput,
  authToken?: string
): Promise<{ success: boolean; message: string; return_order?: any }> {
  try {
    // 1. Locate the sale
    let saleId = input.sale_id;
    let saleRecord = null;

    if (!saleId && input.invoice_number) {
      const sRes = await aiFetch(`/api/sales/sales/?search=${encodeURIComponent(input.invoice_number)}`, { method: 'GET' }, authToken);
      if (sRes.ok) {
        const sData = await sRes.json();
        const list = Array.isArray(sData) ? sData : sData.results || [];
        if (list.length > 0) {
          saleRecord = list[0];
          saleId = saleRecord.id;
        }
      }
    } else if (saleId) {
      const sRes = await aiFetch(`/api/sales/sales/${saleId}/`, { method: 'GET' }, authToken);
      if (sRes.ok) saleRecord = await sRes.json();
    }

    if (!saleRecord || !saleId) {
      return {
        success: false,
        message: `Sale record with invoice "${input.invoice_number || input.sale_id}" could not be located.`,
      };
    }

    // 2. Map return items to sale items
    const returnItemsPayload: any[] = [];
    for (const retItem of input.items) {
      let matchedSaleItem = null;
      if (retItem.sale_item_id) {
        matchedSaleItem = (saleRecord.items || []).find((si: any) => si.id === retItem.sale_item_id);
      } else if (retItem.product_name_or_id) {
        const query = String(retItem.product_name_or_id).toLowerCase();
        matchedSaleItem = (saleRecord.items || []).find((si: any) => 
          String(si.product?.id) === query ||
          (si.product?.name || '').toLowerCase().includes(query) ||
          (si.product?.sku || '').toLowerCase().includes(query)
        );
      }

      if (!matchedSaleItem && (saleRecord.items || []).length > 0) {
        matchedSaleItem = saleRecord.items[0];
      }

      if (matchedSaleItem) {
        returnItemsPayload.push({
          sale_item_id: matchedSaleItem.id,
          quantity: Math.max(1, Number(retItem.quantity || 1)),
          reason: retItem.reason || input.reason || 'Customer return',
        });
      }
    }

    if (returnItemsPayload.length === 0) {
      return {
        success: false,
        message: `Could not match any return items to items inside Sale #${saleRecord.invoice_number}.`,
      };
    }

    const payload = {
      sale_id: saleId,
      reason: input.reason || 'Store return processed via Torongo Agent',
      refund_method: input.refund_method || 'cash',
      delivery_charge_paid_by_customer: true,
      items: returnItemsPayload,
    };

    if (input.refund_amount !== undefined) {
      (payload as any).refund_amount = Number(input.refund_amount);
    }

    const retRes = await aiFetch('/api/sales/returns/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, authToken);

    if (!retRes.ok) {
      const err = await retRes.text();
      return { success: false, message: `Return processing failed: ${err}` };
    }

    const createdReturn = await retRes.json();
    return {
      success: true,
      return_order: createdReturn,
      message: `✅ Return order #${createdReturn.return_number || createdReturn.id} processed for Invoice #${saleRecord.invoice_number}! Refund: ৳${Number(createdReturn.refund_amount || 0).toLocaleString()}, Stock restored.`,
    };
  } catch (err: any) {
    return { success: false, message: `Error processing return: ${err.message}` };
  }
}
