# Raw Stitch n8n AI Product Tools

This package provides an importable **n8n AI Agent workflow** equipped with 6 verified HTTP Request Tools connected directly to the **Raw Stitch Django Ecommerce Backend API**.

---

## 📁 Package Contents

| File | Description |
| :--- | :--- |
| **[`rawstitch-product-tools.json`](./rawstitch-product-tools.json)** | Importable n8n workflow JSON containing the AI Agent, Memory, Chat Model, and 6 connected HTTP Request Tool nodes. |
| **[`API-MAP.md`](./API-MAP.md)** | Code-verified documentation of all Django endpoints, parameters, permissions, and response schemas. |
| **[`tool-tests.md`](./tool-tests.md)** | 9 test cases with live API request samples and expected AI responses. |
| **[`README.md`](./README.md)** | This setup, import, and configuration guide. |

---

## 🚀 Quick Setup & Import Instructions

### Step 1: Open Your n8n Instance
1. Log in to your n8n workspace (self-hosted or n8n Cloud).
2. Go to **Workflows**.
3. In the top-right corner, click the **`...`** (More actions) menu or click **Add Workflow**.
4. Select **Import from File...** and choose [`rawstitch-product-tools.json`](./rawstitch-product-tools.json) (or open the JSON file, copy its content, and paste it directly onto the n8n canvas using `Ctrl+V`).

---

### Step 2: Configure Your OpenRouter Free API Credential
The workflow is configured with the native **OpenRouter Chat Model** node (`@n8n/n8n-nodes-langchain.lmChatOpenRouter`) pre-set to use a top-performing free model with function/tool-calling support:

- **Default Model:** `meta-llama/llama-3.3-70b-instruct:free`
- **Temperature:** `0.2` (Low temperature for deterministic tool execution)

#### How to configure your OpenRouter credential in n8n:
1. Double-click the **`OpenRouter Chat Model`** node on the n8n canvas.
2. Under **Credential to connect with**, click **Create New Credential** (Credential type: `OpenRouter account` / `openRouterApi`).
3. Paste your OpenRouter API Key (starts with `sk-or-v1-...`) from [openrouter.ai/keys](https://openrouter.ai/keys).
4. Click **Save**.

#### Recommended Free Models on OpenRouter with Tool-Calling Support:
You can switch the model string in the **Model** field of the `OpenRouter Chat Model` node to any of the following free models:
- **`meta-llama/llama-3.3-70b-instruct:free`** *(Default / Recommended)*: Highly capable 70B parameter model with excellent structured tool-calling accuracy.
- **`google/gemini-2.0-flash-exp:free`**: Extremely fast reasoning and large context window.
- **`qwen/qwen-2.5-72b-instruct:free`**: Excellent multilingual and instruction following.
- **`openrouter/free`**: OpenRouter's auto-router that automatically picks an available free model supporting function calling.

> **Alternative (for older n8n versions without native OpenRouter node):**
> If your self-hosted n8n is an older build without `lmChatOpenRouter`:
> 1. Use the **OpenAI Chat Model** node.
> 2. Create an OpenAI credential: set **API Key** to your OpenRouter key (`sk-or-v1-...`), and set **Base URL** to `https://openrouter.ai/api/v1`.
> 3. Set the model name to `meta-llama/llama-3.3-70b-instruct:free`.

---

### Step 3: Verify the Base URL

All 6 tools are pre-configured to point to your live public production API:
```text
https://api.rawstitch.com.bd/v2/api/
```

#### If testing locally against your computer:
If you want to run against a local Django server (`python manage.py runserver`):
* **If n8n is running in Docker on Windows/Mac:**
  Replace `https://api.rawstitch.com.bd/v2/api/` with:
  ```text
  http://host.docker.internal:8000/api/
  ```
* **If n8n is running natively via npm/npx:**
  Replace `https://api.rawstitch.com.bd/v2/api/` with:
  ```text
  http://127.0.0.1:8000/api/
  ```

---

## 🛠️ Included AI Tools

```
               ┌───────────────────────────────┐
               │  When chat message received   │
               └──────────────┬────────────────┘
                              │ (main)
                              ▼
┌─────────────────────┐    ┌──────────────────────┐    ┌─────────────────────────┐
│  OpenRouter (Free)  │───▶│                      │◀───│  Window Buffer Memory   │
└─────────────────────┘    │ Raw Stitch AI Agent  │    └─────────────────────────┘
                       │                      │
                       └──────────┬───────────┘
                                  │ (ai_tool)
          ┌───────────────────────┼────────────────────────┐
          ▼                       ▼                        ▼
┌───────────────────┐   ┌────────────────────┐   ┌──────────────────────┐
│ tool_search_      │   │ tool_get_product_  │   │ tool_get_product_    │
│ products          │   │ detail_by_color    │   │ showcase             │
└───────────────────┘   └────────────────────┘   └──────────────────────┘
          │                       │                        │
          ▼                       ▼                        ▼
┌───────────────────┐   ┌────────────────────┐   ┌──────────────────────┐
│ tool_verify_cart_ │   │ tool_get_delivery_ │   │ tool_browse_         │
│ price_and_stock   │   │ rates              │   │ categories           │
└───────────────────┘   └────────────────────┘   └──────────────────────┘
```

1. **`tool_search_products` (`GET ecommerce/public/products-by-color/`)**:
   - Searches products by keyword, category, gender, color, size, or price range.
   - Dynamic parameters: `search`, `category`, `online_category`, `gender`, `only_in_stock`, `color`, `size`, `price_min`, `price_max`, `sort`, `page_size`.
2. **`tool_get_product_detail_by_color` (`GET ecommerce/public/product-details/{product_id}/{color_slug}/`)**:
   - Fetches variant-level size availability, stock quantity per size (`stock_qty`, `in_stock`), gallery photos, and color hex codes.
3. **`tool_get_product_showcase` (`GET inventory/products/{product_id}/showcase_detail/`)**:
   - Fetches complete product details across all colors: SKU, description, size chart, material compositions, and physical dimensions.
4. **`tool_verify_cart_price_and_stock` (`POST ecommerce/public/cart/price/`)**:
   - Authoritative pricing engine. Validates real-time inventory, calculates priority-based discounts (Product > Category > Global), evaluates coupon codes, and adds delivery charges.
   - Throws HTTP 400 error if stock is insufficient or variant is missing.
5. **`tool_get_delivery_rates` (`GET ecommerce/public/delivery-settings/`)**:
   - Returns shipping rates: ৳80 inside Dhaka (2-3 days), ৳130 outside Dhaka (3-5 days), ৳70 inside Gazipur.
6. **`tool_browse_categories` (`GET inventory/online-categories/`)**:
   - Returns store category hierarchy with names and slugs.

---

## 🛡️ Guardrails & Safety Architecture

1. **Zero Hallucination Policy:**
   The AI Agent's system prompt strictly prohibits fabricating stock, sizes, or prices.
2. **Read-Only Operation:**
   No create/update/delete operations are granted to the toolset. Customer pre-order creation (`ecommerce/orders/create/`) is intentionally omitted from the AI agent's autonomous tool list to prevent accidental or fraudulent order placement.
3. **No Secrets Exposed:**
   All product catalog endpoints are public (`AllowAny`). No database passwords, JWT tokens, or secret keys are contained in the workflow JSON.
4. **Out-of-Stock Protection:**
   When an item has 0 stock or excess quantity is requested, the Django pricing engine returns a clear error message that the agent uses to politely advise the customer and recommend alternatives.

---

## 🧪 Verification & Testing Checklist

| Component | Status | How Verified |
| :--- | :--- | :--- |
| **JSON Schema & Connections** | **Verified** | Parsed and verified via Node.js syntax validator. Real n8n `@n8n/n8n-nodes-langchain` node types and v1.7 connection wiring. |
| **OpenRouter Chat Model Node** | **Verified** | Configured with `@n8n/n8n-nodes-langchain.lmChatOpenRouter` and `openRouterApi` credential placeholder. |
| **Free Model Selection** | **Verified** | Pre-set to `meta-llama/llama-3.3-70b-instruct:free` with verified tool/function calling support. |
| **API Endpoints on Production** | **Verified** | Tested live against `https://api.rawstitch.com.bd/v2/api/`. Real product 184 and polo shirts returned live. |
| **Price & Discount Logic** | **Verified** | Tested live. 25% category discount correctly evaluated and returned. |
| **Stock Limit Rejection** | **Verified** | Tested live with excess quantity; returned HTTP 400 with exact inventory limit. |
| **OpenRouter API Key** | **Requires User Input** | Replace `PLACEHOLDER_OPENROUTER_CREDENTIAL_ID` in n8n credentials with your OpenRouter key (`sk-or-v1-...`). |
| **Interactive Chat Session** | **Requires User Testing** | Open the workflow in n8n, click **Chat**, and execute tests from [`tool-tests.md`](./tool-tests.md). |
