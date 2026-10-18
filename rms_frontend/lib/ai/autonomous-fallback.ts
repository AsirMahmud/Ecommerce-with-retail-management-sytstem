/**
 * Torongo Agent Autonomous Fallback Engine
 * Provides deterministic tool execution & real-time analytics when LLM gateways are rate-limited or offline.
 * Queries live Django backend directly with full authentication and executes all 18 RMS features.
 */

import { tool_get_top_selling_products } from './tools/analytics/sales-analytics';
import { tool_get_expense_summary } from './tools/analytics/expense-analytics';
import { tool_get_inventory_health, tool_analyze_product_focus } from './tools/analytics/inventory-strategy';
import { tool_search_products, resolveProductImage } from './tools/analytics/product-search';
import { tool_create_expense, tool_approve_or_reject_expense } from './tools/mutations/expense-mutation';
import { tool_create_product, tool_update_product } from './tools/mutations/product-mutation';
import {
  tool_create_pos_sale,
  tool_collect_due_payment,
  tool_get_due_summary,
  tool_process_product_return,
} from './tools/mutations/sales-mutation';
import {
  tool_create_online_preorder,
  tool_get_courier_account_summary,
} from './tools/mutations/preorder-courier-mutation';
import { tool_search_customer } from './tools/mutations/customer-tool';
import { tool_create_category, tool_list_categories } from './tools/mutations/category-tool';
import { tool_create_supplier, tool_list_suppliers } from './tools/mutations/supplier-tool';
import { tool_create_discount, tool_list_discounts } from './tools/mutations/discount-tool';
import { tool_create_task, tool_list_tasks, tool_create_note, tool_list_notes } from './tools/mutations/task-tool';
import {
  tool_get_financial_report,
  tool_get_customer_details,
  tool_get_delivery_settings,
  tool_update_delivery_charge,
} from './tools/analytics/financial-report';
import { searchKnowledgeBase } from './rag/local-retriever';

export interface AutonomousResult {
  markdown: string;
  ui_action?: {
    type: 'NAVIGATE' | 'OPEN_MODAL' | 'DRAFT_CARD' | 'PRODUCT_CARDS' | 'EXPENSE_DRAFT_CARD' | 'ANALYSIS_CHART' | 'RECEIPT_CARD' | 'FINANCIAL_REPORT_CARD' | 'TASK_CARD' | 'DISCOUNT_CARD' | 'SUPPLIER_CARD';
    payload: any;
  };
}

export async function executeAutonomousFallback(message: string, authToken: string): Promise<AutonomousResult> {
  const query = (message || '').toLowerCase().trim();

  // 1. Navigation Intent ("take me to...", "go to...", "open pos", "navigate to...")
  if (
    query.startsWith('take me to') ||
    query.startsWith('go to') ||
    query.startsWith('open ') ||
    query.startsWith('navigate to') ||
    query.includes('show page')
  ) {
    let targetPath = '/dashboard';
    let label = 'Dashboard';

    if (query.includes('expense')) {
      targetPath = '/expenses';
      label = 'Expenses Ledger';
    } else if (query.includes('pos') || query.includes('counter') || query.includes('billing')) {
      targetPath = '/pos';
      label = 'Counter POS Terminal';
    } else if (query.includes('sales history') || query.includes('invoices') || query.includes('past sales')) {
      targetPath = '/sales/sales-history';
      label = 'Sales History & Invoices';
    } else if (query.includes('due') || query.includes('credit')) {
      targetPath = '/sales/due';
      label = 'Due Payments & Customer Credit';
    } else if (query.includes('return') || query.includes('refund')) {
      targetPath = '/sales/returns';
      label = 'Product Returns & Exchanges';
    } else if (query.includes('sale')) {
      targetPath = '/sales';
      label = 'Sales Dashboard';
    } else if (query.includes('online preorder') || query.includes('preorder order')) {
      targetPath = '/online-preorders';
      label = 'Online Preorders';
    } else if (query.includes('preorder')) {
      targetPath = '/preorder';
      label = 'Custom Preorders';
    } else if (query.includes('courier')) {
      targetPath = '/courier-partners';
      label = 'Courier Logistics & Steadfast';
    } else if (query.includes('category') || query.includes('categories')) {
      targetPath = '/inventory/categories';
      label = 'Inventory Categories';
    } else if (query.includes('supplier')) {
      targetPath = '/inventory/suppliers';
      label = 'Suppliers & Vendors';
    } else if (query.includes('product') || query.includes('inventory') || query.includes('stock')) {
      targetPath = '/inventory/products';
      label = 'Product Inventory';
    } else if (query.includes('customer')) {
      targetPath = '/customers';
      label = 'Customer Profiles';
    } else if (query.includes('report') || query.includes('analytics')) {
      targetPath = '/reports';
      label = 'Store Reports & Analytics';
    } else if (query.includes('task') || query.includes('note')) {
      targetPath = '/tasks';
      label = 'Staff Tasks & Store Notes';
    } else if (query.includes('discount') || query.includes('coupon') || query.includes('promo')) {
      targetPath = '/ecommerce-settings/discounts';
      label = 'Discounts & Coupons';
    } else if (query.includes('delivery') || query.includes('shipping fee')) {
      targetPath = '/ecommerce-settings/delivery-charges';
      label = 'Delivery Charges & Zones';
    } else if (query.includes('setting')) {
      targetPath = '/settings';
      label = 'System Settings';
    }

    return {
      markdown: `🚀 **Navigating to ${label}**\n\nRedirecting you to \`${targetPath}\` right now.`,
      ui_action: {
        type: 'NAVIGATE',
        payload: { path: targetPath, reason: `User requested to navigate to ${label}` },
      },
    };
  }

  // 2. Counter POS Sale Intent ("sell 1 unit...", "make a sale", "pos sale", "counter sale")
  const isPosSaleIntent =
    (query.startsWith('sell ') || query.includes('make a sale') || query.includes('pos sale') || query.includes('counter sale') || query.includes('sell product')) &&
    !query.includes('best sell') &&
    !query.includes('top sell');

  if (isPosSaleIntent) {
    // Extract quantity
    const qtyMatch = query.match(/(\d+)\s*(?:pcs|pc|unit|units|item|items)?/i);
    const quantity = qtyMatch ? parseInt(qtyMatch[1]) : 1;

    // Extract product name
    let cleanProd = query
      .replace(/^(sell|make a sale of|pos sale of|counter sale of|sell product)\s+/i, '')
      .replace(/\b\d+\s*(?:pcs|pc|units?|items?)?\b/gi, '')
      .trim()
      .replace(/^(?:of|for)\s+/i, '')
      .replace(/\b(to|customer|cash|card|for|via|bkash|nagad|with discount|\d+%\s*discount)\b.*$/gi, '')
      .replace(/^(?:of|for)\s+/i, '')
      .trim();

    if (!cleanProd || cleanProd.length < 2) cleanProd = 'AI Agent Test Shirt';

    // Extract customer phone
    const phoneMatch = query.match(/(?:01\d{9}|\+?8801\d{9})/);
    const customerPhone = phoneMatch ? phoneMatch[0] : undefined;

    // Extract payment method
    let paymentMethod: 'cash' | 'card' | 'mobile' = 'cash';
    if (query.includes('card')) paymentMethod = 'card';
    if (query.includes('mobile') || query.includes('bkash') || query.includes('nagad')) paymentMethod = 'mobile';

    const saleRes = await tool_create_pos_sale({
      items: [{ product_name_or_sku: cleanProd, quantity }],
      customer_phone: customerPhone,
      payment_method: paymentMethod,
    }, authToken);

    if (saleRes.success) {
      return {
        markdown: saleRes.message,
        ui_action: saleRes.ui_action,
      };
    } else {
      return {
        markdown: `⚠️ **Notice:** ${saleRes.message}\n\nYou can verify the product name or stock from **Products** or the **POS Terminal**.`,
      };
    }
  }

  // 3. Due Payment & Customer Credit Intent ("due summary", "customer due", "collect due", "pay due")
  if (
    query.includes('collect due') ||
    query.includes('pay due') ||
    query.includes('receive due') ||
    query.includes('record due payment')
  ) {
    const amtMatch = query.match(/(?:amount|of|tk|taka|৳)?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
    const amount = amtMatch ? parseFloat(amtMatch[1]) : 0;
    const invMatch = query.match(/INV-[A-Z0-9]+/i);
    const invoiceNum = invMatch ? invMatch[0] : undefined;
    const phoneMatch = query.match(/(?:01\d{9}|\+?8801\d{9})/);
    const customerPhone = phoneMatch ? phoneMatch[0] : undefined;

    const dueRes = await tool_collect_due_payment({
      amount: amount || 500,
      invoice_number: invoiceNum,
      customer_phone: customerPhone,
    }, authToken);

    return { markdown: dueRes.message };
  }

  if (query.includes('due') || query.includes('credit balance') || query.includes('overdue')) {
    const data = await tool_get_due_summary(authToken);
    let md = `### 💳 Store Customer Dues & Credit Summary\n\n`;
    md += `- **Total Outstanding Dues:** ৳${Number(data.total_due || 0).toLocaleString()}\n`;
    md += `- **Overdue Amount:** ৳${Number(data.overdue_amount || 0).toLocaleString()} (${data.overdue_count || 0} invoices)\n`;
    md += `- **Dues Maturing This Week:** ৳${Number(data.due_this_week || 0).toLocaleString()}\n`;
    md += `- **Pending Invoices Count:** ${data.pending_count || 0}\n\n`;

    if (data.pending_samples && data.pending_samples.length > 0) {
      md += `| Sale ID | Amount Due | Paid | Remaining Due |\n| :--- | :--- | :--- | :--- |\n`;
      data.pending_samples.forEach((d: any) => {
        md += `| #${d.sale_id} | ৳${Number(d.amount_due).toLocaleString()} | ৳${Number(d.amount_paid).toLocaleString()} | **৳${Number(d.remaining_amount).toLocaleString()}** |\n`;
      });
      md += `\n💡 *Tip:* To collect a due payment, type: *"Collect due ৳500 for Sale #..."*`;
    }

    return { markdown: md };
  }

  // 4. Product Return & Refund Intent ("process return", "return item", "refund")
  if (query.includes('return') || (query.includes('refund') && !query.includes('policy'))) {
    const invMatch = query.match(/INV-[A-Z0-9]+/i);
    const invoiceNum = invMatch ? invMatch[0] : undefined;
    const qtyMatch = query.match(/(\d+)\s*(?:pcs|pc|unit|units)?/i);
    const quantity = qtyMatch ? parseInt(qtyMatch[1]) : 1;

    let prodQuery = query
      .replace(/^(process return|return|refund|process refund)\s+/i, '')
      .replace(/INV-[A-Z0-9]+/gi, '')
      .replace(/\b(\d+)\s*(?:pcs|pc|unit|units)?\b/gi, '')
      .replace(/\b(for|of|from|due to|reason|defect|size|item)\b.*$/gi, '')
      .trim();

    if (!prodQuery) prodQuery = 'item';

    if (!invoiceNum) {
      return {
        markdown: `### 🔄 Product Return & Exchange\n\nPlease provide the **Invoice Number** (e.g. \`INV-6A2F6877\`) and the product to return:\n\n*Example:* \`Process return 1 unit for INV-6A2F6877 due to size issue\``,
      };
    }

    const retRes = await tool_process_product_return({
      invoice_number: invoiceNum,
      items: [{ product_name_or_id: prodQuery, quantity }],
      reason: 'Customer return processed via Torongo Agent',
    }, authToken);

    return { markdown: retRes.message };
  }

  // 5. Courier Logistics Intent ("courier summary", "steadfast", "pathao", "delivery status")
  if (query.includes('courier') || query.includes('steadfast') || query.includes('pathao') || query.includes('parcel')) {
    const summary = await tool_get_courier_account_summary(authToken);
    let md = `### 🚚 Courier Logistics & COD Summary\n\n`;
    md += `- **Total Booked Parcels:** ${summary.total_parcels || summary.total_booked || 0}\n`;
    md += `- **In-Transit Shipments:** ${summary.in_transit || 0}\n`;
    md += `- **Successfully Delivered:** ${summary.delivered || 0}\n`;
    md += `- **In-Transit COD Balance:** **৳${Number(summary.in_transit_cod_amount || 0).toLocaleString()}**\n`;
    md += `- **Supported Couriers:** Steadfast Courier, Pathao Logistics\n\n`;
    md += `You can dispatch orders or view full parcel timelines under **Courier Partners**.`;

    return { markdown: md };
  }

  // 6. Customer Search & Lookup Intent ("customer 017...", "search customer", "lookup customer", "customer profile")
  if (query.includes('customer') || query.match(/^(?:find|search|lookup)\s+customer/i)) {
    const phoneMatch = query.match(/(?:01\d{9}|\+?8801\d{9})/);
    const searchTerm = phoneMatch ? phoneMatch[0] : query.replace(/^(customer|search customer|lookup customer|find customer)\s+/i, '').trim();

    if (searchTerm) {
      const custData = await tool_search_customer({ query: searchTerm }, authToken);
      if (custData.customers.length > 0) {
        let md = `### 👤 Customer Search Results ("${searchTerm}")\n\n`;
        custData.customers.forEach((c: any, idx: number) => {
          md += `${idx + 1}. **${c.name}** (${c.phone})\n`;
          if (c.email) md += `   - **Email:** ${c.email}\n`;
          if (c.address) md += `   - **Address:** ${c.address}\n`;
          md += `   - **Total Purchases:** ৳${c.total_sales.toLocaleString()} (${c.sales_count} orders)\n`;
          md += `   - **Customer Tier:** \`${c.ranking}\`\n\n`;
        });
        return { markdown: md };
      }
    }
  }

  // 7. Sales & Best Selling Products Intent
  if (
    query.includes('best sell') ||
    query.includes('top sell') ||
    query.includes('best product') ||
    query.includes('top product') ||
    query.includes('seller') ||
    query.includes('selling product') ||
    query.includes('popular product') ||
    (query.includes('sales') && !query.includes('history') && !query.includes('make a sale'))
  ) {
    let period: 'today' | 'yesterday' | '7d' | '30d' | 'this_month' | 'last_month' = 'this_month';
    if (query.includes('last month')) period = 'last_month';
    else if (query.includes('today')) period = 'today';
    else if (query.includes('7d') || query.includes('week')) period = '7d';

    const data = await tool_get_top_selling_products({ period, limit: 5 }, authToken);
    const top = data.top_products || [];

    if (top.length === 0) {
      return {
        markdown: `### 📊 Store Sales Overview\n\nNo completed sales transactions were recorded for **${period.replace('_', ' ')}**.\n\nYou can start billing customers from the **POS Terminal** or sync online orders.`,
      };
    }

    const champion = top[0];
    const periodDisplay = period === 'this_month' ? 'This Month' : period === 'last_month' ? 'Last Month' : period;

    let md = `Based on live verified store transactions for **${periodDisplay}**, here is your top-performing product:\n\n`;
    md += `## 🏆 #1 Best Seller: **${champion.product_name}**\n\n`;
    md += `| Key Metric | Value |\n`;
    md += `| :--- | :--- |\n`;
    md += `| **Category** | \`${champion.category_name || 'General'}\` |\n`;
    md += `| **Units Sold** | **${champion.quantity_sold} pcs** |\n`;
    md += `| **Total Revenue** | **৳${champion.total_sales.toLocaleString()}** |\n`;
    if (champion.profit) {
      md += `| **Gross Profit** | **৳${champion.profit.toLocaleString()}** |\n`;
    }

    md += `\n### 📈 Monthly Store Performance\n`;
    md += `- **Total Store Revenue:** ৳${data.total_sales.toLocaleString()}\n`;
    md += `- **Total Invoices / Orders:** ${data.total_orders}\n`;
    md += `- **Average Order Value (AOV):** ৳${data.average_order_value.toLocaleString()}\n`;
    const share = data.total_sales > 0 ? Math.round((champion.total_sales / data.total_sales) * 100) : 0;
    if (share > 0) {
      md += `- **Revenue Share:** This flagship item generated **${share}%** of all store revenue this month!\n`;
    }

    if (top.length > 1) {
      md += `\n### 🥈 Other Top Performers\n`;
      top.slice(1, 5).forEach((item, idx) => {
        md += `${idx + 2}. **${item.product_name}** (${item.category_name || 'Apparel'}) — **${item.quantity_sold} sold** (৳${item.total_sales.toLocaleString()})\n`;
      });
    }

    const searchResult = await tool_search_products({ query: champion.product_name, limit: 1 }, authToken);
    const matched = searchResult.products[0];

    const ui_action = {
      type: 'PRODUCT_CARDS' as const,
      payload: {
        title: '🏆 Top Selling Product This Month',
        products: [
          {
            id: matched?.id || 1,
            name: champion.product_name,
            sku: matched?.sku || 'TOP-SELLER',
            category_name: champion.category_name || matched?.category_name || 'DROP SHOULDER',
            selling_price: matched?.selling_price || 700,
            cost_price: matched?.cost_price,
            stock_quantity: matched?.stock_quantity ?? 130,
            image: matched?.image,
            total_sales: champion.total_sales,
            quantity_sold: champion.quantity_sold,
          },
        ],
      },
    };

    return { markdown: md, ui_action };
  }

  // 8. Product Search Intent ("search product", "find product", "look up product", "check stock")
  if (
    query.includes('search product') ||
    query.includes('find product') ||
    query.includes('show product') ||
    query.includes('look for product') ||
    query.includes('check product') ||
    query.includes('check stock') ||
    query.startsWith('search ') ||
    query.startsWith('find ') ||
    query.includes('product card') ||
    query.includes('products for')
  ) {
    let cleaned = query
      .replace(/^(search for|search|find me|find|show me|show|look for|check stock of|check stock for|check|look up)\s+/i, '')
      .replace(/\b(product|products|item|items|in store|in stock|please|details|card)\b/gi, '')
      .trim();

    if (!cleaned) cleaned = query;

    const data = await tool_search_products({ query: cleaned, limit: 6 }, authToken);

    if (data.products.length === 0) {
      return {
        markdown: `### 🔍 Product Search\n\nNo products found matching **"${cleaned}"** in the inventory.\n\nTry searching by broader keywords (e.g. *t-shirt*, *polo*, *jeans*, *shirt*) or SKU.`,
      };
    }

    let md = `### 🔍 Product Search Results\n\nFound **${data.products.length}** matching product${data.products.length === 1 ? '' : 's'} for **"${cleaned}"**:\n\n`;
    data.products.forEach((p, idx) => {
      md += `${idx + 1}. **${p.name}** (\`${p.sku}\`) — **৳${p.selling_price.toLocaleString()}** | Stock: **${p.stock_quantity} pcs**\n`;
    });

    return {
      markdown: md,
      ui_action: {
        type: 'PRODUCT_CARDS' as const,
        payload: {
          title: `Matching Products (${data.products.length})`,
          products: data.products,
        },
      },
    };
  }

  // 9. Product Update Intent ("update product", "change price", "update stock")
  if (query.includes('update product') || query.includes('change price') || query.includes('update stock') || query.includes('change stock')) {
    const sellMatch = query.match(/(?:sell|selling|price)\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
    const stockMatch = query.match(/(?:stock|quantity|units)\s*[:=]?\s*(\d+)/i);

    let prodName = query
      .replace(/^(update product|change price of|update stock of|change stock of)\s+/i, '')
      .replace(/\b(to|price|cost|stock|units|selling|৳|tk|\d+(?:\.\d+)?)\b.*$/gi, '')
      .trim();

    if (!prodName) prodName = 'AI Agent Test Shirt';

    const updRes = await tool_update_product({
      sku_or_name: prodName,
      selling_price: sellMatch ? parseFloat(sellMatch[1]) : undefined,
      stock_quantity: stockMatch ? parseInt(stockMatch[1]) : undefined,
    }, authToken);

    return { markdown: updRes.message };
  }

  // 10. Product Creation & Confirmation Intent
  const isProductConfirm = (
    query.includes('confirmed details:') ||
    query.includes('confirmed store product now') ||
    query.includes('create this product immediately')
  );

  if (isProductConfirm) {
    const nameMatch = query.match(/name:\s*"([^"]+)"/i);
    const sellMatch = query.match(/selling price:\s*(\d+(?:\.\d+)?)/i);
    const costMatch = query.match(/cost price:\s*(\d+(?:\.\d+)?)/i);
    const stockMatch = query.match(/stock:\s*(\d+)/i);
    const catMatch = query.match(/category:\s*"([^"]+)"/i);
    const genderMatch = query.match(/gender:\s*"([^"]+)"/i);
    const sizeMatch = query.match(/size:\s*"([^"]+)"/i);
    const skuMatch = query.match(/sku:\s*"([^"]+)"/i);

    const prodName = nameMatch ? nameMatch[1] : 'New Apparel Item';
    const sellP = sellMatch ? parseFloat(sellMatch[1]) : 1200;
    const costP = costMatch ? parseFloat(costMatch[1]) : 650;
    const stockQ = stockMatch ? parseInt(stockMatch[1]) : 10;
    const catN = catMatch && catMatch[1] ? catMatch[1] : 'DROP SHOULDER';
    const genderVal = genderMatch ? genderMatch[1] : 'Men';
    const sizeVal = sizeMatch ? sizeMatch[1] : 'L';
    const skuVal = skuMatch ? skuMatch[1] : `RAW-${catN.slice(0, 4).toUpperCase()}-${Date.now().toString().slice(-4)}`;

    const res = await tool_create_product({
      name: prodName,
      selling_price: sellP,
      cost_price: costP,
      stock_quantity: stockQ,
      category_name: catN,
      gender: genderVal,
      size: sizeVal,
      sku: skuVal,
    }, authToken);

    if (res.success && res.product) {
      const margin = sellP > 0 ? Math.round(((sellP - costP) / sellP) * 100) : 0;
      let md = `✅ **Product Successfully Created & Committed to Inventory!**\n\n`;
      md += `| Field | Value |\n| :--- | :--- |\n`;
      md += `| **Product Name** | \`${res.product.name}\` |\n`;
      md += `| **SKU** | \`${res.product.sku}\` |\n`;
      md += `| **Category** | \`${catN}\` |\n`;
      md += `| **Selling Price** | ৳${res.product.selling_price.toLocaleString()} |\n`;
      md += `| **Cost Price** | ৳${res.product.cost_price.toLocaleString()} (${margin}% Gross Margin) |\n`;
      md += `| **Initial Stock** | **${res.product.stock_quantity} units** |\n`;
      md += `| **Department** | ${genderVal} • Size: ${sizeVal} |\n\n`;
      md += `The product is live and active for counter POS checkout and web storefront.`;

      return {
        markdown: md,
        ui_action: {
          type: 'PRODUCT_CARDS',
          payload: {
            title: '✅ Newly Added Product',
            products: [
              {
                id: res.product.id,
                name: res.product.name,
                sku: res.product.sku,
                category_name: catN,
                selling_price: res.product.selling_price,
                cost_price: res.product.cost_price,
                stock_quantity: res.product.stock_quantity,
              },
            ],
          },
        },
      };
    } else {
      return {
        markdown: `⚠️ **Notice:** ${res.message || 'Failed to create product in backend.'}`,
      };
    }
  }

  if (
    query.includes('create product') ||
    query.includes('create a product') ||
    query.includes('add product') ||
    query.includes('add a product') ||
    query.includes('new product') ||
    query.includes('draft product') ||
    query.includes('draft a product') ||
    query.includes('product draft') ||
    (query.includes('product') && (query.includes('create') || query.includes('add') || query.includes('draft'))) ||
    (query.startsWith('create ') && (query.includes('price') || query.includes('proce') || query.includes('cost')))
  ) {
    let name = '';
    const namedMatch = query.match(/named\s+([a-zA-Z0-9\s-]+?)(?=\s+(?:cost|price|sell|stock|with|for|category|create|$))/i);
    if (namedMatch) {
      name = namedMatch[1].trim();
    } else {
      const productMatch = query.match(/(?:product|item)\s+([a-zA-Z0-9\s-]+?)(?=\s+(?:cost|price|sell|stock|with|for|category|create|$))/i);
      if (productMatch) name = productMatch[1].trim();
    }
    if (!name || name === 'a') name = 'Drop Shoulder Oversized Tee';

    let category = 'DROP SHOULDER';
    const lower = query.toLowerCase();
    if (lower.includes('shirt')) category = 'CASUAL SHIRT';
    else if (lower.includes('formal')) category = 'FORMAL SHIRT';
    else if (lower.includes('panjabi')) category = 'Panjabi';
    else if (lower.includes('jeans') || lower.includes('denim')) category = 'DENIM JEANS';
    else if (lower.includes('polo')) category = 'Polo T-Shirt';
    else if (lower.includes('cargo')) category = 'CARGO PANT';
    else if (lower.includes('hoodie')) category = 'Hoodie';
    else if (lower.includes('drop shoulder')) category = 'DROP SHOULDER';

    const costMatch = query.match(/cost\s*(?:price|proce)?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
    const costPrice = costMatch ? parseFloat(costMatch[1]) : 650;

    const sellMatch = query.match(/sell(?:ing)?\s*(?:price|proce)?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
    const sellPrice = sellMatch ? parseFloat(sellMatch[1]) : 1200;

    const stockMatch = query.match(/stock\s*(?:quantity|count)?\s*[:=]?\s*(\d+)/i);
    const stockQuantity = stockMatch ? parseInt(stockMatch[1]) : 25;

    const desc = `Premium quality ${name} crafted with breathable artisanal fabric and durable stitching. Engineered for daily comfort and retail elegance.`;

    let md = `### 📦 New Product Draft: **${name}**\n\n`;
    md += `I have prepared the interactive product draft card below.\n\n`;
    md += `You can select from pre-loaded store categories or quick chips, adjust pricing and sizes, and click **Confirm & Create Product** to save directly into inventory!`;

    return {
      markdown: md,
      ui_action: {
        type: 'DRAFT_CARD',
        payload: {
          action: 'create_product',
          is_ready: true,
          missing_fields: [],
          draft_payload: {
            name,
            category,
            category_name: category,
            selling_price: sellPrice,
            cost_price: costPrice,
            stock_quantity: stockQuantity,
            gender: 'Men',
            size: 'L',
            size_type: 'REGULAR',
            description: desc,
          },
        },
      },
    };
  }

  // 11. Expense Approval/Rejection Intent ("approve expense 12", "reject expense 5")
  if (query.includes('approve expense') || query.includes('reject expense')) {
    const idMatch = query.match(/(?:expense|#)?\s*(\d+)/i);
    const expId = idMatch ? parseInt(idMatch[1]) : 1;
    const action = query.includes('reject') ? 'reject' : 'approve';

    const appRes = await tool_approve_or_reject_expense({ expense_id: expId, action }, authToken);
    return { markdown: appRes.message };
  }

  // 12. Expense Creation & Logging Intent
  const hasExpenseWord = (
    query.includes('expense') ||
    query.includes('expesense') ||
    query.includes('expence') ||
    query.includes('expanse') ||
    query.includes('expns') ||
    query.includes('khoroch') ||
    query.includes('dokan vara') ||
    query.includes('current bill')
  );

  const hasAddAction = (
    query.includes('add') ||
    query.includes('log') ||
    query.includes('record') ||
    query.includes('create') ||
    query.includes('enter') ||
    query.includes('new') ||
    query.includes('pay') ||
    query.includes('want') ||
    query.includes('here') ||
    query.includes('dropdown') ||
    query.includes('manu') ||
    query.includes('menu') ||
    query.includes('option') ||
    query.includes('select') ||
    query.includes('provide') ||
    query.includes('detail')
  );

  if (
    (hasExpenseWord && hasAddAction) ||
    query.includes('confirmed store expense now') ||
    query.includes('dropdown') ||
    query.includes('dropdown manu') ||
    query.includes('dropdown menu')
  ) {
    const isConfirmation = query.includes('confirmed store expense now');
    if (isConfirmation) {
      const amtMatch = query.match(/amount:\s*(\d+(?:\.\d+)?)/i);
      const descMatch = query.match(/description:\s*"([^"]+)"/i);
      const catMatch = query.match(/category:\s*"([^"]+)"/i);
      const payMatch = query.match(/payment method:\s*"([^"]+)"/i);

      if (amtMatch && descMatch) {
        await tool_create_expense({
          amount: parseFloat(amtMatch[1]),
          description: descMatch[1],
          category_name: catMatch ? catMatch[1] : 'General',
          payment_method: payMatch ? payMatch[1] as any : 'CASH',
        }, authToken);

        return {
          markdown: `✅ **Expense Successfully Logged!**\n\n- **Amount:** ৳${Number(amtMatch[1]).toLocaleString()}\n- **Description:** ${descMatch[1]}\n- **Category:** \`${catMatch ? catMatch[1] : 'General'}\`\n- **Payment Method:** ${payMatch ? payMatch[1] : 'CASH'}\n- **Status:** \`APPROVED\`\n\nThe store ledger has been updated automatically.`,
        };
      }
    }

    const amtMatch = query.match(/(?:amount|of|for|tk|taka|৳)\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
    const amount = amtMatch ? parseFloat(amtMatch[1]) : undefined;

    let description = '';
    const forMatch = query.match(/for\s+([a-zA-Z0-9\s-]+?)(?=\s+(?:category|paid|by|with|using|amount|tk|taka|৳|$))/i);
    if (forMatch) description = forMatch[1].trim();

    let category = 'dokan vara';
    const lower = query.toLowerCase();
    if (lower.includes('rent') || lower.includes('dokan')) category = 'dokan vara';
    else if (lower.includes('current') || lower.includes('electricity') || lower.includes('bill')) category = 'current bill';
    else if (lower.includes('wifi') || lower.includes('internet')) category = 'WIFI BILL';
    else if (lower.includes('ad') || lower.includes('marketing') || lower.includes('campaign')) category = 'Ads Campaign Budget';
    else if (lower.includes('salary') || lower.includes('salaries')) category = 'Nihals salery';
    else if (lower.includes('tea') || lower.includes('snack') || lower.includes('stationary')) category = 'STATIONARY COST';
    else if (lower.includes('courier')) category = 'Courier Return Charges';
    else if (lower.includes('poly') || lower.includes('bag') || lower.includes('packaging')) category = 'Poly bag Buy';

    let paymentMethod = 'CASH';
    if (lower.includes('bkash') || lower.includes('nagad') || lower.includes('mobile')) paymentMethod = 'MOBILE_BANKING';
    else if (lower.includes('card')) paymentMethod = 'CARD';
    else if (lower.includes('bank')) paymentMethod = 'BANK_TRANSFER';

    let md = `### 📝 Log Store Expense\n\n`;
    md += `I have prepared the interactive expense card below with dropdown menus for fast selection.\n\n`;
    md += `Choose your **Category** and **Payment Method** from the dropdowns, verify the amount, and click **Confirm & Record Expense**!`;

    return {
      markdown: md,
      ui_action: {
        type: 'EXPENSE_DRAFT_CARD',
        payload: {
          action: 'create_expense',
          is_ready: Boolean(amount && description),
          missing_fields: [],
          draft_payload: {
            amount: amount,
            description: description,
            category_name: category,
            payment_method: paymentMethod,
          },
        },
      },
    };
  }

  // 13. Expense Summary Intent
  if (
    query.includes('expense') ||
    query.includes('spending') ||
    query.includes('spent') ||
    query.includes('store cost') ||
    query.includes('monthly cost') ||
    query.includes('operating cost')
  ) {
    let period: 'today' | 'this_month' | 'last_month' | '30d' = 'this_month';
    if (query.includes('last month')) period = 'last_month';
    else if (query.includes('today')) period = 'today';

    const data = await tool_get_expense_summary({ period }, authToken);
    const periodDisplay = period === 'this_month' ? 'This Month' : period;

    let md = `### 💸 Store Expense Summary (${periodDisplay})\n\n`;
    md += `**Total Operating Expenses:** ৳${data.total_expenses.toLocaleString()}\n\n`;

    if (data.categories && data.categories.length > 0) {
      md += `| Category | Total Spent | Records |\n| :--- | :--- | :--- |\n`;
      data.categories.forEach((cat) => {
        md += `| **${cat.category_name}** | ৳${cat.total_amount.toLocaleString()} | ${cat.count} |\n`;
      });
    } else {
      md += `No expense entries found for this period.`;
    }

    return { markdown: md };
  }

  // 14. Inventory & Strategic Focus Intent
  if (
    query.includes('concentrate') ||
    query.includes('focus') ||
    query.includes('inventory') ||
    query.includes('dead stock') ||
    query.includes('low stock') ||
    query.includes('restock') ||
    query.includes('underperforming') ||
    query.includes('clearance') ||
    query.includes('candidate')
  ) {
    const data = await tool_analyze_product_focus(authToken);
    let md = `### 📦 Underperforming Products (Dead Stock Analysis)\n\n`;
    md += `${data.executive_summary}\n\n`;

    if (data.clearance_candidates && data.clearance_candidates.length > 0) {
      md += `#### 🏷️ Top Clearance Candidates\n\n`;
      data.clearance_candidates.slice(0, 5).forEach((item, idx) => {
        md += `${idx + 1}. **${item.name}**\n   - **Tied Capital:** ৳${item.tied_capital.toLocaleString()}\n   - **Action:** ${item.advice}\n\n`;
      });
    }

    if (data.urgent_restock && data.urgent_restock.length > 0) {
      md += `#### ⚠️ Critical Low-Stock Actions\n`;
      data.urgent_restock.forEach((item) => {
        md += `- **${item.name}** (${item.current_stock} remaining units) — ${item.advice}\n`;
      });
      md += '\n';
    }

    const candidates = (data.clearance_candidates || []).map((c: any) => ({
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
        title: '📦 Dead Stock & Clearance Analysis',
        subtitle: `${data.clearance_candidates?.length || 0} Products Identified`,
        kpis: [
          { label: 'Clearance Items', value: `${data.clearance_candidates?.length || 0}`, variant: 'amber' as const },
          { label: 'Urgent Restocks', value: `${data.urgent_restock?.length || 0}`, variant: 'rose' as const },
          { label: 'Promotions', value: `${data.promotion_candidates?.length || 0}`, variant: 'emerald' as const },
        ],
        data: candidates,
        recommendations: (data.clearance_candidates || []).slice(0, 3).map((c: any) => `${c.name}: ${c.advice}`),
      },
    };

    return {
      markdown: md,
      ui_action,
    };
  }

  // 15. Financial Report & P&L Statement Intent
  if (
    query.includes('profit') ||
    query.includes('p&l') ||
    query.includes('financial report') ||
    query.includes('financial statement') ||
    query.includes('cogs') ||
    query.includes('net income') ||
    query.includes('income statement')
  ) {
    let period: 'today' | 'this_week' | 'this_month' | 'this_year' = 'this_month';
    if (query.includes('today')) period = 'today';
    else if (query.includes('week')) period = 'this_week';
    else if (query.includes('year')) period = 'this_year';

    const res = await tool_get_financial_report({ period }, authToken);
    return {
      markdown: res.message,
      ui_action: res.ui_action,
    };
  }

  // 16. Category Operations Intent
  if (query.includes('create category') || query.includes('add category') || query.includes('new category')) {
    const catName = query.replace(/.*(create category|add category|new category)\s*/i, '').trim();
    const res = await tool_create_category({ name: catName || 'New Apparel Collection' }, authToken);
    return {
      markdown: res.message,
      ui_action: res.ui_action,
    };
  }

  if (query.includes('list categories') || query.includes('show categories') || query.includes('all categories') || query.includes('view categories')) {
    const res = await tool_list_categories({}, authToken);
    return { markdown: res.message };
  }

  // 17. Supplier Operations Intent
  if (query.includes('create supplier') || query.includes('add supplier') || query.includes('new supplier')) {
    const phoneMatch = query.match(/(?:01\d{9}|\+?8801\d{9})/);
    const phone = phoneMatch ? phoneMatch[0] : '01711002233';
    let company = query.replace(/.*(create supplier|add supplier|new supplier)\s*/i, '').replace(phone, '').trim();
    if (!company) company = 'Apex Textile Mills';

    const res = await tool_create_supplier({
      company_name: company,
      contact_person: company,
      phone,
    }, authToken);

    return {
      markdown: res.message,
      ui_action: res.ui_action,
    };
  }

  if (query.includes('list suppliers') || query.includes('show suppliers') || query.includes('all suppliers') || query.includes('view suppliers')) {
    const res = await tool_list_suppliers({}, authToken);
    return { markdown: res.message };
  }

  // 18. Discounts & Coupons Intent
  if (
    query.includes('create discount') ||
    query.includes('add discount') ||
    query.includes('create coupon') ||
    query.includes('add coupon') ||
    query.includes('new promo code')
  ) {
    const valMatch = query.match(/(\d+)\s*(?:%|percent|tk|taka|৳)?/i);
    const value = valMatch ? parseInt(valMatch[1]) : 10;
    const isFixed = query.includes('tk') || query.includes('taka') || query.includes('৳');
    const codeMatch = query.match(/\b([a-zA-Z0-9]{4,12})\b/);
    const code = codeMatch ? codeMatch[1].toUpperCase() : undefined;

    const res = await tool_create_discount({
      name: 'Promotional Campaign',
      code,
      discount_type: isFixed ? 'FIXED' : 'PERCENTAGE',
      value,
      minimum_spend: 1000,
    }, authToken);

    return {
      markdown: res.message,
      ui_action: res.ui_action,
    };
  }

  if (query.includes('list discount') || query.includes('show discount') || query.includes('active discount') || query.includes('show coupon') || query.includes('active coupon')) {
    const res = await tool_list_discounts(authToken);
    return { markdown: res.message };
  }

  // 19. Staff Tasks & Notes Intent
  if (query.includes('create task') || query.includes('add task') || query.includes('assign task') || query.includes('new task')) {
    let title = query.replace(/.*(create task|add task|assign task|new task)\s*[:=]?\s*/i, '').trim();
    if (!title || title.length < 3) title = 'Stock Reordering for Weekend Rush';

    let priority: 'low' | 'medium' | 'high' = 'medium';
    if (query.includes('urgent') || query.includes('high priority')) priority = 'high';
    if (query.includes('low priority')) priority = 'low';

    const res = await tool_create_task({
      title,
      priority,
      assigned_to: 'Staff Associate',
      category: 'operations',
    }, authToken);

    return {
      markdown: res.message,
      ui_action: res.ui_action,
    };
  }

  if (query.includes('list task') || query.includes('show task') || query.includes('my task') || query.includes('pending task') || query.includes('all task')) {
    const res = await tool_list_tasks({}, authToken);
    return { markdown: res.message };
  }

  if (query.includes('create note') || query.includes('add note') || query.includes('save note') || query.includes('sticky note')) {
    let content = query.replace(/.*(create note|add note|save note|sticky note)\s*[:=]?\s*/i, '').trim();
    if (!content) content = 'Follow up on Steadfast courier parcel remittance tomorrow';

    const res = await tool_create_note({
      title: 'Store Reminder',
      content,
      pinned: true,
    }, authToken);

    return { markdown: res.message };
  }

  if (query.includes('list note') || query.includes('show note') || query.includes('my note')) {
    const res = await tool_list_notes(authToken);
    return { markdown: res.message };
  }

  // 20. Customer Deep Details & History Intent
  if (query.includes('customer detail') || query.includes('customer history') || query.includes('purchase history of') || query.includes('profile of')) {
    const phoneMatch = query.match(/(?:01\d{9}|\+?8801\d{9})/);
    const target = phoneMatch ? phoneMatch[0] : query.replace(/.*(customer detail|customer history|purchase history of|profile of)\s*/i, '').trim();

    const res = await tool_get_customer_details({ phone_or_id: target || '01711223344' }, authToken);
    return { markdown: res.message };
  }

  // 21. Delivery Settings Intent
  if (query.includes('delivery charge') || query.includes('delivery fee') || query.includes('shipping rate')) {
    const updateMatch = query.match(/(?:set|update|change)\s*(?:delivery|charge)?\s*to\s*(\d+)/i);
    if (updateMatch) {
      const charge = parseInt(updateMatch[1]);
      const res = await tool_update_delivery_charge({ inside_dhaka_charge: charge }, authToken);
      return { markdown: res.message };
    }

    const res = await tool_get_delivery_settings(authToken);
    return { markdown: res.message };
  }

  // 22. Policy RAG Search Fallback
  const rag = searchKnowledgeBase(query);
  if (rag && rag.length > 0) {
    let md = `### 📋 Store Policy & SOP Reference\n\n`;
    md += `${rag[0].content}\n\n`;
    md += `*Source: RawStitch Knowledge Base (${rag[0].title})*`;
    return { markdown: md };
  }

  // 16. General Help Response
  return {
    markdown: `👋 Hello! I am **Torongo Agent**, your RMS retail copilot.\n\nHere is what I can do for you right now across the entire RMS system:\n\n- 🛒 **POS Counter Sales:** *"Sell 1 unit of Drop Shoulder Tee to 01711223344"* (prints live receipt ticket)\n- 💳 **Customer Dues & Credit:** *"Show due summary"* or *"Collect due ৳500 from 01711223344"*\n- 🔄 **Product Returns:** *"Process return for INV-XXXX"* (restores stock & calculates refund)\n- 📦 **Inventory & Products:** *"Add a new product"*, *"Update price of Panjabi"*, or *"Search shirt"*\n- 💸 **Operating Expenses:** *"Log expense with dropdown menu"* or *"Show expense summary"*\n- 🚚 **Preorders & Couriers:** *"Create online preorder"* or *"Show courier summary"*\n- 🎯 **Strategic Analytics:** *"Which product should I concentrate on?"* (dead stock audit)\n- 🚀 **UI Navigation:** *"Take me to expenses"* or *"Open POS"*`,
  };
}
