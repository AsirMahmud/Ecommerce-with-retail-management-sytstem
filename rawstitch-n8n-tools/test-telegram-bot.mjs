// Test Telegram Bot Connectivity and Recent Updates
import https from 'https';

const BOT_TOKEN = '8824251628:AAEUyaZPPWICOAtvG2Vip77nPdkePE3jfuY';

function request(path) {
  return new Promise((resolve, reject) => {
    https.get(`https://api.telegram.org/bot${BOT_TOKEN}${path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    }).on('error', reject);
  });
}

async function main() {
  console.log('--- 1. Testing Bot Info ---');
  const me = await request('/getMe');
  if (me.ok) {
    console.log(`✅ Bot Active: ${me.result.first_name} (@${me.result.username})`);
    console.log(`👉 Chat Link: https://t.me/${me.result.username}`);
  } else {
    console.error('❌ Failed to fetch bot info:', me);
  }

  console.log('\n--- 2. Checking Webhook Status ---');
  const webhook = await request('/getWebhookInfo');
  console.log('Webhook URL:', webhook.result?.url || '(None - polling/updates active)');

  console.log('\n--- 3. Checking Recent Incoming Updates ---');
  const updates = await request('/getUpdates');
  console.log(`Pending / Recent Updates: ${updates.result?.length || 0}`);
  if (updates.result && updates.result.length > 0) {
    updates.result.forEach(u => {
      if (u.message) {
        console.log(`- From: ${u.message.from?.first_name} (@${u.message.from?.username}) | ChatID: ${u.message.chat?.id} | Text: "${u.message.text}"`);
      }
    });
  } else {
    console.log('No unhandled messages. Send a message to https://t.me/asi56564bot on Telegram to test!');
  }
}

main().catch(console.error);
