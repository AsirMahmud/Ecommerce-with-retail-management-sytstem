/**
 * Expense Mutation Tool
 * Creates expenses, fetches categories, and handles approval/rejection workflows via /api/expenses/expenses/
 */

import { resolveCategory } from '../entity-resolver';
import { SlotFiller, SlotValidationResult } from '../slot-filler';
import { aiFetch } from '../api-helper';

export interface CreateExpenseInput {
  amount: number;
  description: string;
  category_name?: string;
  payment_method?: 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'MOBILE_BANKING' | 'OTHER';
  notes?: string;
  receipt?: string;
  status?: 'PENDING' | 'APPROVED';
}

export interface ExpenseMutationResult {
  success: boolean;
  expense?: {
    id: number;
    amount: number;
    description: string;
    category_name: string;
    status: string;
    payment_method: string;
  };
  validation?: SlotValidationResult;
  message: string;
}

export async function tool_create_expense(
  input: CreateExpenseInput,
  authToken?: string
): Promise<ExpenseMutationResult> {
  const validation = SlotFiller.validateExpense(input);
  if (!validation.is_ready) {
    return {
      success: false,
      validation,
      message: validation.clarification_prompt,
    };
  }

  // Resolve Category
  let categoryId = 1;
  let resolvedCatName = input.category_name || 'General';
  if (input.category_name) {
    const resolved = await resolveCategory(input.category_name, 'expense', authToken);
    if (resolved) {
      categoryId = resolved.id;
      resolvedCatName = resolved.name;
    }
  }

  const payload = {
    amount: Number(input.amount),
    description: input.description.trim(),
    category: categoryId,
    payment_method: input.payment_method || 'CASH',
    status: input.status || 'APPROVED',
    notes: input.notes || 'Recorded via Torongo Agent',
    date: new Date().toISOString().split('T')[0],
  };

  try {
    const res = await aiFetch('/api/expenses/expenses/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, authToken);

    if (!res.ok) {
      const errBody = await res.text();
      return {
        success: false,
        message: `Failed to record expense (HTTP ${res.status}): ${errBody}`,
      };
    }

    const created = await res.json();
    return {
      success: true,
      expense: {
        id: created.id,
        amount: Number(created.amount),
        description: created.description,
        category_name: resolvedCatName,
        status: created.status,
        payment_method: created.payment_method,
      },
      message: `Expense #${created.id} of ৳${Number(created.amount).toLocaleString()} recorded for "${created.description}" under category "${resolvedCatName}".`,
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Network error creating expense: ${err.message}`,
    };
  }
}

export async function tool_approve_or_reject_expense(
  params: {
    expense_id: number;
    action: 'approve' | 'reject';
    note?: string;
  },
  authToken?: string
): Promise<{ success: boolean; message: string }> {
  const endpoint = `/api/expenses/expenses/${params.expense_id}/${params.action}/`;

  try {
    const res = await aiFetch(endpoint, {
      method: 'POST',
      body: JSON.stringify({ note: params.note || '' }),
    }, authToken);

    if (!res.ok) {
      const err = await res.text();
      return {
        success: false,
        message: `Failed to ${params.action} expense #${params.expense_id} (HTTP ${res.status}): ${err}`,
      };
    }

    return {
      success: true,
      message: `Expense #${params.expense_id} was successfully ${params.action}d.`,
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Network error updating expense: ${err.message}`,
    };
  }
}

export async function tool_get_pending_expenses(
  authToken?: string
): Promise<{ success: boolean; expenses: any[]; total_pending_amount: number }> {
  try {
    const res = await aiFetch('/api/expenses/expenses/?status=PENDING', { method: 'GET' }, authToken);
    if (!res.ok) return { success: false, expenses: [], total_pending_amount: 0 };

    const data = await res.json();
    const list: any[] = Array.isArray(data) ? data : data.results || [];
    const total = list.reduce((acc, e) => acc + Number(e.amount || 0), 0);
    return { success: true, expenses: list, total_pending_amount: total };
  } catch (err) {
    return { success: false, expenses: [], total_pending_amount: 0 };
  }
}
