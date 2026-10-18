/**
 * Conversational Slot-Filling Engine
 * Detects missing required fields before committing actions to the database.
 * If details or images are missing, generates interactive clarification prompts and draft payloads.
 */

export interface SlotValidationResult<T = Record<string, any>> {
  action: string;
  is_ready: boolean;
  missing_fields: string[];
  clarification_prompt: string;
  draft_payload: T;
}

export const SlotFiller = {
  /**
   * Validates product creation draft
   */
  validateProduct(data: Record<string, any>): SlotValidationResult {
    const missing: string[] = [];
    if (!data.name || typeof data.name !== 'string' || !data.name.trim()) {
      missing.push('name');
    }
    if (data.selling_price === undefined || data.selling_price === null || isNaN(Number(data.selling_price))) {
      missing.push('selling_price');
    }
    if (data.cost_price === undefined || data.cost_price === null || isNaN(Number(data.cost_price))) {
      missing.push('cost_price');
    }
    if (data.stock_quantity === undefined || data.stock_quantity === null || isNaN(Number(data.stock_quantity))) {
      missing.push('stock_quantity');
    }

    const isReady = missing.length === 0;
    let clarification = '';

    if (!isReady) {
      const fieldLabels: Record<string, string> = {
        name: 'Product Name',
        selling_price: 'Selling Price (BDT)',
        cost_price: 'Cost Price (BDT)',
        stock_quantity: 'Initial Stock Quantity',
      };

      const missingLabels = missing.map((f) => fieldLabels[f] || f);
      clarification = `I have started drafting the product "${data.name || 'New Item'}". Please provide the following missing details:\n` +
        missingLabels.map((l, i) => `${i + 1}. **${l}**`).join('\n') +
        `\n\n*(You can also drag and drop a product photo or provide an optional Category).*`;
    }

    return {
      action: 'create_product',
      is_ready: isReady,
      missing_fields: missing,
      clarification_prompt: clarification,
      draft_payload: {
        name: data.name || '',
        selling_price: data.selling_price ? Number(data.selling_price) : undefined,
        cost_price: data.cost_price ? Number(data.cost_price) : undefined,
        stock_quantity: data.stock_quantity !== undefined ? Number(data.stock_quantity) : undefined,
        category: data.category || data.category_name,
        sku: data.sku || undefined,
        image: data.image || undefined,
      },
    };
  },

  /**
   * Validates expense creation draft
   */
  validateExpense(data: Record<string, any>): SlotValidationResult {
    const missing: string[] = [];
    if (data.amount === undefined || data.amount === null || isNaN(Number(data.amount)) || Number(data.amount) <= 0) {
      missing.push('amount');
    }
    if (!data.description || typeof data.description !== 'string' || !data.description.trim()) {
      missing.push('description');
    }
    if (!data.category_name && !data.category) {
      missing.push('category_name');
    }

    const isReady = missing.length === 0;
    let clarification = '';

    if (!isReady) {
      clarification = `Please provide the following details to log the expense (or select them directly using the dropdown menu card below):\n` +
        missing.map((f, i) => `${i + 1}. **${f.replace('_', ' ').toUpperCase()}**`).join('\n');
    }

    return {
      action: 'create_expense',
      is_ready: isReady,
      missing_fields: missing,
      clarification_prompt: clarification,
      draft_payload: {
        amount: data.amount ? Number(data.amount) : undefined,
        description: data.description || '',
        category_name: data.category_name || data.category,
        payment_method: data.payment_method || 'CASH',
        notes: data.notes || '',
      },
    };
  },

  /**
   * Validates POS sale draft
   */
  validatePosSale(data: Record<string, any>): SlotValidationResult {
    const missing: string[] = [];
    if (!Array.isArray(data.items) || data.items.length === 0) {
      missing.push('items');
    }

    const isReady = missing.length === 0;
    let clarification = isReady ? '' : 'Please specify which product(s) and quantity to sell at the counter.';

    return {
      action: 'create_pos_sale',
      is_ready: isReady,
      missing_fields: missing,
      clarification_prompt: clarification,
      draft_payload: {
        items: data.items || [],
        customer_phone: data.customer_phone || '',
        discount_percent: data.discount_percent || 0,
        payment_method: data.payment_method || 'cash',
        paid_amount: data.paid_amount,
      },
    };
  },
};
