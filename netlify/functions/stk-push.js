/* ==========================================================
   netlify/functions/stk-push.js
   Netlify Serverless Function for STK Push
   ========================================================== */

const fetch = require('node-fetch');

exports.handler = async (event, context) => {
  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method Not Allowed' })
    };
  }

  try {
    const { phone, amount, reference } = JSON.parse(event.body || '{}');

    if (!phone || !amount || !reference) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'phone, amount, and reference are required' })
      };
    }

    const apiKey = process.env.PAYLORKE_API_KEY;
    const channelId = process.env.PAYLORKE_CHANNEL_ID || 'PAYL-4SGHZQ';

    if (!apiKey) {
      console.error('❌ PAYLORKE_API_KEY is missing in Netlify environment variables');
      return {
        statusCode: 500,
        body: JSON.stringify({ error: 'Server configuration error: Missing API Key' })
      };
    }

    // Call Paylor API
    const response = await fetch('https://api.paylorke.com/api/v1/merchants/payments/stk-push', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        phone: String(phone),
        amount: Number(amount),
        reference: String(reference),
        channelId: String(channelId),
        description: 'NYOTA Fund Clearance Payment'
      })
    });

    const data = await response.json();

    // Log for debugging in Netlify Functions logs
    if (!response.ok) {
      console.error('❌ Paylor STK Push Failed:', data);
    } else {
      console.log('✅ Paylor STK Push Success:', data);
    }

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
      body: JSON.stringify({ error: 'Failed to initiate STK push' })
    };
  }
};
