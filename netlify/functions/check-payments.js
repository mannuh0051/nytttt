/* ==========================================================
   netlify/functions/check-payments.js
   Netlify Serverless Function for Payment Status Check
   ========================================================== */

// KEY FIX: Force Node to resolve IPv4 before IPv6 to prevent hanging
require('dns').setDefaultResultOrder('ipv4first');

exports.handler = async (event) => {
  // Only allow GET requests
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed. Use GET.' })
    };
  }

  // Extract transactionId from query parameters
  const transactionId = event.queryStringParameters?.transactionId || event.queryStringParameters?.id;

  if (!transactionId) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Missing transactionId in query parameters.' })
    };
  }

  // Get API Key from environment variables
  const apiKey = process.env.PAYLORKE_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Server configuration error: Missing API Key.' })
    };
  }

  // Setup timeout to prevent Netlify HTML 502 errors
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 seconds max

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

    return {
      statusCode: response.status,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    };

  } catch (error) {
    clearTimeout(timeoutId);
    const errorMessage = error.name === 'AbortError'
      ? 'Paylor API unreachable from server (timeout 8s)'
      : `Internal Server Error: ${error.message}`;

    return {
      statusCode: 504,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: errorMessage })
    };
  }
};
