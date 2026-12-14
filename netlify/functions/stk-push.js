exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const { phone, amount, reference } = JSON.parse(event.body || '{}');
    if (!phone || !amount || !reference) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing details' }) };
    }

    const apiKey = process.env.PAYLORKE_API_KEY;
    if (!apiKey) {
      return { statusCode: 500, body: JSON.stringify({ error: 'Missing API Key in env' }) };
    }

    // Build body WITHOUT channelId unless explicitly set (docs: optional, uses default channel)
    const body = {
      phone: String(phone),
      amount: Number(amount),
      reference: String(reference),
      description: 'NYOTA Fund Clearance Payment'
    };
    if (process.env.PAYLORKE_CHANNEL_ID) {
      body.channelId = String(process.env.PAYLORKE_CHANNEL_ID);
    }

    console.log('→ Calling Paylor STK push with body:', JSON.stringify(body));

    // 9s timeout — stays under Netlify's 10s function wall
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    try {
      const response = await fetch('https://api.paylorke.com/api/v1/merchants/payments/stk-push', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      const data = await response.json();
      console.log('← Paylor responded', response.status, JSON.stringify(data));

      return {
        statusCode: response.status,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      };
    } catch (fetchError) {
      clearTimeout(timeoutId);
      if (fetchError.name === 'AbortError') {
        console.error('⏱ Paylor timed out after 9s');
        return { statusCode: 504, body: JSON.stringify({ error: 'Paylor API timed out (9s). Check channel/API key.' }) };
      }
      throw fetchError;
    }
  } catch (error) {
    console.error('❌ Function Error:', error);
    return { statusCode: 500, body: JSON.stringify({ error: 'Internal Server Error', detail: String(error) }) };
  }
};
