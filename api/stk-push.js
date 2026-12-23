/* ==========================================================
   api/stk-push.js (Vercel Serverless Function)
   ========================================================== */
export default async function handler(req, res) {
  // CORS preflight (only needed if the frontend calls this cross-origin)
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Idempotency-Key');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'POST only' });
  }

  // Vercel normally parses JSON, but handle string bodies too
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const { phone, amount, reference, description, callbackUrl } = body || {};

  if (!phone || amount == null || !reference) {
    return res.status(400).json({ error: 'phone, amount, reference required' });
  }

  const apiKey = process.env.PAYLORKE_API_KEY;
  if (!apiKey) {
    console.error('PAYLORKE_API_KEY missing. VERCEL_ENV=', process.env.VERCEL_ENV);
    return res.status(500).json({
      error: 'PAYLORKE_API_KEY is not available in this deployment'
    });
  }

  // Normalize phone to 2547XXXXXXXX
  let p = String(phone).replace(/\D/g, '');
  if (p.startsWith('0')) p = '254' + p.slice(1);
  else if (p.startsWith('254')) { /* already ok */ }
  else if (p.startsWith('7') || p.startsWith('1')) p = '254' + p;
  else p = '254' + p;

  const channelId = process.env.PAYLORKE_CHANNEL_ID || '6a85756ef4871d2c61632c59';

  try {
    const resp = await fetch('https://api.paylorke.com/api/v1/merchants/payments/stk-push', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        phone: p,
        amount: Number(amount),
        reference: String(reference),
        channelId,
        ...(description ? { description } : {}),
        ...(callbackUrl ? { callbackUrl } : {})
      })
    });

    // Read as text first: Paylor may return non-JSON on 401/402/500
    const text = await resp.text();
    let data;
    try { data = JSON.parse(text); } catch { data = { raw: text }; }

    if (!resp.ok) {
      console.error('Paylor error:', resp.status, data);
      return res.status(resp.status).json({
        error: 'Paylor rejected request',
        status: resp.status,
        details: data
      });
    }

    return res.status(200).json(data);
  } catch (err) {
    console.error('Paylor fetch failed:', err);
    return res.status(502).json({
      error: 'Upstream Paylor request failed',
      message: err.message
    });
  }
}
