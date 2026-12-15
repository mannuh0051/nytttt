/* 
 * Generic Payment Status Check Diagnostic Function for Netlify
 * Uses Paylor API. Includes IPv4 fix and timeout.
 */
require('dns').setDefaultResultOrder('ipv4first');

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const transactionId = event.queryStringParameters?.transactionId || event.queryStringParameters?.id;

    if (!transactionId) {
      return { statusCode: 400, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: 'Missing transactionId query parameter' }) };
    }

    const apiKey = process.env.PAYLORKE_API_KEY;
    if (!apiKey) {
      return { statusCode: 500, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: 'Missing PAYLORKE_API_KEY in environment variables' }) };
    }

    console.log('[DIAGNOSTIC] Checking transaction status for ID:', transactionId);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(
        `https://api.paylorke.com/api/v1/merchants/payments/transactions/${encodeURIComponent(transactionId)}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          signal: controller.signal
        }
      );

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
        console.error('[DIAGNOSTIC] FATAL: Paylor API connection timed out after 10s during status check.');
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