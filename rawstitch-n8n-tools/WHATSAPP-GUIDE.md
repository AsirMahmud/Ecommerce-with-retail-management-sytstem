# Raw Stitch WhatsApp AI Agent Setup & Deployment Guide

This guide walks you through connecting your **Raw Stitch WhatsApp AI Sales & Support Agent** ([`rawstitch-whatsapp-agent.json`](./rawstitch-whatsapp-agent.json)) to **Meta WhatsApp Cloud API** (or Twilio) using **n8n** and **OpenRouter**.

---

## 🏗️ Architecture & Features

```
[WhatsApp Customer] ──▶ [Meta Cloud API / Twilio Webhook]
                                     │
                                     ▼
                     [n8n: Parse WhatsApp Message]
                                     │ (Normalizes phone, name, text)
                                     ▼
                     [Raw Stitch AI Sales Agent]
                          │             │
        ┌─────────────────┼─────────────┴─────────────────┐
        ▼                 ▼                               ▼
[OpenRouter Free LLM]  [Window Buffer Memory]      [Django API & RAG Tools]
(Llama 3.3 70B free)   (Keyed by Customer Phone)   • Catalog Search
                                                   • Live Stock by Variant
                                                   • Cart Pricing & Validation
                                                   • Gated Order Creation (#PO-...)
                                                   • Order Status Tracking
                                                   • Store Policy RAG (Returns/Shipping)
                                     │
                                     ▼
                     [If Triggered via WhatsApp?]
                                     │ (True)
                                     ▼
                     [Send WhatsApp Message Node] ──▶ Customer's WhatsApp
```

---

## ⚡ Step 1: Import Workflow into n8n

1. In n8n, click **Workflows** → **`...`** (top right) → **Import from File...**
2. Select [`rawstitch-whatsapp-agent.json`](./rawstitch-whatsapp-agent.json).
3. Connect your **OpenRouter API Key**:
   - Double-click the **`OpenRouter Chat Model`** node.
   - Click **Create New Credential** (type: `OpenRouter account`).
   - Paste your key (`sk-or-v1-...`) from [openrouter.ai/keys](https://openrouter.ai/keys).
   - Default Model is set to: `meta-llama/llama-3.3-70b-instruct:free` (128k context, strong tool-calling).
4. Save the workflow (**`Ctrl + S`**).

---

## 💬 Step 2: Test Locally via Built-in Chat (Before Connecting WhatsApp)

You do **not** need to set up WhatsApp to test the workflow. A built-in chat trigger is already connected:

1. Click the **Chat** button at the bottom of the n8n canvas.
2. Try this complete ordering conversation:
   - **Customer:** *"Do you have DENIMFLEXTECH JEANS in Blue size 38?"*
     *(Agent calls `tool_get_product_detail_by_color` and confirms size 38 is in stock at ৳975)*
   - **Customer:** *"I want to buy 1 pair. My name is Asir Mahmud, House 15, Road 27, Dhanmondi, Dhaka."*
     *(Agent calls `tool_verify_cart_price_and_stock`, prepares order summary with ৳80 delivery fee, and asks for confirmation)*
   - **Customer:** *"YES, confirm order"*
     *(Agent calls `tool_create_ecommerce_order`, creates preorder in Django, and returns the official Preorder Number `#PO-...`)*
   - **Customer:** *"What is your exchange policy if it doesn't fit?"*
     *(Agent calls `tool_get_store_policies_faq` and quotes the 7-day exchange window)*

---

## 📱 Step 3: Connect Meta WhatsApp Cloud API (Free Official Webhook)

Meta provides **1,000 free service conversations per month** on WhatsApp Cloud API.

### 3.1 Create a Meta Developer App
1. Go to [developers.facebook.com](https://developers.facebook.com/) and log in.
2. Click **My Apps** → **Create App** → Select **Other** → Select **Business**.
3. Under Add products to your app, find **WhatsApp** and click **Set up**.
4. In the WhatsApp API Setup page:
   - Copy the **Temporary Access Token** (or create a permanent System User token under Business Settings).
   - Copy the **Phone Number ID** (e.g., `105948372648...`).

### 3.2 Configure Webhook in n8n
1. In your n8n workflow, double-click the **`WhatsApp Webhook`** node.
2. Note your production webhook URL:
   ```text
   https://<your-n8n-instance-domain>/webhook/whatsapp-webhook
   ```
3. Set the **Verify Token** (e.g. `rawstitch_secret_token_2026`).

### 3.3 Register Webhook in Meta Dashboard
1. In Meta WhatsApp Dashboard → **Configuration** → **Webhook**:
   - **Callback URL:** Paste your n8n webhook URL.
   - **Verify Token:** Enter the verify token you chose (e.g. `rawstitch_secret_token_2026`).
   - Click **Verify and save**.
2. Under **Webhook fields**, click **Manage** and subscribe to **`messages`**.

### 3.4 Set Outbound Credentials in n8n
1. Open the **`Send WhatsApp Message`** node in n8n.
2. Replace `YOUR_PHONE_NUMBER_ID` with your Meta Phone Number ID.
3. Replace `YOUR_META_TOKEN` with your Meta WhatsApp Access Token.
4. Toggle the workflow to **Active**!

---

## 🛡️ Strict AI Engineering Guardrails

### 1. Finite State Machine (FSM) Order Confirmation Guardrail
```
Inquiry ──▶ Cart Validation ──▶ Collect Address ──▶ Confirmation Summary ──▶ Order Created
```
* **Guardrail Enforcement:** The agent is strictly forbidden by its system prompt from calling `tool_create_ecommerce_order` until the customer explicitly types **"YES"**, **"CONFIRM"**, or **"PLACE ORDER"** to the final summary.

### 2. Context Window & Memory Management
* **`sessionKey: "={{ $json.from_number || $json.sessionId }}"`**:
  Each customer's chat history is partitioned strictly by their phone number. Customer A's cart or sizing questions will never bleed into Customer B's session.
* **Window Buffer Length = 12 Turns**:
  Keeps the active conversation tight and fast while preventing reasoning degradation and token limits on OpenRouter free tiers.

### 3. Out-of-Stock Protection
* Before confirming any order, the agent runs `tool_verify_cart_price_and_stock`. If the customer asks for 3 units but only 1 unit exists in Django, the API rejects it with HTTP 400 (`Only 1 item(s) are available for ...`). The agent politely advises the customer on available stock without hallucination.

### 4. RAG Knowledge Policy Retrieval
* Answers about exchange windows (7 days with tags), COD charges (1%), advance payments for orders >৳3,000 outside Dhaka, and free alterations are pulled live from `tool_get_store_policies_faq` rather than model guesses.

---

## 📋 Production Readiness Checklist

- [x] Django API verified live on `https://api.rawstitch.com.bd/v2/api/`
- [x] Product search & color variant stock endpoints verified
- [x] Authoritative cart pricing engine verified
- [x] Order creation endpoint (`POST ecommerce/orders/create/`) verified
- [x] Order tracking endpoint (`GET online-preorder/orders/{id}/`) verified
- [x] OpenRouter Chat Model with free tier (`llama-3.3-70b-instruct:free`) configured
- [x] RAG knowledge tool for store policies & courier rules implemented
- [x] Webhook message parser with dual Meta/Twilio support created
- [x] Workflow JSON validated with Node.js syntax & connection test
