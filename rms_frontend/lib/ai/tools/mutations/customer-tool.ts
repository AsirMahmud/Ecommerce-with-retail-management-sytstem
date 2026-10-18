/**
 * Customer Management Tool
 * Connects to Django backend (/api/customer/customers/)
 * Supports customer search, profile lookup, due balance inspection, and customer creation.
 */

import { aiFetch } from '../api-helper';

export interface CreateCustomerInput {
  first_name: string;
  last_name?: string;
  phone: string;
  email?: string;
  address?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
}

export interface SearchCustomerInput {
  query: string;
}

export async function tool_search_customer(
  input: SearchCustomerInput,
  authToken?: string
): Promise<{ success: boolean; customers: any[]; message: string }> {
  try {
    const res = await aiFetch(`/api/customer/customers/?search=${encodeURIComponent(input.query)}`, {
      method: 'GET',
    }, authToken);

    if (!res.ok) {
      return { success: false, customers: [], message: `Customer search returned HTTP ${res.status}.` };
    }

    const data = await res.json();
    const list: any[] = Array.isArray(data) ? data : data.results || [];

    if (list.length === 0) {
      return {
        success: true,
        customers: [],
        message: `No customer records found matching "${input.query}".`,
      };
    }

    const formatted = list.slice(0, 5).map((c: any) => ({
      id: c.id,
      name: `${c.first_name || ''} ${c.last_name || ''}`.trim() || 'Valued Customer',
      phone: c.phone || 'N/A',
      email: c.email || '',
      address: c.address || '',
      total_sales: Number(c.total_sales || 0),
      sales_count: c.sales_count || 0,
      ranking: c.ranking || 'Standard',
      last_sale_date: c.last_sale_date || null,
    }));

    return {
      success: true,
      customers: formatted,
      message: `Found ${formatted.length} customer profile(s) for "${input.query}".`,
    };
  } catch (err: any) {
    return { success: false, customers: [], message: `Error searching customer: ${err.message}` };
  }
}

export async function tool_create_customer(
  input: CreateCustomerInput,
  authToken?: string
): Promise<{ success: boolean; customer?: any; message: string }> {
  const payload = {
    first_name: input.first_name.trim(),
    last_name: (input.last_name || '').trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() || '',
    address: input.address?.trim() || '',
    gender: input.gender || 'MALE',
    is_active: true,
  };

  try {
    const res = await aiFetch('/api/customer/customers/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, authToken);

    if (!res.ok) {
      const err = await res.text();
      return { success: false, message: `Failed to create customer: ${err}` };
    }

    const created = await res.json();
    const fullName = `${created.first_name} ${created.last_name || ''}`.trim();

    return {
      success: true,
      customer: created,
      message: `Customer profile for "${fullName}" (${created.phone}) registered successfully.`,
    };
  } catch (err: any) {
    return { success: false, message: `Error creating customer: ${err.message}` };
  }
}
