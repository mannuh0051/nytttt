exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const { phone, amount, reference } = JSON.parse(event.body || '{}');
    if (!phone || !amount || !reference) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing details' }) };
    }

    const apiKey = process.env.PAYLORKE_API_KEY;
    const channelId = process.env.PAYLORKE_CHANNEL_ID || 'PAYL-4SGHZQ';

    if (!apiKey) {
      return { statusCode: 500, body: JSON.stringify({ error: 'Missing API Key' }) };
    }

    // --- FIX: Add a 5-second timeout so it doesn't hang forever ---
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 seconds

    try {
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
        }),
        signal: controller.signal // Attach the timeout
      });

      clearTimeout(timeoutId); // Stop the timer if we got a response
      const data = await response.json();

      return {
        statusCode: response.status,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      };

    } catch (fetchError) {
      clearTimeout(timeoutId);
      if (fetchError.name === 'AbortError') {
        // This returns a clean JSON error instead of a 504 HTML page
        return { 
          statusCode: 504, 
          body: JSON.stringify({ error: 'Paylor API timed out. Please try again.' }) 
        };
      }
      throw fetchError;
    }

  } catch (error) {
    console.error('Function Error:', error);
    return { statusCode: 500, body: JSON.stringify({ error: 'Internal Server Error' }) };
  }
};
