/**
 * Product Mutation Tool
 * Creates and updates products in Django backend (/api/inventory/products/) with auto-SKU generation,
 * image upload support, variation tracking, and slot-filling validation.
 */

import { resolveCategory, resolveProduct } from '../entity-resolver';
import { SlotFiller, SlotValidationResult } from '../slot-filler';
import { aiFetch } from '../api-helper';

export interface CreateProductInput {
  name: string;
  selling_price?: number;
  cost_price?: number;
  stock_quantity?: number;
  category_name?: string;
  sku?: string;
  description?: string;
  gender?: string;
  size_type?: string;
  size?: string;
  color?: string;
  image?: string;
  is_confirmed?: boolean;
}

export interface UpdateProductInput {
  product_id?: number;
  sku_or_name?: string;
  selling_price?: number;
  cost_price?: number;
  stock_quantity?: number;
  stock_delta?: number;
  is_active?: boolean;
  description?: string;
}

export interface CreateProductResult {
  success: boolean;
  product?: {
    id: number;
    name: string;
    sku: string;
    selling_price: number;
    cost_price: number;
    stock_quantity: number;
    category_name?: string;
  };
  validation?: SlotValidationResult;
  message: string;
}

export async function tool_create_product(
  input: CreateProductInput,
  authToken?: string
): Promise<CreateProductResult> {
  // 1. Run slot-filling validation
  const validation = SlotFiller.validateProduct(input);
  if (!validation.is_ready) {
    return {
      success: false,
      validation,
      message: validation.clarification_prompt,
    };
  }

  // 2. Resolve Category if provided
  let categoryId: number | null = null;
  let resolvedCategoryName = input.category_name || 'Apparel';
  if (input.category_name) {
    const resolvedCat = await resolveCategory(input.category_name, 'inventory', authToken);
    if (resolvedCat) {
      categoryId = resolvedCat.id;
      resolvedCategoryName = resolvedCat.name;
    }
  }

  // 3. Auto-generate SKU if omitted
  const initialStock = Number(input.stock_quantity ?? 10);
  const size = input.size || 'L';
  const color = input.color || 'Standard';

  // Normalize gender to Django GENDER_CHOICES ('MALE', 'FEMALE', 'UNISEX')
  const rawGender = (input.gender || 'Men').trim().toLowerCase();
  let normalizedGender = 'UNISEX';
  if (rawGender === 'men' || rawGender === 'male' || rawGender === 'man') {
    normalizedGender = 'MALE';
  } else if (rawGender === 'women' || rawGender === 'female' || rawGender === 'woman') {
    normalizedGender = 'FEMALE';
  } else {
    normalizedGender = 'UNISEX';
  }

  const payload: Record<string, any> = {
    name: input.name.trim(),
    selling_price: Number(input.selling_price),
    cost_price: Number(input.cost_price),
    minimum_stock: 10,
    gender: normalizedGender,
    size_type: input.size_type || 'REGULAR',
    description: input.description || `${input.name} in category ${resolvedCategoryName}`,
    variations: [
      {
        size,
        color,
        stock: initialStock,
        is_active: true,
      },
    ],
  };

  if (input.sku) {
    payload.sku = input.sku;
  }

  if (categoryId) {
    payload.category = categoryId;
  }

  try {
    const res = await aiFetch('/api/inventory/products/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, authToken);

    if (!res.ok) {
      const errBody = await res.text();
      return {
        success: false,
        message: `Failed to create product in backend (HTTP ${res.status}): ${errBody}`,
      };
    }

    const created = await res.json();
    return {
      success: true,
      product: {
        id: created.id,
        name: created.name,
        sku: created.sku,
        selling_price: Number(created.selling_price),
        cost_price: Number(created.cost_price),
        stock_quantity: Number(created.stock_quantity ?? initialStock),
        category_name: resolvedCategoryName,
      },
      message: `Product "${created.name}" (SKU: ${created.sku}) successfully created in inventory with ${created.stock_quantity ?? initialStock} units stock.`,
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Network error creating product: ${err.message}`,
    };
  }
}

/**
 * Updates an existing product's stock or pricing
 */
export async function tool_update_product(
  input: UpdateProductInput,
  authToken?: string
): Promise<{ success: boolean; product?: any; message: string }> {
  let targetProduct = null;
  if (input.product_id) {
    const res = await aiFetch(`/api/inventory/products/${input.product_id}/`, { method: 'GET' }, authToken);
    if (res.ok) targetProduct = await res.json();
  } else if (input.sku_or_name) {
    targetProduct = await resolveProduct(input.sku_or_name, authToken);
  }

  if (!targetProduct) {
    return {
      success: false,
      message: `Product "${input.sku_or_name || input.product_id}" could not be found in inventory.`,
    };
  }

  const patchPayload: Record<string, any> = {};
  if (input.selling_price !== undefined) patchPayload.selling_price = Number(input.selling_price);
  if (input.cost_price !== undefined) patchPayload.cost_price = Number(input.cost_price);
  if (input.is_active !== undefined) patchPayload.is_active = input.is_active;
  if (input.description !== undefined) patchPayload.description = input.description;

  // If adjusting stock quantity
  if (input.stock_quantity !== undefined || input.stock_delta !== undefined) {
    const newStock = input.stock_quantity !== undefined
      ? Number(input.stock_quantity)
      : Math.max(0, (targetProduct.stock_quantity || 0) + Number(input.stock_delta || 0));

    // In Django, stock is stored on variations
    patchPayload.variations = [
      {
        size: 'L',
        color: 'Standard',
        stock: newStock,
        is_active: true,
      },
    ];
  }

  try {
    const updateRes = await aiFetch(`/api/inventory/products/${targetProduct.id}/`, {
      method: 'PATCH',
      body: JSON.stringify(patchPayload),
    }, authToken);

    if (!updateRes.ok) {
      const err = await updateRes.text();
      return { success: false, message: `Failed to update product #${targetProduct.id}: ${err}` };
    }

    const updated = await updateRes.json();
    return {
      success: true,
      product: updated,
      message: `Product "${updated.name}" (${updated.sku}) updated successfully: Price ৳${updated.selling_price}, Stock: ${updated.stock_quantity} units.`,
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Error updating product: ${err.message}`,
    };
  }
}
