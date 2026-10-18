/**
 * Master Tool Executor
 * Routes tool call requests from OpenRouter LLM to the respective operational tool connectors.
 * Built with full fault tolerance: handles backend connection outages gracefully.
 */

import { tool_get_top_selling_products } from './analytics/sales-analytics';
import { tool_get_expense_summary } from './analytics/expense-analytics';
import { tool_get_inventory_health, tool_analyze_product_focus } from './analytics/inventory-strategy';
import { tool_search_products, resolveProductImage } from './analytics/product-search';
import { tool_create_product, tool_update_product } from './mutations/product-mutation';
import { tool_create_expense, tool_approve_or_reject_expense } from './mutations/expense-mutation';
import {
  tool_create_pos_sale,
  tool_collect_due_payment,
  tool_get_due_summary,
  tool_process_product_return,
} from './mutations/sales-mutation';
import { tool_create_online_preorder, tool_get_courier_account_summary } from './mutations/preorder-courier-mutation';
import { tool_search_customer, tool_create_customer } from './mutations/customer-tool';
import { tool_create_category, tool_list_categories } from './mutations/category-tool';
import { tool_create_supplier, tool_list_suppliers } from './mutations/supplier-tool';
import { tool_create_discount, tool_list_discounts } from './mutations/discount-tool';
import { tool_create_task, tool_list_tasks, tool_create_note, tool_list_notes } from './mutations/task-tool';
import {
  tool_get_financial_report,
  tool_get_customer_details,
  tool_get_delivery_settings,
  tool_update_delivery_charge,
} from './analytics/financial-report';

export interface ToolExecutionResponse {
  tool_name: string;
  result: any;
  ui_action?: {
    type: 'NAVIGATE' | 'OPEN_MODAL' | 'DRAFT_CARD' | 'PRODUCT_CARDS' | 'EXPENSE_DRAFT_CARD' | 'ANALYSIS_CHART' | 'RECEIPT_CARD' | 'FINANCIAL_REPORT_CARD' | 'TASK_CARD' | 'DISCOUNT_CARD' | 'SUPPLIER_CARD';
    payload: any;
  };
}

export async function executeToolCall(
  name: string,
  args: Record<string, any>,
  authToken?: string
): Promise<ToolExecutionResponse> {
  console.log(`[ToolExecutor] Executing "${name}" with args:`, JSON.stringify(args));

  try {
    switch (name) {
      // 1. Analytical & Search Tools
      case 'get_top_selling_products': {
        const result = await tool_get_top_selling_products(args as any, authToken);
        let ui_action: any = undefined;
        if (result.top_products && result.top_products.length > 0) {
          const topOne = result.top_products[0];
          const searchResult = await tool_search_products({ query: topOne.product_name, limit: 1 }, authToken);
          const matched = searchResult.products[0];
          ui_action = {
            type: 'PRODUCT_CARDS',
            payload: {
              title: '🏆 Top Selling Product',
              products: [
                {
                  id: matched?.id || 1,
                  name: topOne.product_name,
                  sku: matched?.sku || 'TOP-SELLER',
                  category_name: topOne.category_name || matched?.category_name || 'Apparel',
                  selling_price: matched?.selling_price || 700,
                  cost_price: matched?.cost_price,
                  stock_quantity: matched?.stock_quantity ?? 130,
                  image: matched?.image,
                  total_sales: topOne.total_sales,
                  quantity_sold: topOne.quantity_sold,
                },
              ],
            },
          };
        }
        return { tool_name: name, result, ui_action };
      }

      case 'search_products': {
        const result = await tool_search_products(args as any, authToken);
        const queryLower = (args.query || '').toLowerCase();
        const isAnalysisIntent =
          queryLower.includes('summary') ||
          queryLower.includes('analysis') ||
          queryLower.includes('stock') ||
          queryLower.includes('chart') ||
          queryLower.includes('graph') ||
          queryLower.includes('health') ||
          queryLower.includes('breakdown');

        let ui_action: any = undefined;
        if (result.products.length > 0) {
          if (isAnalysisIntent) {
            const totalStock = result.products.reduce((acc, p) => acc + (p.stock_quantity || 0), 0);
            const outOfStock = result.products.filter((p) => p.stock_quantity === 0).length;
            const totalVal = result.products.reduce((acc, p) => acc + ((p.stock_quantity || 0) * (p.selling_price || 0)), 0);

            ui_action = {
              type: 'ANALYSIS_CHART',
              payload: {
                title: `📊 Product Inventory Analysis ("${result.query}")`,
                subtitle: `${result.products.length} Products Audited`,
                kpis: [
                  { label: 'Total Units', value: `${totalStock} pcs`, variant: 'indigo' },
                  { label: 'Out of Stock', value: `${outOfStock} items`, variant: outOfStock > 0 ? 'rose' : 'emerald' },
                  { label: 'Total Value', value: `৳${totalVal.toLocaleString()}`, variant: 'emerald' },
                ],
                data: result.products.map((p) => ({
                  name: p.name,
                  stock: p.stock_quantity,
                  price: p.selling_price,
                  value: (p.stock_quantity || 0) * (p.selling_price || 0),
                  status: p.stock_quantity === 0 ? 'Out of Stock' : p.stock_quantity < 5 ? 'Low Stock' : 'Healthy',
                  category: p.category_name,
                  image: p.image,
                })),
                statusDistribution: [
                  { name: 'Healthy', value: result.products.filter((p) => p.stock_quantity >= 5).length, color: '#10B981' },
                  { name: 'Low Stock', value: result.products.filter((p) => p.stock_quantity > 0 && p.stock_quantity < 5).length, color: '#F59E0B' },
                  { name: 'Out of Stock', value: outOfStock, color: '#F43F5E' },
                ],
              },
            };
          } else {
            ui_action = {
              type: 'PRODUCT_CARDS',
              payload: {
                title: `Found ${result.products.length} Products for "${result.query}"`,
                products: result.products,
              },
            };
          }
        }

        return { tool_name: name, result, ui_action };
      }

      case 'get_expense_summary': {
        const result = await tool_get_expense_summary(args as any, authToken);
        return { tool_name: name, result };
      }

      case 'get_inventory_health': {
        const result = await tool_get_inventory_health(authToken);
        const sampleData = (result.dead_stock_samples || []).map((p: any) => ({
          name: p.name,
          stock: p.stock || 0,
          price: p.selling_price || 0,
          value: p.cost_value || (p.stock || 0) * (p.cost_price || p.selling_price || 0),
          status: (p.stock || 0) === 0 ? 'Out of Stock' : (p.stock || 0) < 5 ? 'Low Stock' : 'Dead Stock',
          category: p.category_name || 'Apparel',
          image: resolveProductImage(p.name, p.image, p.category_name),
        }));

        const ui_action = {
          type: 'ANALYSIS_CHART' as const,
          payload: {
            title: '📊 Inventory Health & Stock Analysis',
            subtitle: `${(result.healthy_count || 0) + (result.low_stock_count || 0) + (result.out_of_stock_count || 0)} SKUs Audited`,
            kpis: [
              { label: 'Total Units', value: `${result.total_stock_units} pcs`, variant: 'indigo' as const },
              { label: 'Healthy Stock', value: `${result.healthy_count} items`, variant: 'emerald' as const },
              { label: 'Low Stock', value: `${result.low_stock_count} items`, variant: 'amber' as const },
              { label: 'Out of Stock', value: `${result.out_of_stock_count} items`, variant: 'rose' as const },
            ],
            statusDistribution: [
              { name: 'Healthy', value: result.healthy_count || 0, color: '#10B981' },
              { name: 'Low Stock', value: result.low_stock_count || 0, color: '#F59E0B' },
              { name: 'Out of Stock', value: result.out_of_stock_count || 0, color: '#F43F5E' },
              { name: 'Dead Stock', value: result.dead_stock_count || 0, color: '#E11D48' },
            ],
            data: sampleData,
            recommendations: [
              result.dead_stock_capital > 0 ? `Free up ৳${result.dead_stock_capital.toLocaleString()} idle capital by clearance discounting dead stock.` : 'Stock circulation velocity is healthy.',
              result.out_of_stock_count > 0 ? `Restock ${result.out_of_stock_count} depleted product lines immediately.` : 'No critical out-of-stock items detected.',
            ],
          },
        };

        return { tool_name: name, result, ui_action };
      }

      case 'analyze_product_focus': {
        const result = await tool_analyze_product_focus(authToken);
        const candidates = (result.clearance_candidates || []).map((c: any) => ({
          name: c.name,
          stock: c.stock || 0,
          price: c.selling_price || 0,
          value: c.tied_capital || (c.stock || 0) * (c.cost_price || 0),
          status: 'Dead Stock',
          category: c.category_name || 'Apparel',
          image: resolveProductImage(c.name, c.image, c.category_name),
        }));

        const ui_action = {
          type: 'ANALYSIS_CHART' as const,
          payload: {
            title: '🎯 Strategic Product Focus & Clearance Analysis',
            subtitle: 'Action Plan for Dead Stock & Replenishment',
            kpis: [
              { label: 'Clearance Items', value: `${result.clearance_candidates?.length || 0}`, variant: 'amber' as const },
              { label: 'Urgent Restocks', value: `${result.urgent_restock?.length || 0}`, variant: 'rose' as const },
              { label: 'Promotions', value: `${result.promotion_candidates?.length || 0}`, variant: 'emerald' as const },
            ],
            data: candidates,
            recommendations: (result.clearance_candidates || []).slice(0, 3).map((c: any) => `${c.name}: ${c.advice}`),
          },
        };

        return { tool_name: name, result, ui_action };
      }

      // 2. Mutation Tools
      case 'create_product': {
        const result = await tool_create_product(args as any, authToken);
        if (result.validation && !result.validation.is_ready) {
          return {
            tool_name: name,
            result,
            ui_action: {
              type: 'DRAFT_CARD',
              payload: result.validation,
            },
          };
        }
        return { tool_name: name, result };
      }

      case 'update_product': {
        const result = await tool_update_product(args as any, authToken);
        return { tool_name: name, result };
      }

      case 'create_expense': {
        const result = await tool_create_expense(args as any, authToken);
        if (result.validation && !result.validation.is_ready) {
          return {
            tool_name: name,
            result,
            ui_action: {
              type: 'EXPENSE_DRAFT_CARD',
              payload: result.validation,
            },
          };
        }
        return { tool_name: name, result };
      }

      case 'approve_or_reject_expense': {
        const result = await tool_approve_or_reject_expense(args as any, authToken);
        return { tool_name: name, result };
      }

      case 'create_pos_sale': {
        const result = await tool_create_pos_sale(args as any, authToken);
        return {
          tool_name: name,
          result,
          ui_action: result.ui_action,
        };
      }

      case 'get_due_summary': {
        const result = await tool_get_due_summary(authToken);
        return { tool_name: name, result };
      }

      case 'collect_due_payment': {
        const result = await tool_collect_due_payment(args as any, authToken);
        return { tool_name: name, result };
      }

      case 'process_product_return': {
        const result = await tool_process_product_return(args as any, authToken);
        return { tool_name: name, result };
      }

      case 'create_online_preorder': {
        const result = await tool_create_online_preorder(args as any, authToken);
        return { tool_name: name, result };
      }

      case 'get_courier_summary': {
        const result = await tool_get_courier_account_summary(authToken);
        return { tool_name: name, result };
      }

      case 'search_customer': {
        const result = await tool_search_customer(args as any, authToken);
        return { tool_name: name, result };
      }

      case 'create_customer': {
        const result = await tool_create_customer(args as any, authToken);
        return { tool_name: name, result };
      }

      case 'create_category': {
        const result = await tool_create_category(args as any, authToken);
        return { tool_name: name, result, ui_action: result.ui_action };
      }

      case 'list_categories': {
        const result = await tool_list_categories(args as any, authToken);
        return { tool_name: name, result };
      }

      case 'create_supplier': {
        const result = await tool_create_supplier(args as any, authToken);
        return { tool_name: name, result, ui_action: result.ui_action };
      }

      case 'list_suppliers': {
        const result = await tool_list_suppliers(args as any, authToken);
        return { tool_name: name, result };
      }

      case 'create_discount': {
        const result = await tool_create_discount(args as any, authToken);
        return { tool_name: name, result, ui_action: result.ui_action };
      }

      case 'list_discounts': {
        const result = await tool_list_discounts(authToken);
        return { tool_name: name, result };
      }

      case 'create_task': {
        const result = await tool_create_task(args as any, authToken);
        return { tool_name: name, result, ui_action: result.ui_action };
      }

      case 'list_tasks': {
        const result = await tool_list_tasks(args as any, authToken);
        return { tool_name: name, result };
      }

      case 'create_note': {
        const result = await tool_create_note(args as any, authToken);
        return { tool_name: name, result };
      }

      case 'list_notes': {
        const result = await tool_list_notes(authToken);
        return { tool_name: name, result };
      }

      case 'get_financial_report': {
        const result = await tool_get_financial_report(args as any, authToken);
        return { tool_name: name, result, ui_action: result.ui_action };
      }

      case 'get_customer_details': {
        const result = await tool_get_customer_details(args as any, authToken);
        return { tool_name: name, result };
      }

      case 'get_delivery_settings': {
        const result = await tool_get_delivery_settings(authToken);
        return { tool_name: name, result };
      }

      case 'update_delivery_charge': {
        const result = await tool_update_delivery_charge(args as any, authToken);
        return { tool_name: name, result };
      }

      // 3. UI Navigation Tool
      case 'navigate_ui': {
        return {
          tool_name: name,
          result: { navigated_to: args.path, status: 'success' },
          ui_action: {
            type: 'NAVIGATE',
            payload: { path: args.path, reason: args.reason },
          },
        };
      }

      default:
        return {
          tool_name: name,
          result: { error: `Tool "${name}" is not implemented.` },
        };
    }
  } catch (err: any) {
    console.warn(`[ToolExecutor] Gracefully caught error in "${name}":`, err.message);
    return {
      tool_name: name,
      result: {
        status: 'error',
        error: `Database connection error: Unable to communicate with rms_backend at http://127.0.0.1:8000 (${err.message}). Please ensure the Django server is running.`,
      },
    };
  }
}
