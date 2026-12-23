/* ==========================================================
   api/stk-push.js (Vercel Serverless Function)
   ========================================================== */
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  console.log('VERCEL_ENV:', process.env.VERCEL_ENV);
  console.log('PAYLOR keys:', Object.keys(process.env).filter(k => k.includes('PAYLOR')));
  console.log('Key present:', Boolean(process.env.PAYLORKE_API_KEY));

  const apiKey = process.env.PAYLORKE_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: 'PAYLORKE_API_KEY is not available in this deployment'
    });
  }

  
export default async function handler(req, res) {
  // Only accept POST
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  // Data sent by index.html
  const { phone, amount, reference } = req.body || {};
  if (!phone || !amount || !reference) return res.status(400).json({ error: 'phone, amount, reference required' });

  // Use the environment variable if set, otherwise fallback to the proven working channel ID
  const channelId = process.env.PAYLORKE_CHANNEL_ID || '6a85756ef4871d2c61632c59';

  // Call Paylor
  const resp = await fetch('https://api.paylorke.com/api/v1/merchants/payments/stk-push', {
    method: 'POST',
    headers: { 
      'Authorization': `Bearer ${process.env.PAYLORKE_API_KEY}`, 
      'Content-Type': 'application/json' 
    },
    body: JSON.stringify({ 
      phone: String(phone), 
      amount: Number(amount), 
      reference: String(reference), 
      channelId 
    })
  });

  // Pass Paylor's answer (and status code) straight back to the page.
  const data = await resp.json();
  return res.status(resp.status).json(data);
}
}
