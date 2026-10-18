import { OpenRouterTool } from '../openrouter-client';

/**
 * Master RMS Tool Definitions for LLM Function Calling
 * Formatted cleanly with compact parameter schemas to minimize prompt tokens.
 * Encompasses 100% of RMS retail operations.
 */

export const RMS_TOOLS: OpenRouterTool[] = [
  // 1. Analytical & Search Tools
  {
    type: 'function',
    function: {
      name: 'get_top_selling_products',
      description: 'Get best selling products, units sold, and revenue breakdown for a given period (today, this_month, 30d).',
      parameters: {
        type: 'object',
        properties: {
          period: { type: 'string', enum: ['today', 'this_month', 'last_month', '30d'], description: 'Time range for sales' },
          limit: { type: 'number', description: 'Number of top products (default 5)' },
          category: { type: 'string', description: 'Optional category filter' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_expense_summary',
      description: 'Get total expense amount and category-wise breakdown (Rent, Courier, Salaries, Utilities, etc.) for a period.',
      parameters: {
        type: 'object',
        properties: {
          period: { type: 'string', enum: ['today', 'this_month', 'last_month', '30d'], description: 'Time range for expenses' },
          category: { type: 'string', description: 'Optional specific expense category' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_inventory_health',
      description: 'Get inventory health metrics including total stock units, dead stock count, out-of-stock count, and idle capital in BDT.',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'analyze_product_focus',
      description: 'Strategic advisory tool that cross-references sales velocity, profit margins, and dead stock to advise which product to concentrate on for maximum profit.',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_products',
      description: 'Searches for products in the store inventory by name, keyword, category, or SKU to check prices, available stock, and show product cards.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Product title, keyword, or SKU to search for' },
          category: { type: 'string', description: 'Optional category name filter' },
          limit: { type: 'number', description: 'Maximum products to return (default 5)' },
        },
        required: ['query'],
      },
    },
  },

  // 2. Operational Mutation Tools (Worker)
  {
    type: 'function',
    function: {
      name: 'create_product',
      description: 'Adds a new product to inventory. If price or stock are omitted, agent generates an interactive Product Draft Card.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Product title / name' },
          selling_price: { type: 'number', description: 'Retail selling price in BDT' },
          cost_price: { type: 'number', description: 'Cost / purchase price in BDT' },
          stock_quantity: { type: 'number', description: 'Initial stock quantity' },
          category_name: { type: 'string', description: 'Category name (e.g. DROP SHOULDER, CASUAL SHIRT, Panjabi, DENIM JEANS)' },
          sku: { type: 'string', description: 'Optional SKU (auto-generated if omitted)' },
          gender: { type: 'string', enum: ['Men', 'Women', 'Unisex'], description: 'Apparel department' },
          size: { type: 'string', description: 'Default variation size (e.g. S, M, L, XL)' },
        },
        required: ['name'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_product',
      description: 'Updates an existing product in inventory (adjust price, cost, or stock quantity).',
      parameters: {
        type: 'object',
        properties: {
          sku_or_name: { type: 'string', description: 'Product title or SKU to update' },
          selling_price: { type: 'number', description: 'New retail selling price in BDT' },
          cost_price: { type: 'number', description: 'New cost price in BDT' },
          stock_quantity: { type: 'number', description: 'New total stock quantity' },
          stock_delta: { type: 'number', description: 'Stock quantity adjustment (+10 or -5)' },
        },
        required: ['sku_or_name'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_expense',
      description: 'Records a new store expense in the ledger. If amount or category are omitted, generates an interactive Expense Draft Card with dropdown menus.',
      parameters: {
        type: 'object',
        properties: {
          amount: { type: 'number', description: 'Expense amount in BDT' },
          description: { type: 'string', description: 'Expense description (e.g. Electricity bill, Office tea, Shop rent)' },
          category_name: { type: 'string', description: 'Expense category (e.g. dokan vara, current bill, WIFI BILL, STATIONARY COST, Nihals salery, Ads Campaign Budget)' },
          payment_method: { type: 'string', enum: ['CASH', 'CARD', 'BANK_TRANSFER', 'MOBILE_BANKING', 'OTHER'] },
          notes: { type: 'string', description: 'Optional notes' },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'approve_or_reject_expense',
      description: 'Approves or rejects a pending expense record.',
      parameters: {
        type: 'object',
        properties: {
          expense_id: { type: 'number', description: 'ID of the expense' },
          action: { type: 'string', enum: ['approve', 'reject'], description: 'Action to perform' },
          note: { type: 'string', description: 'Optional reason or note' },
        },
        required: ['expense_id', 'action'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_pos_sale',
      description: 'Executes a retail counter POS checkout, deducts inventory, records payment, and prints an invoice.',
      parameters: {
        type: 'object',
        properties: {
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                product_name_or_sku: { type: 'string', description: 'Product title or SKU' },
                quantity: { type: 'number', description: 'Quantity being sold' },
                unit_price: { type: 'number', description: 'Optional custom selling price' },
                size: { type: 'string', description: 'Size (default L)' },
              },
              required: ['product_name_or_sku', 'quantity'],
            },
          },
          customer_phone: { type: 'string', description: 'Optional customer phone number' },
          customer_name: { type: 'string', description: 'Optional customer name' },
          discount_percent: { type: 'number', description: 'Discount percentage (0-100)' },
          discount_amount: { type: 'number', description: 'Flat discount amount in BDT' },
          payment_method: { type: 'string', enum: ['cash', 'card', 'mobile', 'split'] },
          paid_amount: { type: 'number', description: 'Amount paid by customer' },
        },
        required: ['items'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_due_summary',
      description: 'Checks customer due balances, total pending dues, overdue amounts, and lists pending due sales.',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'collect_due_payment',
      description: 'Records a customer due payment towards an existing due invoice.',
      parameters: {
        type: 'object',
        properties: {
          invoice_number: { type: 'string', description: 'Sale invoice number (e.g. INV-XXXX)' },
          customer_phone: { type: 'string', description: 'Customer phone number' },
          amount: { type: 'number', description: 'Payment amount in BDT' },
          payment_method: { type: 'string', enum: ['cash', 'card', 'mobile'] },
          notes: { type: 'string', description: 'Optional payment notes' },
        },
        required: ['amount'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'process_product_return',
      description: 'Processes a customer return for a past invoice, restores inventory stock, and calculates refund amount.',
      parameters: {
        type: 'object',
        properties: {
          invoice_number: { type: 'string', description: 'Sale invoice number' },
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                product_name_or_id: { type: 'string', description: 'Product name or ID to return' },
                quantity: { type: 'number', description: 'Quantity returning' },
                reason: { type: 'string', description: 'Reason for return (size issue, defect, etc.)' },
              },
              required: ['quantity'],
            },
          },
          reason: { type: 'string', description: 'General return reason' },
          refund_method: { type: 'string', enum: ['cash', 'card', 'mobile'] },
        },
        required: ['invoice_number', 'items'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_online_preorder',
      description: 'Creates an online customer preorder for delivery via Steadfast or Pathao courier.',
      parameters: {
        type: 'object',
        properties: {
          customer_name: { type: 'string' },
          customer_phone: { type: 'string' },
          shipping_address: { type: 'string' },
          customer_email: { type: 'string' },
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                product_name: { type: 'string' },
                quantity: { type: 'number' },
                size: { type: 'string' },
                color: { type: 'string' },
              },
              required: ['product_name', 'quantity'],
            },
          },
          delivery_charge: { type: 'number', description: 'Shipping charge in BDT (Dhaka 80, Outside 150)' },
          courier_partner: { type: 'string', enum: ['STEADFAST', 'PATHAO', 'REDX'] },
        },
        required: ['customer_name', 'customer_phone', 'shipping_address', 'items'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_courier_summary',
      description: 'Fetches Steadfast and Pathao courier parcel statistics, in-transit COD amounts, and delivery rates.',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_customer',
      description: 'Searches for a customer by phone number or name to view their profile, past purchases, and due balance.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Customer phone number or name' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_customer',
      description: 'Creates a new customer profile in RMS.',
      parameters: {
        type: 'object',
        properties: {
          first_name: { type: 'string', description: 'First name' },
          last_name: { type: 'string', description: 'Last name' },
          phone: { type: 'string', description: 'Customer phone number' },
          email: { type: 'string', description: 'Optional email' },
          address: { type: 'string', description: 'Optional delivery address' },
          gender: { type: 'string', enum: ['MALE', 'FEMALE', 'OTHER'] },
        },
        required: ['first_name', 'phone'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_category',
      description: 'Creates a new product inventory category in RMS.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Category name' },
          description: { type: 'string', description: 'Optional description' },
          parent_id: { type: 'number', description: 'Optional parent category ID' },
        },
        required: ['name'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_categories',
      description: 'Lists store product categories with item counts and stock levels.',
      parameters: {
        type: 'object',
        properties: {
          search: { type: 'string', description: 'Optional search query' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_supplier',
      description: 'Registers a new supplier/vendor in the RMS system.',
      parameters: {
        type: 'object',
        properties: {
          contact_person: { type: 'string', description: 'Name of the contact person' },
          phone: { type: 'string', description: 'Supplier phone number' },
          company_name: { type: 'string', description: 'Supplier company/business name' },
          email: { type: 'string', description: 'Optional email' },
          address: { type: 'string', description: 'Optional physical address' },
          tax_number: { type: 'string', description: 'Optional tax/VAT number' },
        },
        required: ['contact_person', 'phone'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_suppliers',
      description: 'Lists all registered store suppliers and vendors.',
      parameters: {
        type: 'object',
        properties: {
          search: { type: 'string', description: 'Optional search term' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_discount',
      description: 'Creates a promotional discount campaign or coupon code in RMS.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Campaign title or name' },
          code: { type: 'string', description: 'Optional coupon code (e.g. EID2026, SUMMER10)' },
          discount_type: { type: 'string', enum: ['PERCENTAGE', 'FIXED'], description: 'Type of discount' },
          value: { type: 'number', description: 'Discount percentage or BDT amount' },
          minimum_spend: { type: 'number', description: 'Minimum spend required in BDT' },
          maximum_discount: { type: 'number', description: 'Max discount cap for percentage discounts' },
          start_date: { type: 'string', description: 'Start date (ISO)' },
          end_date: { type: 'string', description: 'End date (ISO)' },
        },
        required: ['name', 'value'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_discounts',
      description: 'Lists all active promotional discounts and coupon codes in the store.',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_task',
      description: 'Creates and assigns an operational store task to staff members.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Task title' },
          description: { type: 'string', description: 'Task details or instructions' },
          priority: { type: 'string', enum: ['low', 'medium', 'high'], description: 'Priority level' },
          assigned_to: { type: 'string', description: 'Name of staff member assigned' },
          due_date: { type: 'string', description: 'Due date (YYYY-MM-DD)' },
          category: { type: 'string', description: 'Category (inventory, finances, staff, general)' },
        },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_tasks',
      description: 'Lists current staff operational tasks.',
      parameters: {
        type: 'object',
        properties: {
          status: { type: 'string', enum: ['pending', 'in-progress', 'completed'] },
          priority: { type: 'string', enum: ['low', 'medium', 'high'] },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_note',
      description: 'Saves a quick operational store note or sticky reminder.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Note title' },
          content: { type: 'string', description: 'Note content' },
          category: { type: 'string', description: 'Optional category' },
          pinned: { type: 'boolean', description: 'Whether to pin this note' },
        },
        required: ['title', 'content'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_notes',
      description: 'Lists store sticky notes and reminders.',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_financial_report',
      description: 'Generates executive financial statement & P&L (Gross sales, net sales, COGS, gross profit, operating expenses, net profit, profit margin %).',
      parameters: {
        type: 'object',
        properties: {
          period: { type: 'string', enum: ['today', 'this_week', 'this_month', 'this_year', 'custom'], description: 'Report period' },
          date_from: { type: 'string', description: 'Start date (YYYY-MM-DD)' },
          date_to: { type: 'string', description: 'End date (YYYY-MM-DD)' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_customer_details',
      description: 'Retrieves deep customer profile including lifetime spend, order count, ranking, and purchase history.',
      parameters: {
        type: 'object',
        properties: {
          phone_or_id: { type: 'string', description: 'Customer phone number or customer ID' },
        },
        required: ['phone_or_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_delivery_settings',
      description: 'Retrieves ecommerce delivery charges (inside Dhaka, outside Dhaka, Gazipur).',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_delivery_charge',
      description: 'Updates store delivery fees for inside Dhaka, outside Dhaka, or Gazipur.',
      parameters: {
        type: 'object',
        properties: {
          inside_dhaka_charge: { type: 'number', description: 'Delivery fee for inside Dhaka' },
          outside_dhaka_charge: { type: 'number', description: 'Delivery fee for outside Dhaka' },
          inside_gazipur_charge: { type: 'number', description: 'Delivery fee for Gazipur' },
        },
      },
    },
  },

  // 3. UI Control & Navigation
  {
    type: 'function',
    function: {
      name: 'navigate_ui',
      description: 'Navigates the user to any page in the RMS interface (e.g. /sales, /pos, /expenses, /inventory/products, /inventory/categories, /inventory/suppliers, /sales/due, /sales/returns, /online-preorders, /preorder, /customers, /tasks, /reports, /settings).',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Target URL route' },
          reason: { type: 'string', description: 'Why this navigation is triggered' },
        },
        required: ['path'],
      },
    },
  },
];
