/* ==========================================================
   netlify/functions/check-payments.js
   Netlify Serverless Function for Payment Status Check
   ========================================================== */

const fetch = require('node-fetch');

exports.handler = async (event, context) => {
  // Only allow GET requests
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method Not Allowed' })
    };
  }

  try {
    const transactionId = event.queryStringParameters?.transactionId || event.queryStringParameters?.id;

    if (!transactionId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'transactionId required' })
      };
    }

    const apiKey = process.env.PAYLORKE_API_KEY;

    if (!apiKey) {
      console.error('❌ PAYLORKE_API_KEY is missing in Netlify environment variables');
      return {
        statusCode: 500,
        body: JSON.stringify({ error: 'Server configuration error: Missing API Key' })
      };
    }

    // Query Paylor for transaction status
    const response = await fetch(
      `https://api.paylorke.com/api/v1/merchants/payments/transactions/${encodeURIComponent(transactionId)}`,
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const data = await response.json();

    return {
      statusCode: response.status,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify(data)
    };

  } catch (error) {
    console.error('❌ Netlify Function Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Failed to check payment status' })
    };
  }
};
