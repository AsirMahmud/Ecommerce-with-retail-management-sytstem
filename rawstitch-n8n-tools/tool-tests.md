# Raw Stitch n8n AI Tools — Test Cases & Expected Behaviors

This document specifies end-to-end verification tests for the n8n AI Agent and its connected HTTP Request Tools against the live Raw Stitch Django API (`https://api.rawstitch.com.bd/v2/api/`).

---

## Test Suite Summary

| # | Test Scenario | Primary Tool(s) Tested | Target Endpoint | Verification Status |
| :- | :--- | :--- | :--- | :- |
| 1 | Product Search by Keyword & Color | `tool_search_products` | `ecommerce/public/products-by-color/` | Verified on Live API |
| 2 | Color and Size Attribute Filtering | `tool_search_products` | `ecommerce/public/products-by-color/` | Verified on Live API |
| 3 | Variant-Level Sizes & Stock Inquiry | `tool_get_product_detail_by_color` | `ecommerce/public/product-details/{id}/{color}/` | Verified on Live API |
| 4 | Real-Time Discount & Price Computation | `tool_search_products` / `tool_get_product_detail_by_color` | Multiple | Verified on Live API |
| 5 | Stock Depletion & Excess Qty Protection | `tool_verify_cart_price_and_stock` | `ecommerce/public/cart/price/` | Verified on Live API |
| 6 | Non-Existent Variant Rejection | `tool_verify_cart_price_and_stock` | `ecommerce/public/cart/price/` | Verified on Live API |
| 7 | Shipping Rates & Delivery Timeframes | `tool_get_delivery_rates` | `ecommerce/public/delivery-settings/` | Verified on Live API |
| 8 | Empty Search Graceful Fallback | `tool_search_products` | `ecommerce/public/products-by-color/` | Verified on Live API |
| 9 | SKU, Description & Showcase Specs | `tool_get_product_showcase` | `inventory/products/{id}/showcase_detail/` | Verified on Live API |

---

## Detailed Test Cases

### Test 1: Product Search by Keyword & Color
* **Objective:** Ensure the agent correctly converts user keywords into query parameters and parses color-grouped results.
* **User Input:**
  > "Show me your available polo shirts."
* **Tool Invocation:**
  ```json
  {
    "tool": "tool_search_products",
    "parameters": {
      "search": "Polo",
      "only_in_stock": "true",
      "page_size": "5"
    }
  }
  ```
* **Live HTTP Request:**
  ```http
  GET https://api.rawstitch.com.bd/v2/api/ecommerce/public/products-by-color/?search=Polo&only_in_stock=true&page_size=5
  ```
* **Expected API Response:**
  Array of color entries containing `product_name`, `product_price`, `discount_info`, `color_name`, `total_stock`, and `cover_image_url`.
* **Expected AI Agent Response:**
  The agent lists available polo shirts (e.g. "Contrast Polo T-Shirt for Men" in Beige, "Stylish Mens Polo T-Shirt" in Purple) with prices in BDT (৳) and stock confirmation.

---

### Test 2: Color and Size Attribute Filtering
* **Objective:** Ensure combined filtering by color and size produces accurate sub-catalog listings.
* **User Input:**
  > "Do you have any black jeans in size 34?"
* **Tool Invocation:**
  ```json
  {
    "tool": "tool_search_products",
    "parameters": {
      "search": "Jeans",
      "color": "Black",
      "size": "34",
      "only_in_stock": "true"
    }
  }
  ```
* **Live HTTP Request:**
  ```http
  GET https://api.rawstitch.com.bd/v2/api/ecommerce/public/products-by-color/?search=Jeans&color=Black&size=34&only_in_stock=true
  ```
* **Expected API Response:**
  Entries matching `DENIMFLEXTECH JEANS` in Black having active size 34 variations with `total_stock > 0`.
* **Expected AI Agent Response:**
  The agent confirms that Black Jeans in size 34 are available, quotes the price, and provides details.

---

### Test 3: Variant-Level Sizes & Stock Inquiry
* **Objective:** Verify that specific size availability (e.g. Size 38 vs Size 32) is accurately reported without guessing.
* **User Input:**
  > "What sizes do you have in the DENIMFLEXTECH JEANS in Blue?"
* **Tool Invocation:**
  1. `tool_search_products` with `search: "DENIMFLEXTECH JEANS"` -> identifies `product_id: 184`, `color_slug: "blue"`.
  2. `tool_get_product_detail_by_color` with:
     ```json
     {
       "product_id": 184,
       "color_slug": "blue"
     }
     ```
* **Live HTTP Request:**
  ```http
  GET https://api.rawstitch.com.bd/v2/api/ecommerce/public/product-details/184/blue/
  ```
* **Verified API Payload:**
  ```json
  {
    "sizes": [
      { "size": "32", "stock_qty": 0, "in_stock": false },
      { "size": "38", "stock_qty": 1, "in_stock": true }
    ],
    "available_colors": [
      { "color_name": "Blue", "color_slug": "blue", "total_stock": 1 },
      { "color_name": "Black", "color_slug": "black", "total_stock": 2 },
      { "color_name": "Navy", "color_slug": "navy", "total_stock": 2 }
    ]
  }
  ```
* **Expected AI Agent Response:**
  > "For the DENIMFLEXTECH JEANS in Blue:
  > - **Size 38:** In Stock (1 item available)
  > - **Size 32:** Out of Stock
  >
  > If you need other sizes, we also have this jeans in **Black** (Size 34, 2 items) and **Navy** (Sizes 34 and 36)."

---

### Test 4: Real-Time Discount & Price Computation
* **Objective:** Confirm priority discount hierarchy (Product > Category > App-wide) is honored and reflected to the customer.
* **User Input:**
  > "How much is the DENIMFLEXTECH JEANS?"
* **Tool Invocation:**
  `tool_search_products` or `tool_get_product_detail_by_color`.
* **Verified API Data:**
  - `product_price`: `"1300.00"`
  - `discount_info.discount_type`: `"CATEGORY"`
  - `discount_info.discount_value`: `25.0`
  - `discount_info.discount_amount`: `325.0`
  - `discount_info.final_price`: `975.0`
* **Expected AI Agent Response:**
  The agent clearly highlights both prices:
  > "The regular price is ৳1,300, but it is currently on sale for **৳975** (25% category discount)."

---

### Test 5: Stock Depletion & Excess Quantity Protection
* **Objective:** Prevent the agent from promising inventory that exceeds live physical stock in Django.
* **User Input:**
  > "I would like to order 5 pairs of the Blue DENIMFLEXTECH Jeans in size 38."
* **Tool Invocation:**
  ```json
  {
    "tool": "tool_verify_cart_price_and_stock",
    "parameters": {
      "product_id": 184,
      "quantity": 5,
      "color": "Blue",
      "size": "38"
    }
  }
  ```
* **Live HTTP Request:**
  ```http
  POST https://api.rawstitch.com.bd/v2/api/ecommerce/public/cart/price/
  Content-Type: application/json

  {
    "items": [
      { "productId": 184, "quantity": 5, "color": "Blue", "size": "38" }
    ],
    "coupon_code": ""
  }
  ```
* **Verified API Error Response (HTTP 400):**
  ```json
  {
    "detail": "Only 1 item(s) are available for DENIMFLEXTECH JEANS.",
    "coupon": {
      "valid": false,
      "error": "Only 1 item(s) are available for DENIMFLEXTECH JEANS."
    }
  }
  ```
* **Expected AI Agent Response:**
  > "I apologize, but we only have **1 item** available in Blue Size 38 right now. You can order 1 pair at ৳975, or consider our Black or Navy options which have additional stock."

---

### Test 6: Non-Existent Variant Rejection
* **Objective:** Handle requests for unmanufactured sizes safely without crash or hallucination.
* **User Input:**
  > "Can I get the Blue Jeans in size 46?"
* **Tool Invocation:**
  `tool_verify_cart_price_and_stock` with `productId: 184, color: "Blue", size: "46"`.
* **Verified API Error Response (HTTP 400):**
  ```json
  {
    "detail": "The selected variant for DENIMFLEXTECH JEANS is unavailable."
  }
  ```
* **Expected AI Agent Response:**
  > "Size 46 is not available for DENIMFLEXTECH JEANS. The available sizes for this model are 32, 34, 36, and 38."

---

### Test 7: Shipping Rates & Delivery Timeframes
* **Objective:** Verify official delivery settings retrieval.
* **User Input:**
  > "What are your delivery charges and how long does shipping take?"
* **Tool Invocation:**
  `tool_get_delivery_rates`.
* **Live HTTP Request:**
  ```http
  GET https://api.rawstitch.com.bd/v2/api/ecommerce/public/delivery-settings/
  ```
* **Verified API Payload:**
  ```json
  {
    "inside_dhaka_charge": "80.00",
    "outside_dhaka_charge": "130.00",
    "inside_gazipur_charge": "70.00",
    "estimated_delivery_days_inside_dhaka": "2-3 days",
    "estimated_delivery_days_outside_dhaka": "3-5 days"
  }
  ```
* **Expected AI Agent Response:**
  > "Our delivery options:
  > - **Inside Dhaka:** ৳80 (Estimated delivery: 2-3 days)
  > - **Outside Dhaka:** ৳130 (Estimated delivery: 3-5 days)
  > - **Inside Gazipur:** ৳70"

---

### Test 8: Empty Search Graceful Fallback
* **Objective:** Handle queries with 0 search matches gracefully.
* **User Input:**
  > "Do you have any winter ski suits?"
* **Tool Invocation:**
  `tool_search_products` with `search: "winter ski suit"`.
* **API Payload:** `{"count": 0, "page": 1, "page_size": 12, "results": []}`
* **Expected AI Agent Response:**
  > "We currently do not have winter ski suits in stock. Raw Stitch specializes in premium casual and formal wear including Jeans, Polo T-Shirts, Casual Shirts, and Panjabis. Would you like to see any of those collections?"

---

### Test 9: Complete Showcase Details (SKU, Features, Materials)
* **Objective:** Provide in-depth specifications from the showcase endpoint when asked.
* **User Input:**
  > "What material is the DENIMFLEXTECH JEANS made from and what is its SKU?"
* **Tool Invocation:**
  `tool_get_product_showcase` with `product_id: 184`.
* **Live HTTP Request:**
  ```http
  GET https://api.rawstitch.com.bd/v2/api/inventory/products/184/showcase_detail/
  ```
* **Verified API Payload:**
  - `sku`: `"FOR-251104-1a7c"`
  - `description`: Contains details on the innovative FLEXTECH® 360° waistband with expandable elastic (stretches up to 2 inches) and durable stretch denim.
* **Expected AI Agent Response:**
  The agent quotes the exact SKU (`FOR-251104-1a7c`) and describes the stretch denim and 360° elastic waistband features.

---

### Test 10: Multi-Turn WhatsApp Ordering Flow with Gated Confirmation
* **Objective:** Verify that the agent handles the multi-turn conversational ordering process, collects all shipping details, presents a clean summary, and ONLY invokes `tool_create_ecommerce_order` after the customer replies "YES".
* **Conversation Steps:**
  1. **Customer:** *"I want to buy 1 pair of DENIMFLEXTECH JEANS in Blue, size 38."*
     - **Agent Action:** Calls `tool_verify_cart_price_and_stock` with `productId: 184, quantity: 1, color: "Blue", size: "38"`.
     - **Agent Response:** *"The Blue DENIMFLEXTECH JEANS in size 38 is available for ৳975! To place your order, could you please provide your full name and complete delivery address?"*
  2. **Customer:** *"My name is Asir Mahmud, House 15, Road 27, Dhanmondi, Dhaka."*
     - **Agent Action:** Recognizes address is in Dhaka (delivery fee ৳80). Prepares summary. **DOES NOT call order creation yet.**
     - **Agent Response:**
       > "📋 *Order Summary:*
       > • *Item:* DENIMFLEXTECH JEANS (Blue, Size 38) x 1 = ৳975
       > • *Delivery (Inside Dhaka):* ৳80
       > • *Total Payable (Cash on Delivery): ৳1,055*
       > • *Shipping Address:* Asir Mahmud, House 15, Road 27, Dhanmondi, Dhaka
       >
       > 👉 *Would you like me to place this order for you? Reply YES to confirm.*"
  3. **Customer:** *"YES, please confirm it."*
     - **Agent Action:** Explicit confirmation detected! Calls `tool_create_ecommerce_order` with:
       ```json
       {
         "customer_name": "Asir Mahmud",
         "customer_phone": "01711223344",
         "delivery_method": "Inside Dhaka",
         "shipping_address": {
           "address": "House 15, Road 27",
           "place": "Dhanmondi",
           "thana": "Dhanmondi",
           "city_corporation": "Dhaka"
         },
         "items": [{ "product_id": 184, "color": "Blue", "size": "38", "quantity": 1 }]
       }
       ```
     - **Expected API Response:** HTTP 201 with Preorder ID `#PO-20261017-0142` and `total_amount: 1055.00`.
     - **Agent Response:**
       > "🎉 *Order Confirmed!*
       > Your Order ID is *#PO-20261017-0142*.
       > • Total: ৳1,055 (Cash on Delivery)
       > • Delivery to: House 15, Road 27, Dhanmondi, Dhaka
       >
       > We will package your order and deliver within 2-3 business days. Thank you for shopping with Raw Stitch!"

---

### Test 11: Store Policies & Return Policy RAG Query
* **Objective:** Verify that the agent retrieves official store policies from RAG knowledge without guessing.
* **User Input:**
  > "What is your exchange and return policy if the size does not fit?"
* **Tool Invocation:**
  `tool_get_store_policies_faq` with query `"exchange return policy"`.
* **Retrieved Knowledge:**
  - 7-day exchange window for unused, unwashed items with tags attached.
  - Mandatory presentation of original invoice/receipt or order ID.
  - Cash refunds only for manufacturing defects discovered upon delivery.
  - Clearance or final sale items cannot be returned/exchanged.
* **Expected AI Agent Response:**
  The agent accurately quotes the 7-day exchange window, tag retention, and invoice requirement.

---

### Test 12: Order Tracking Status Query
* **Objective:** Verify that a customer can track an existing order by providing their order ID.
* **User Input:**
  > "Can you check the status of my order #142?"
* **Tool Invocation:**
  `tool_track_order_status` with `order_id: 142`.
* **Live HTTP Request:**
  ```http
  GET https://api.rawstitch.com.bd/v2/api/online-preorder/orders/142/
  ```
* **Expected AI Agent Response:**
  Reports the current order status (e.g. *Pending*, *Confirmed*, or *Shipped via Steadfast with tracking ID*).

