/**
 * Supplier Management Tool
 * Allows the AI agent to list, view, and add suppliers/vendors to the RMS.
 */

import { aiFetch } from '../api-helper';

export interface CreateSupplierParams {
  contact_person: string;
  phone: string;
  company_name?: string;
  email?: string;
  address?: string;
  tax_number?: string;
}

export async function tool_create_supplier(
  params: CreateSupplierParams,
  authToken?: string
): Promise<{ success: boolean; message: string; supplier?: any; ui_action?: any }> {
  const {
    contact_person,
    phone,
    company_name = '',
    email = '',
    address = '',
    tax_number = '',
  } = params;

  if (!contact_person || !phone) {
    return {
      success: false,
      message: 'Both contact person name and phone number are required to create a supplier.',
    };
  }

  const payload = {
    contact_person: contact_person.trim(),
    phone: phone.trim(),
    company_name: (company_name || contact_person).trim(),
    email: email.trim() || undefined,
    address: address.trim() || undefined,
    tax_number: tax_number.trim() || undefined,
    is_active: true,
  };

  try {
    const res = await aiFetch('/api/supplier/suppliers/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, authToken);

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const errMsg = Object.entries(errData)
        .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
        .join('; ') || `Server returned ${res.status}`;
      return { success: false, message: `Failed to create supplier: ${errMsg}` };
    }

    const created = await res.json();
    return {
      success: true,
      message: `🏢 **Supplier Added Successfully!**\n\n- **Company:** ${created.company_name}\n- **Contact Person:** ${created.contact_person}\n- **Phone:** ${created.phone}${created.email ? `\n- **Email:** ${created.email}` : ''}${created.address ? `\n- **Address:** ${created.address}` : ''}`,
      supplier: created,
      ui_action: {
        type: 'SUPPLIER_CARD',
        payload: created,
      },
    };
  } catch (err: any) {
    return { success: false, message: `Error creating supplier: ${err.message}` };
  }
}

export async function tool_list_suppliers(
  params?: { search?: string },
  authToken?: string
): Promise<{ success: boolean; message: string; count: number; suppliers: any[] }> {
  const searchParam = params?.search ? `?search=${encodeURIComponent(params.search)}` : '';
  try {
    const res = await aiFetch(`/api/supplier/suppliers/${searchParam}`, { method: 'GET' }, authToken);
    if (!res.ok) return { success: false, message: `Failed to fetch suppliers: ${res.statusText}`, count: 0, suppliers: [] };

    const data = await res.json();
    const suppliers: any[] = Array.isArray(data) ? data : data.results || [];

    if (suppliers.length === 0) {
      return {
        success: true,
        message: 'No registered suppliers found in the system.',
        count: 0,
        suppliers: [],
      };
    }

    let md = `🏭 **Store Suppliers (${suppliers.length} found):**\n\n`;
    md += `| ID | Company | Contact Person | Phone | Products Linked |\n`;
    md += `| :--- | :--- | :--- | :--- | :--- |\n`;
    suppliers.slice(0, 15).forEach((s) => {
      md += `| #${s.id} | **${s.company_name || 'N/A'}** | ${s.contact_person} | \`${s.phone}\` | ${s.products_count ?? 0} |\n`;
    });

    return {
      success: true,
      message: md,
      count: suppliers.length,
      suppliers,
    };
  } catch (err: any) {
    return { success: false, message: `Error fetching suppliers: ${err.message}`, count: 0, suppliers: [] };
  }
}
