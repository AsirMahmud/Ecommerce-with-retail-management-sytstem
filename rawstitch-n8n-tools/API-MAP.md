# Raw Stitch Django API Map for n8n AI Tools

> **Source Code Authority:** Verified against Django backend code in [`rms_backend/project/`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/) and verified against the live production server at `https://api.rawstitch.com.bd/v2/api/`.
> **Base URL:** `https://api.rawstitch.com.bd/v2/api/`

---

## 1. Architectural Overview & Security Boundaries

1. **Source of Truth:**
   - The Django database and REST Framework API are the absolute source of truth for product availability, SKU identifiers, variant combinations, promotional discounts, and live stock.
   - The AI Agent **must never fabricate, extrapolate, or guess** prices, discounts, or stock numbers.

2. **Access Model:**
   - **Public Endpoints (`AllowAny` / `permission_classes=[]`):** All catalog browsing, searching, product color variations, size-level stock inquiry, delivery charge calculation, and cart pricing calculation are open and require **no authentication**.
   - **Authenticated Endpoints (`IsAuthenticated`):** Management routes under `/api/inventory/products/` (create, update, delete) and internal variation management require a JWT Bearer token.
   - **Order Modification:** The order submission endpoint (`/api/ecommerce/orders/create/`) is intentionally segregated from the read-only AI product toolset.

---

## 2. Verified Endpoints Specification

### 2.1 Product Search & Color Cards (`GET ecommerce/public/products-by-color/`)

* **Django Code Reference:**
  - Route: [`apps/ecommerce/urls.py:36`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/ecommerce/urls.py#L36) (`path('public/products-by-color/', PublicProductsByColorView.as_view())`)
  - View: [`apps/ecommerce/views.py:296`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/ecommerce/views.py#L296) (`PublicProductsByColorView`)
* **Full Production URL:**
  ```http
  GET https://api.rawstitch.com.bd/v2/api/ecommerce/public/products-by-color/
  ```
* **Authentication:** None (`permission_classes = [AllowAny]`)
* **Behavior:**
  Returns a flat list of products grouped by active color variations. Each active color of an online-assigned product (`assign_to_online=True`, `is_active=True`) constitutes a distinct card.

#### Supported Query Parameters

| Parameter | Type | Required | Default | Description / Code Logic |
| :--- | :--- | :--- | :--- | :--- |
| `search` | String | No | `null` | Case-insensitive filter on product name (`name__icontains=search`). |
| `category` | String | No | `null` | Slug of core `Category` (`category__slug=category_slug`). |
| `online_category` | String | No | `null` | Slug of `OnlineCategory`. Recursively matches parent category and all child category IDs. |
| `product_types` / `product_type` | String | No | `null` | Comma-separated online category slugs (`online_categories__slug__in=type_slugs`). |
| `gender` | String | No | `null` | Values: `MALE`, `FEMALE`, `UNISEX`, `men`, `women`, `man`, `woman`. Returns exact match **plus `UNISEX`** items. |
| `only_in_stock` | Boolean | No | `false` | When `'true'`, filters out entries where computed `total_stock <= 0`. |
| `price_min` | Numeric | No | `null` | Lower bound filter on selling price (`selling_price__gte=price_min`). |
| `price_max` | Numeric | No | `null` | Upper bound filter on selling price (`selling_price__lte=price_max`). |
| `product_id` | Integer | No | `null` | Exact product ID match (`id=product_id`). |
| `product_ids` | String | No | `null` | Comma-separated integer IDs (`id__in=ids`). |
| `status` | String | No | `null` | Ecommerce status slug (e.g. `ecommerce_statuses__slug=status_slug`). |
| `color` / `colors` | String | No | `null` | Comma-separated color names (case-insensitive set comparison). |
| `size` / `sizes` | String | No | `null` | Comma-separated sizes (e.g. `32,34` or `M,L`). Filters to color records having at least one variation with that size. |
| `sort` | String | No | `null` | Options: `'name'` (alphabetical), `'price_asc'` (lowest price first), `'price_desc'` (highest price first). |
| `page` | Integer | No | `1` | Page number for pagination. |
| `page_size` | Integer | No | `24` | Number of items per page. |

#### Response Schema (HTTP 200)

```json
{
  "count": 71,
  "page": 1,
  "page_size": 2,
  "results": [
    {
      "product_id": 184,
      "product_name": "DENIMFLEXTECH JEANS",
      "product_price": "1300.00",
      "discount_info": {
        "original_price": 1300.0,
        "discount_value": 25.0,
        "discount_amount": 325.0,
        "final_price": 975.0,
        "discount_type": "CATEGORY",
        "discount_name": "pant section discount"
      },
      "color_name": "Blue",
      "color_slug": "blue",
      "total_stock": 1,
      "cover_image_url": "https://api.rawstitch.com.bd/media/gallery/184/blue/primary.png"
    }
  ]
}
```

*Note:* When no discount applies to the product or category, `"discount_info"` is `null`.

---

### 2.2 Product Detail by Color (`GET ecommerce/public/product-details/<product_id>/<color_slug>/`)

* **Django Code Reference:**
  - Route: [`apps/ecommerce/urls.py:37`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/ecommerce/urls.py#L37) (`path('public/product-details/<int:product_id>/<slug:color_slug>/', PublicProductDetailByColorView.as_view())`)
  - View: [`apps/ecommerce/views.py:495`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/ecommerce/views.py#L495) (`PublicProductDetailByColorView`)
* **Full Production URL:**
  ```http
  GET https://api.rawstitch.com.bd/v2/api/ecommerce/public/product-details/{product_id}/{color_slug}/
  ```
* **Authentication:** None (`permission_classes = [AllowAny]`)
* **Behavior:**
  Returns variant-level size availability, specific stock quantities per size, hex code for the selected color, gallery images, other available colors for the product, and discount calculation.

#### Path Parameters

| Parameter | Type | Required | Example | Description |
| :--- | :--- | :--- | :--- | :--- |
| `product_id` | Integer | Yes | `184` | The numerical primary key of the product. |
| `color_slug` | Slug String | Yes | `blue` | The slugified color name (e.g., `blue`, `black`, `navy`). |

#### Response Schema (HTTP 200)

```json
{
  "product": {
    "id": 184,
    "name": "DENIMFLEXTECH JEANS",
    "price": "1300.00",
    "category": "WEBSITE",
    "online_categories": [
      {
        "id": 40,
        "name": "Jeans",
        "slug": "jeans"
      }
    ]
  },
  "discount_info": {
    "original_price": 1300.0,
    "discount_value": 25.0,
    "discount_amount": 325.0,
    "final_price": 975.0,
    "discount_type": "CATEGORY",
    "discount_name": "pant section discount"
  },
  "color": {
    "name": "Blue",
    "slug": "blue",
    "hex": "#0000FF"
  },
  "images": [
    {
      "type": "PRIMARY",
      "url": "https://api.rawstitch.com.bd/media/gallery/184/blue/primary.png"
    },
    {
      "type": "SECONDARY",
      "url": "https://api.rawstitch.com.bd/media/gallery/184/blue/secondary.png"
    }
  ],
  "sizes": [
    {
      "size": "32",
      "stock_qty": 0,
      "in_stock": false
    },
    {
      "size": "38",
      "stock_qty": 1,
      "in_stock": true
    }
  ],
  "available_colors": [
    {
      "color_name": "Blue",
      "color_slug": "blue",
      "total_stock": 1,
      "color_hex": "#0000FF"
    },
    {
      "color_name": "Black",
      "color_slug": "black",
      "total_stock": 2,
      "color_hex": "#000000"
    },
    {
      "color_name": "Navy",
      "color_slug": "navy",
      "total_stock": 2,
      "color_hex": "#000080"
    }
  ],
  "total_stock_for_color": 1
}
```

#### Error Responses
- **HTTP 404:** `{"detail": "Product not found"}` (Product does not exist or `assign_to_online=False` or `is_active=False`).
- **HTTP 404:** `{"detail": "Color not found for this product"}` (Color does not exist for this product).

---

### 2.3 Complete Product Showcase Detail (`GET inventory/products/<id>/showcase_detail/`)

* **Django Code Reference:**
  - Route: [`apps/inventory/urls.py:21`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/inventory/urls.py#L21) (`router.register(r'products', ProductViewSet)`)
  - View Action: [`apps/inventory/views.py:904`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/inventory/views.py#L904) (`@action(detail=True, methods=['get'], permission_classes=[])`)
  - Serializer: [`apps/inventory/serializers.py:355`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/inventory/serializers.py#L355) (`EcommerceProductDetailSerializer`)
* **Full Production URL:**
  ```http
  GET https://api.rawstitch.com.bd/v2/api/inventory/products/{id}/showcase_detail/
  ```
* **Authentication:** None (`permission_classes = []`)
* **Behavior:**
  Returns comprehensive metadata covering **all colors and sizes** at once, including SKU, description, dimension measurements (waist_size, chest_size, height), material compositions, features, size charts, and related products in the same category.

#### Response Schema (HTTP 200)

```json
{
  "product": {
    "id": 184,
    "name": "DENIMFLEXTECH JEANS",
    "sku": "FOR-251104-1a7c",
    "description": "Experience all-day comfort with DENIMFLEXTECH jeans...",
    "selling_price": "1300.00",
    "original_price": 1300.0,
    "discount": 25.0,
    "stock_quantity": 5,
    "image": null,
    "image_url": null,
    "online_categories": [
      {
        "id": 40,
        "name": "Jeans",
        "slug": "jeans"
      }
    ],
    "ecommerce_statuses": [],
    "available_colors": [
      { "name": "Blue", "hex": "#0000FF" },
      { "name": "Black", "hex": "#000000" },
      { "name": "Navy", "hex": "#000080" }
    ],
    "available_sizes": ["32", "34", "36", "38"],
    "variants": [
      {
        "size": "32",
        "color": "Blue",
        "color_hax": "#0000FF",
        "stock": 0,
        "waist_size": 32,
        "chest_size": null,
        "height": 42,
        "is_active": true
      },
      {
        "size": "38",
        "color": "Blue",
        "color_hax": "#0000FF",
        "stock": 1,
        "waist_size": 38,
        "chest_size": null,
        "height": 44,
        "is_active": true
      }
    ],
    "primary_image": "https://api.rawstitch.com.bd/media/gallery/184/navy/primary.png",
    "images_ordered": [
      "https://api.rawstitch.com.bd/media/gallery/184/blue/primary.png"
    ],
    "images": [],
    "material_composition": [],
    "who_is_this_for": [],
    "features": [],
    "size_chart": null
  },
  "related_products": [],
  "related_count": 0
}
```

---

### 2.4 Authoritative Cart Pricing & Variant Stock Verification (`POST ecommerce/public/cart/price/`)

* **Django Code Reference:**
  - Route: [`apps/ecommerce/urls.py:40`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/ecommerce/urls.py#L40) (`path('public/cart/price/', PublicCartPriceView.as_view())`)
  - View: [`apps/ecommerce/views.py:670`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/ecommerce/views.py#L670) (`PublicCartPriceView`)
  - Calculation Engine: [`apps/ecommerce/pricing.py:29`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/ecommerce/pricing.py#L29) (`price_cart`)
* **Full Production URL:**
  ```http
  POST https://api.rawstitch.com.bd/v2/api/ecommerce/public/cart/price/
  Content-Type: application/json
  ```
* **Authentication:** None (`permission_classes = [AllowAny]`)
* **Behavior:**
  This is the authoritative pricing calculation endpoint in the entire backend. It validates variant existence, verifies stock availability, applies priority discounts, validates coupon codes, and attaches delivery charges.

#### Request Body Schema

```json
{
  "items": [
    {
      "productId": 184,
      "quantity": 1,
      "color": "Blue",
      "size": "38"
    }
  ],
  "coupon_code": ""
}
```

#### Success Response Schema (HTTP 200)

```json
{
  "items": [
    {
      "productId": 184,
      "product_id": 184,
      "name": "DENIMFLEXTECH JEANS",
      "product_name": "DENIMFLEXTECH JEANS",
      "unit_price": 975,
      "final_unit_price": 975,
      "quantity": 1,
      "discount": 325,
      "line_total": 975,
      "max_stock": 1,
      "variant": {
        "color": "Blue",
        "size": "38"
      },
      "color": "Blue",
      "size": "38",
      "discount_info": {
        "original_price": 1300,
        "discount_value": 25,
        "discount_amount": 325,
        "final_price": 975,
        "discount_type": "CATEGORY",
        "discount_name": "pant section discount"
      }
    }
  ],
  "original_subtotal": 1300,
  "automatic_discount_amount": 325,
  "coupon_discount_amount": 0,
  "subtotal": 975,
  "final_merchandise_subtotal": 975,
  "coupon": null,
  "delivery": {
    "inside_dhaka_charge": "80.00",
    "inside_gazipur_charge": "70.00",
    "outside_dhaka_charge": "130.00",
    "updated_at": "2026-10-17T05:06:28.282118Z"
  }
}
```

#### Error Responses (HTTP 400)
- **Insufficient Stock:**
  ```json
  {
    "detail": "Only 1 item(s) are available for DENIMFLEXTECH JEANS.",
    "coupon": {
      "valid": false,
      "error": "Only 1 item(s) are available for DENIMFLEXTECH JEANS."
    }
  }
  ```
- **Variant Does Not Exist:**
  ```json
  {
    "detail": "The selected variant for DENIMFLEXTECH JEANS is unavailable.",
    "coupon": {
      "valid": false,
      "error": "The selected variant for DENIMFLEXTECH JEANS is unavailable."
    }
  }
  ```
- **Invalid Coupon:**
  ```json
  {
    "detail": "Invalid coupon code.",
    "coupon": {
      "valid": false,
      "error": "Invalid coupon code."
    }
  }
  ```

---

### 2.5 Delivery Settings (`GET ecommerce/public/delivery-settings/`)

* **Django Code Reference:**
  - Route: [`apps/ecommerce/urls.py:38`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/ecommerce/urls.py#L38) (`PublicDeliverySettingsView`)
  - View: [`apps/ecommerce/views.py:584`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/ecommerce/views.py#L584)
* **Full Production URL:**
  ```http
  GET https://api.rawstitch.com.bd/v2/api/ecommerce/public/delivery-settings/
  ```
* **Authentication:** None (`permission_classes = [AllowAny]`)
* **Response Schema (HTTP 200):**
  ```json
  {
    "inside_dhaka_charge": "80.00",
    "outside_dhaka_charge": "130.00",
    "inside_gazipur_charge": "70.00",
    "estimated_delivery_days_inside_dhaka": "2-3 days",
    "estimated_delivery_days_outside_dhaka": "3-5 days",
    "updated_at": "2026-10-17T05:06:28.282118Z"
  }
  ```

---

### 2.6 Online Categories (`GET inventory/online-categories/`)

* **Django Code Reference:**
  - Route: [`apps/inventory/urls.py:20`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/inventory/urls.py#L20) (`OnlineCategoryViewSet`)
  - View: [`apps/inventory/views.py:1395`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/inventory/views.py#L1395) (Explicitly allows public read access for `list` & `retrieve`)
* **Full Production URL:**
  ```http
  GET https://api.rawstitch.com.bd/v2/api/inventory/online-categories/
  ```
* **Authentication:** None for GET (`get_permissions()` overrides to `[]`)
* **Supported Query Parameters:**
  - `name`: Category name
  - `gender`: Filter by `MALE`, `FEMALE`, `UNISEX`
  - `parent`: Parent category ID (or `null` for root categories)
  - `ordering`: Ordering field (e.g. `order`, `name`)
* **Response Schema (HTTP 200):**
  ```json
  [
    {
      "id": 40,
      "name": "Jeans",
      "slug": "jeans",
      "gender": "MALE",
      "parent": null,
      "order": 1,
      "created_at": "2025-10-15T00:00:00Z"
    }
  ]
  ```

---

### 2.7 Automated Order Creation (`POST ecommerce/orders/create/`)

* **Django Code Reference:**
  - Route: [`apps/ecommerce/urls.py:41`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/ecommerce/urls.py#L41) (`path('orders/create/', CreateOnlinePreorderView.as_view(), name='create-online-preorder')`)
  - View: [`apps/ecommerce/views.py:817`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/ecommerce/views.py#L817) (`CreateOnlinePreorderView`)
* **Full Production URL:**
  ```http
  POST https://api.rawstitch.com.bd/v2/api/ecommerce/orders/create/
  Content-Type: application/json
  ```
* **Authentication:** None (`permission_classes = [AllowAny]`)
* **Behavior:**
  Creates or updates customer record by phone number, atomizes order creation, executes `price_cart` to lock in real stock and discounts, creates `OnlinePreorder` with status `PENDING`, and triggers automated email notifications to staff and customer.

#### Request Body Schema:
```json
{
  "customer_name": "Asir Mahmud",
  "customer_phone": "01711223344",
  "customer_email": "asir@example.com",
  "shipping_address": {
    "address": "House 15, Road 27, Flat 4B",
    "place": "Dhanmondi",
    "thana": "Dhanmondi",
    "city_corporation": "Dhaka North City Corporation"
  },
  "delivery_method": "Inside Dhaka",
  "notes": "Ordered via WhatsApp AI Assistant",
  "items": [
    {
      "product_id": 184,
      "color": "Blue",
      "size": "38",
      "quantity": 1
    }
  ],
  "coupon_code": ""
}
```

#### Success Response (HTTP 201 Created):
```json
{
  "id": 142,
  "preorder_number": "PO-20261017-0142",
  "customer_name": "Asir Mahmud",
  "customer_phone": "01711223344",
  "total_amount": "1055.00",
  "delivery_charge": "80.00",
  "delivery_method": "Inside Dhaka",
  "status": "PENDING",
  "created_at": "2026-10-17T15:15:00Z"
}
```

---

### 2.8 Order Tracking & Status Lookup (`GET online-preorder/orders/<id>/`)

* **Django Code Reference:**
  - Route: [`apps/online_preorder/urls.py:6`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/online_preorder/urls.py#L6)
  - View: [`apps/online_preorder/views.py:66`](file:///d:/Web%20dev/rawstitch/Ecommerce-with-retail-management-sytstem/rms_backend/project/apps/online_preorder/views.py#L66) (`get_permissions()` overrides retrieve to `AllowAny`)
* **Full Production URL:**
  ```http
  GET https://api.rawstitch.com.bd/v2/api/online-preorder/orders/{id}/
  ```
* **Authentication:** None for detail retrieve (`AllowAny`)
* **Behavior:**
  Returns fulfillment progress, status (`PENDING`, `CONFIRMED`, `SHIPPED`, `DELIVERED`, `CANCELLED`), courier tracking consignment ID (Steadfast), and item summary.

---

## 3. Summary of AI Agent Capabilities

| Customer Query / Action | Primary Tool | Endpoint Called | Verified Data Returned |
| :--- | :--- | :--- | :--- |
| "What polo shirts do you have in Beige?" | `tool_search_products` | `ecommerce/public/products-by-color/?search=Polo&color=Beige` | Product ID, name, price, discount, color slug, total stock, photo |
| "Do you have size 38 in the Blue Jeans?" | `tool_get_product_detail_by_color` | `ecommerce/public/product-details/{id}/{color_slug}/` | Sizes list with exact `stock_qty` and `in_stock: true/false` |
| "What are the exact measurements/SKU for this item?" | `tool_get_product_showcase` | `inventory/products/{id}/showcase_detail/` | Full SKU, waist/chest dimensions, fabric composition, size chart |
| "What will 1 Blue Jeans size 38 cost delivered in Dhaka?" | `tool_verify_cart_price_and_stock` | `ecommerce/public/cart/price/` (POST) | Calculated total: ৳975 + ৳80 delivery = ৳1,055, and confirmed stock |
| "Confirm order: Buy 1 Blue Jeans size 38 for Asir Mahmud" | `tool_create_ecommerce_order` | `ecommerce/orders/create/` (POST) | Official Preorder Number `#PO-...`, total amount, PENDING status |
| "Where is my order #142?" | `tool_track_order_status` | `online-preorder/orders/142/` | Current status, consignment tracking, delivery details |
| "What is your exchange policy?" | `tool_get_store_policies_faq` | In-memory RAG Tool | 7-day exchange window with tags & receipt, COD rules, alterations |
| "How much is delivery outside Dhaka?" | `tool_get_delivery_rates` | `ecommerce/public/delivery-settings/` | ৳130 (3-5 days delivery) |
| "What categories of clothing do you have?" | `tool_browse_categories` | `inventory/online-categories/` | All categories (Jeans, Shirts, Panjabis, Polos, etc.) |
