export interface OnlinePreorderStatusBreakdown {
    PENDING: number;
    CONFIRMED: number;
    DELIVERED: number;
    COMPLETED: number;
    CANCELLED: number;
    HOLD?: number;
    RETURNED?: number;
    [key: string]: number | undefined;
}

export interface PeriodInfo {
    key: string;
    label: string;
    start_date: string;
    end_date: string;
}

export interface PopComparison {
    period_label: string;
    sales_growth: number;
    profit_growth: number;
    expenses_growth: number;
    orders_growth: number;
    aov_growth: number;
    current_sales: number;
    current_profit: number;
    current_expenses: number;
    current_net_profit: number;
    current_orders: number;
    current_aov: number;
    prior_sales: number;
    prior_profit: number;
    prior_expenses: number;
    prior_orders: number;
    prior_aov: number;
    return_count: number;
    refund_amount: number;
    return_rate: number;
}

export interface ChannelBreakdownItem {
    channel: string;
    name: string;
    revenue: number;
    orders: number;
    profit: number;
    percentage: number;
    aov: number;
}

export interface PaymentMethodItem {
    method: string;
    name: string;
    total: number;
    count: number;
    percentage: number;
}

export interface HourlySalesItem {
    hour: number;
    label: string;
    label_12h?: string;
    time_window?: string;
    total: number;
    orders: number;
    
    // All-time totals
    store_all_time_total?: number;
    store_all_time_orders?: number;
    preorder_all_time_total?: number;
    preorder_all_time_orders?: number;
    combined_all_time_total?: number;
    combined_all_time_orders?: number;

    // All-time monthly averages
    store_monthly_avg_total?: number;
    store_monthly_avg_orders?: number;
    preorder_monthly_avg_total?: number;
    preorder_monthly_avg_orders?: number;
    combined_monthly_avg_total?: number;
    combined_monthly_avg_orders?: number;

    // Period totals
    period_store_total?: number;
    period_store_orders?: number;
    period_preorder_total?: number;
    period_preorder_orders?: number;
    period_combined_total?: number;
    period_combined_orders?: number;
}

export interface HourlyPeakInfo {
    hour: number;
    label: string;
    avg_total: number;
    avg_orders: number;
}

export interface HourlyMetadata {
    sales_months_count: number;
    preorder_months_count: number;
    combined_months_count: number;
    total_sales_records: number;
    total_preorders_records: number;
    peak_store: HourlyPeakInfo;
    peak_preorder: HourlyPeakInfo;
    peak_combined: HourlyPeakInfo;
}

export interface DeadStockSample {
    name: string;
    stock: number;
    cost_value: number;
    selling_price: number;
}

export interface InventoryHealth {
    total_stock_units: number;
    total_retail_value: number;
    total_cost_value: number;
    potential_profit: number;
    healthy_count: number;
    low_stock_count: number;
    out_of_stock_count: number;
    dead_stock_count: number;
    dead_stock_capital: number;
    dead_stock_samples: DeadStockSample[];
}

export interface CourierMarketingSource {
    source: string;
    orders: number;
    revenue: number;
}

export interface CourierPerformance {
    period_orders: number;
    period_amount: number;
    status_breakdown: OnlinePreorderStatusBreakdown;
    completed_count: number;
    returned_count: number;
    in_transit_count: number;
    success_rate: number;
    return_rate: number;
    marketing_sources: CourierMarketingSource[];
}

export interface VipSpender {
    id: number;
    name: string;
    phone: string;
    total_spent: number;
    orders_count: number;
}

export interface CustomerInsights {
    new_customers: number;
    top_spenders: VipSpender[];
}

export interface DashboardStats {
    // Advanced Analytics
    period?: PeriodInfo;
    pop_comparison?: PopComparison;
    channel_breakdown?: ChannelBreakdownItem[];
    payment_methods?: PaymentMethodItem[];
    hourly_sales?: HourlySalesItem[];
    hourly_metadata?: HourlyMetadata;
    inventory_health?: InventoryHealth;
    courier_performance?: CourierPerformance;
    customer_insights?: CustomerInsights;

    // Existing / Compatible Core
    today: {
        sales: number;
        expenses: number;
        profit: number;
        online_preorders_count?: number;
        online_preorders_amount?: number;
    };
    monthly: {
        sales: number;
        expenses: number;
        profit: number;
    };
    counts: {
        customers: number;
        products: number;
        suppliers: number;
        online_preorders?: number;
    };
    online_preorders?: {
        today_count: number;
        today_amount: number;
        total_count: number;
        total_amount: number;
        today_status_breakdown: OnlinePreorderStatusBreakdown;
        status_breakdown: OnlinePreorderStatusBreakdown;
    };
    sales_trend: Array<{
        date__date: string;
        total: number;
        profit?: number;
        loss?: number;
    }>;
    monthly_sales_trend?: Array<{
        date__date: string;
        month: string;
        label: string;
        total: number;
        profit?: number;
        loss?: number;
    }>;
    expense_trend: Array<{
        date: string;
        amount: number;
    }>;
    monthly_expense_trend?: Array<{
        date: string;
        month: string;
        label: string;
        amount: number;
    }>;
    top_products: Array<{
        name: string;
        total_sales: number;
        total_revenue?: number;
        total_profit?: number;
    }>;
    expense_categories: Array<{
        name: string;
        amount: number;
    }>;
    monthly_expense_categories?: Array<{
        name: string;
        amount: number;
    }>;
    all_time_expense_categories?: Array<{
        name: string;
        amount: number;
    }>;
    low_stock_items: Array<{
        name: string;
        stock_quantity: number;
        minimum_stock: number;
    }>;
    recent_suppliers: Array<{
        id?: number;
        name: string;
        company_name?: string;
        contact_person?: string;
        phone: string;
        email: string;
        address: string;
        products_count?: number;
        total_value?: number;
        is_active?: boolean;
    }>;
    active_suppliers?: Array<{
        id?: number;
        name: string;
        company_name?: string;
        contact_person?: string;
        phone: string;
        email: string;
        address: string;
        products_count?: number;
        total_value?: number;
        is_active?: boolean;
    }>;
}