# Raw Stitch Telegram AI Agent Setup & Deployment Guide

This guide details connecting your **Raw Stitch Telegram AI Sales & Support Agent** ([`rawstitch-telegram-agent.json`](./rawstitch-telegram-agent.json)) to your verified Telegram bot (**`@asi56564bot`**).

---

## 🤖 Bot Details

* **Bot Name:** `torngobot`
* **Bot Username:** [`@asi56564bot`](https://t.me/asi56564bot)
* **Bot Token:** `8824251628:AAEUyaZPPWICOAtvG2Vip77nPdkePE3jfuY`

---

## 🚀 Why Telegram is 10x Better than WhatsApp for Testing & Production
* **Zero Sandbox Whitelist Restrictions:** Anyone can message `@asi56564bot` immediately without phone number verification.
* **No 24-Hour Token Expiration:** Your bot token is permanent.
* **No 24-Hour Customer Service Window:** You can message back and forth anytime without paid templates.
* **Rich Markdown Support:** Formats prices, bullet points, and product cards with clean typography.

---

## ⚡ 3-Step Setup in n8n

### Step 1: Import Workflow
1. In n8n, click **Workflows** → **`...`** (top right) → **Import from File...**
2. Select [`rawstitch-telegram-agent.json`](./rawstitch-telegram-agent.json).

### Step 2: Connect Telegram Credential (Takes 10 Seconds)
1. Double-click either **Telegram Trigger** or **Send Telegram Message**.
2. Under **Credential for Telegram API**, click **Create New Credential** (type: `Telegram account` / `telegramApi`).
3. Paste your Access Token:
   ```text
   8824251628:AAEUyaZPPWICOAtvG2Vip77nPdkePE3jfuY
   ```
4. Click **Save**.
5. Select this credential on both **Telegram Trigger** and **Send Telegram Message** nodes.

### Step 3: Select OpenRouter Credential & Activate
1. Double-click **OpenRouter Chat Model**.
2. Select your active **OpenRouter Credential** (Model is already set to `openrouter/free`).
3. Toggle the workflow to **Active (Green)** in the top right and click **Save**!

---

## 💬 Test Conversation on Telegram

Open Telegram on your phone or PC and open your bot:
👉 **[t.me/asi56564bot](https://t.me/asi56564bot)**

Try this test dialogue:
1. **You:** *"Hi, show me some polo shirts"*
   *Agent calls `tool_search_products` and displays available polo options with photos, colors, and prices in BDT.*
2. **You:** *"Do you have DENIMFLEXTECH JEANS in Blue size 38?"*
   *Agent calls `tool_get_product_detail_by_color` and checks live stock.*
3. **You:** *"I want to order 1 pair. My name is Asir Mahmud, 01816295343, House 15, Road 27, Dhanmondi, Dhaka."*
   *Agent calls `tool_verify_cart_price_and_stock`, locks delivery fee (৳80), and presents the confirmation summary.*
4. **You:** *"YES CONFIRM"*
   *Agent calls `tool_create_ecommerce_order` and returns the official Preorder Number `#PO-...` directly in Telegram!*
5. **You:** *"What is your return policy?"*
   *Agent quotes the 7-day exchange window with original tags & receipt.*
