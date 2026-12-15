/* ==========================================================
   api/check-payments.js (Vercel Serverless Function)
   ========================================================== */
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' });

  // transactionId comes from the earlier stk-push response
  const id = req.query.transactionId || req.query.id;
  if (!id) return res.status(400).json({ error: 'transactionId required' });

  // Ask Paylor for that transaction's current status
  const resp = await fetch(`https://api.paylorke.com/api/v1/merchants/payments/transactions/${encodeURIComponent(id)}`, {
    headers: { 
      'Authorization': `Bearer ${process.env.PAYLORKE_API_KEY}`, 
      'Content-Type': 'application/json' 
    }
  });

  // Returns { status: COMPLETED | FAILED | CANCELLED | ..., mpesaReceipt, ... }
  const data = await resp.json();
  return res.status(resp.status).json(data);
}
