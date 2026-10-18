/**
 * Category Management Tool
 * Allows the AI agent to list and create inventory and online categories.
 */

import { aiFetch } from '../api-helper';

export interface CreateCategoryParams {
  name: string;
  description?: string;
  parent_id?: number;
}

export async function tool_create_category(
  params: CreateCategoryParams,
  authToken?: string
): Promise<{ success: boolean; message: string; category?: any; ui_action?: any }> {
  const { name, description = '', parent_id } = params;

  if (!name || name.trim().length === 0) {
    return { success: false, message: 'Category name is required.' };
  }

  const payload: any = {
    name: name.trim(),
    description: description.trim(),
  };

  if (parent_id) {
    payload.parent = parent_id;
  }

  try {
    const res = await aiFetch('/api/inventory/categories/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, authToken);

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const errMsg = Object.entries(errData)
        .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
        .join('; ') || `Server returned ${res.status}`;
      return { success: false, message: `Failed to create category: ${errMsg}` };
    }

    const created = await res.json();
    return {
      success: true,
      message: `✅ **Category Created Successfully!**\n\n- **Name:** ${created.name}\n- **ID:** #${created.id}\n- **Slug:** \`${created.slug}\`${created.description ? `\n- **Description:** ${created.description}` : ''}`,
      category: created,
      ui_action: {
        type: 'NAVIGATE',
        payload: { path: '/inventory/categories', reason: `Category "${created.name}" created` }
      }
    };
  } catch (err: any) {
    return { success: false, message: `Error creating category: ${err.message}` };
  }
}

export async function tool_list_categories(
  params?: { search?: string },
  authToken?: string
): Promise<{ success: boolean; message: string; count: number; categories: any[] }> {
  const search = params?.search ? `?search=${encodeURIComponent(params.search)}` : '';
  try {
    const res = await aiFetch(`/api/inventory/categories/${search}`, { method: 'GET' }, authToken);
    if (!res.ok) return { success: false, message: `Failed to fetch categories: ${res.statusText}`, count: 0, categories: [] };

    const data = await res.json();
    const categories: any[] = Array.isArray(data) ? data : data.results || [];

    if (categories.length === 0) {
      return {
        success: true,
        message: 'No categories found in store inventory.',
        count: 0,
        categories: []
      };
    }

    let md = `📂 **Store Categories (${categories.length} found):**\n\n`;
    md += `| ID | Category Name | Products Count | Total Stock |\n`;
    md += `| :--- | :--- | :--- | :--- |\n`;
    categories.slice(0, 15).forEach((c) => {
      md += `| #${c.id} | **${c.name}** | ${c.product_count ?? 0} | ${c.total_stock ?? 0} pcs |\n`;
    });

    if (categories.length > 15) {
      md += `\n*Showing top 15 of ${categories.length} categories. View all under [Categories](/inventory/categories).*`;
    }

    return {
      success: true,
      message: md,
      count: categories.length,
      categories
    };
  } catch (err: any) {
    return { success: false, message: `Error fetching categories: ${err.message}`, count: 0, categories: [] };
  }
}
