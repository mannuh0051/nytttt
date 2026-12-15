/* 
 * Generic STK Push Diagnostic Function for Netlify
 * Uses Paylor API. Includes IPv4 fix and timeout to prevent HTML 502 errors.
 */
require('dns').setDefaultResultOrder('ipv4first');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const { phone, amount, reference, channelId } = JSON.parse(event.body || '{}');
    
    if (!phone || !amount || !reference) {
      return { statusCode: 400, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: 'Missing required fields: phone, amount, reference' }) };
    }

    const apiKey = process.env.PAYLORKE_API_KEY;
    if (!apiKey) {
      return { statusCode: 500, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: 'Missing PAYLORKE_API_KEY in environment variables' }) };
    }

    const payload = {
      phone: String(phone),
      amount: Number(amount),
      reference: String(reference),
      description: 'Diagnostic STK Push Test'
    };

    if (channelId) payload.channelId = String(channelId);

    console.log('[DIAGNOSTIC] Initiating STK Push to Paylor with payload:', JSON.stringify(payload));
    console.log('[DIAGNOSTIC] Target Egress IP check: Netlify AWS IP');

    // 10-second timeout to prevent Netlify's default 30s HTML 502 crash
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch('https://api.paylorke.com/api/v1/merchants/payments/stk-push', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      const data = await response.json();
      
      console.log('[DIAGNOSTIC] Paylor responded with status:', response.status, JSON.stringify(data));

      return {
        statusCode: response.status,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      };

    } catch (fetchError) {
      clearTimeout(timeoutId);
      if (fetchError.name === 'AbortError') {
        console.error('[DIAGNOSTIC] FATAL: Paylor API connection timed out after 10s. Firewall/IP block suspected.');
        return { 
          statusCode: 504, 
          headers: { 'Content-Type': 'application/json' }, 
          body: JSON.stringify({ error: 'Connection timed out. Paylor is unreachable from this server IP.' }) 
        };
      }
      throw fetchError;
    }

  } catch (error) {
    console.error('[DIAGNOSTIC] Unhandled function error:', error);
    return { statusCode: 500, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: error.message }) };
  }
};