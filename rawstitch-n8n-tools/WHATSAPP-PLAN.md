# Implementation Plan: WhatsApp Autonomous AI Sales & Support Agent for Raw Stitch

## 1. Executive Summary & Objective

The objective is to design, implement, and deploy a production-grade **WhatsApp AI Sales & Customer Support Agent** using **n8n** connected to the **Raw Stitch Django Ecommerce Backend API** (`https://api.rawstitch.com.bd/v2/api/`) and powered by **OpenRouter**.

### Customer Experience Workflow
1. **Product Q&A & Discovery:** Customer sends WhatsApp messages asking about clothing (e.g., *"Show me black jeans size 34"*, *"Do you have polo shirts in beige?"*).
2. **Store & Policy Inquiries (RAG):** Customer asks about shipping fees, return/exchange policy, alteration rules, or delivery time.
3. **Automated Order Placement:** Customer can directly order via WhatsApp. The AI collects the necessary details (Item, Color, Size, Qty, Customer Name, Address), verifies live stock and pricing, presents an order summary, requires explicit customer confirmation, and automatically creates the order in the Django backend (`/api/ecommerce/orders/create/`).

---

## 2. End-to-End System Architecture

```
                    ┌─────────────────────────────────────────┐
                    │       Customer on WhatsApp App          │
                    └────────────────────┬────────────────────┘
                                         │ WhatsApp Message
                                         ▼
                    ┌─────────────────────────────────────────┐
                    │ Meta Cloud API / Twilio WhatsApp Gateway│
                    └────────────────────┬────────────────────┘
                                         │ Webhook Event (JSON)
                                         ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│ n8n WORKFLOW PIPELINE                                                           │
│                                                                                 │
│   ┌─────────────────────────┐         ┌─────────────────────────┐               │
│   │  WhatsApp Webhook Ingest│────────▶│ Normalize & Extract     │               │
│   │  (Trigger Node)         │         │ Phone, Message, Session │               │
│   └─────────────────────────┘         └────────────┬────────────┘               │
│                                                    │                            │
│                                                    ▼                            │
│                                       ┌─────────────────────────┐               │
│       ┌───────────────────────┐       │   Raw Stitch AI Agent   │               │
│       │ OpenRouter Free LLM   │──────▶│   (LangChain Agent)     │◀────────┐     │
│       │ Llama 3.3 70B / Gemini│       └────────────┬────────────┘         │     │
│       └───────────────────────┘                    │                      │     │
│                                                    ▼                      │     │
│  ┌───────────────────────────────────────────────────────────────────┐    │     │
│  │ AI TOOLS & CAPABILITIES                                           │    │     │
│  │                                                                   │    │     │
│  │  1. Catalog Search: `tool_search_products`                        │    │     │
│  │  2. Variant Stock: `tool_get_product_detail_by_color`              │    │     │
│  │  3. Full Specs: `tool_get_product_showcase`                       │    │     │
│  │  4. Cart Price Check: `tool_verify_cart_price_and_stock`          │    │     │
│  │  5. Policy RAG: `tool_get_store_policies_faq`                     │    │     │
│  │  6. Order Creation: `tool_create_ecommerce_order` [GATED]        │    │     │
│  │  7. Order Status Tracking: `tool_track_order_status`              │    │     │
│  └───────────────────────────────────────────────────────────────────┘    │     │
│                                                    │                      │     │
│                                                    ▼                      │     │
│                                       ┌─────────────────────────┐         │     │
│                                       │ Context Window & Memory │─────────┘     │
│                                       │ (Window Buffer by Phone)│               │
│                                       └────────────┬────────────┘               │
│                                                    │                            │
│                                                    ▼                            │
│                                       ┌─────────────────────────┐               │
│                                       │ WhatsApp Response       │               │
│                                       │ Formatting & Dispatcher │               │
│                                       └────────────┬────────────┘               │
└────────────────────────────────────────────────────┼────────────────────────────┘
                                                     │ Outbound HTTP Request
                                                     ▼
                                        ┌─────────────────────────┐
                                        │ Meta / Twilio WhatsApp  │
                                        │ Send Message Endpoint   │
                                        └─────────────────────────┘
```

---

## 3. Core AI Engineering Pillars

### Pillar 1: Deterministic Tool Calling
The agent relies on clean, single-responsibility HTTP tools with `$fromAI()` bindings to interact with Django:

1. **`tool_search_products` (`GET ecommerce/public/products-by-color/`)**:
   - Searches catalog by keyword, gender, color, size, price range.
2. **`tool_get_product_detail_by_color` (`GET ecommerce/public/product-details/{id}/{color}/`)**:
   - Checks variant-level sizes, exact stock numbers (`stock_qty`, `in_stock`), and gallery pictures.
3. **`tool_verify_cart_price_and_stock` (`POST ecommerce/public/cart/price/`)**:
   - Computes authoritative subtotal, applied discounts, delivery fees, and validates that requested quantity is available before promising.
4. **`tool_create_ecommerce_order` (`POST ecommerce/orders/create/`)**:
   - Creates the customer (if new) and places an atomic `OnlinePreorder` with `status: "PENDING"`.
   - Triggers automated backend email notifications and generates an official Preorder Number.
5. **`tool_track_order_status` (`GET online-preorder/orders/{id}/`)**:
   - Checks the real-time shipping/fulfillment status of an existing order.
6. **`tool_get_delivery_rates` (`GET ecommerce/public/delivery-settings/`)**:
   - Returns shipping rates: ৳80 inside Dhaka, ৳130 outside Dhaka, ৳70 inside Gazipur.

---

### Pillar 2: RAG (Retrieval-Augmented Generation) for Store Knowledge
To prevent the agent from guessing shipping policies, return windows, alteration rules, or payment details, we embed an authoritative Knowledge Retrieval Tool:

* **Source Knowledge Files:**
  - `rms_frontend/data/knowledge_base/store_policies.md` (7-day exchange window, original invoice requirement, clearance sale exclusions).
  - `rms_frontend/data/knowledge_base/courier_matrix.md` (Dhaka 24-48h ৳80, Outside Dhaka 48-72h ৳150, COD 1%, advance payment rule for >3000 BDT outside Dhaka).
* **Implementation:**
  - High-speed RAG Tool (`tool_get_store_policies_faq`) providing semantic context snippets to the LLM on demand.

---

### Pillar 3: Context Window Maintenance & Memory Engineering
WhatsApp conversations are long-running, asynchronous, and multi-turn. Unmanaged context windows cause:
- Context overflow on free model rate limits.
- Model reasoning degradation / forgetting the customer's cart or selected size.

**Engineered Solutions:**
1. **Dynamic Session Keying:**
   - `sessionKey: "={{ $json.from_number }}"` (Unique per customer phone number).
2. **Context Window Windowing:**
   - Sliding window buffer of the last 10-12 conversation turns. Older turns are pruned while preserving the active conversational flow.
3. **Structured State Injection in System Prompt:**
   - The LLM is instructed to maintain explicit awareness of:
     - Active cart selection: `[Product ID, Name, Color, Size, Quantity]`
     - Customer details collected: `[Name, Phone, Full Address, Delivery Area]`
     - Confirmation state: `[Pending Confirmation | Confirmed]`

---

### Pillar 4: Finite State Machine (FSM) Order Guardrail

To prevent accidental, incomplete, or fraudulent orders, order creation follows a strict 5-stage conversational guardrail:

```
[Stage 1: Exploration]
Customer inquires about items, colors, sizes, or prices.
        │
        ▼ (Customer expresses purchase intent: "I want to buy this")
[Stage 2: Cart Validation]
Agent calls `tool_verify_cart_price_and_stock` to lock in variant, stock, and price.
        │
        ▼ (Stock validated)
[Stage 3: Customer Details Collection]
Agent requests: 1) Full Name, 2) Delivery Address, 3) Thana/District (inside/outside Dhaka).
        │
        ▼ (Details provided)
[Stage 4: Explicit Confirmation Summary]
Agent outputs clean summary:
"📋 Order Summary:
 - Item: DENIMFLEXTECH JEANS (Blue, Size 38) x 1 = ৳975
 - Delivery (Inside Dhaka): ৳80
 - Total Amount (COD): ৳1,055
 - Delivery to: John Doe, House 12, Road 4, Dhanmondi, Dhaka.
 
 Shall I confirm and place this order? Reply YES to confirm."
        │
        ▼ (Customer explicitly replies "YES" / "Confirm")
[Stage 5: Atomic Order Execution]
Agent calls `tool_create_ecommerce_order` -> Django returns Preorder ID (`#1042`) ->
Agent replies: "🎉 Your order #1042 has been confirmed! We will deliver within 2-3 days."
```

*Safety Rule:* The agent's system prompt forbids calling `tool_create_ecommerce_order` until Stage 4 confirmation has been explicitly received from the customer.

---

## 4. Work Breakdown & Phased Roadmap

| Phase | Milestone | Deliverables | Status |
| :--- | :--- | :--- | :--- |
| **Phase 1** | **Backend Order API Verification** | Verify `ecommerce/orders/create/` payload, validation, error formats, and response data live against Django. | Ready to test |
| **Phase 2** | **RAG Knowledge Base Preparation** | Consolidate store policies, exchange rules, courier guidelines, and sizing FAQ into structured JSON/Markdown tools. | Ready to assemble |
| **Phase 3** | **Order Creation Tool Definition** | Create `tool_create_ecommerce_order` with strict JSON schema parameter extraction. | Ready to code |
| **Phase 4** | **WhatsApp Integration Workflow** | Build complete importable n8n workflow JSON including WhatsApp Trigger, Parser, Agent, OpenRouter LLM, Tools, and WhatsApp Outbound Node. | Ready to generate |
| **Phase 5** | **Testing & Documentation** | Create test matrix (ordering flow, out-of-stock handling, policy questions) and step-by-step WhatsApp setup guide (Meta Cloud API / Twilio). | Ready to document |

---

## 5. Technical Payload Specifications for Order Tool

### `tool_create_ecommerce_order` (`POST ecommerce/orders/create/`)

#### Request Body Sent to Django:
```json
{
  "customer_name": "Asir Mahmud",
  "customer_phone": "01711223344",
  "customer_email": "",
  "shipping_address": {
    "city_corporation": "Dhaka North City Corporation",
    "thana": "Dhanmondi",
    "place": "Dhanmondi 27",
    "address": "House 15, Road 27, Flat 4B"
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

#### Success Response from Django (HTTP 201 Created):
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
