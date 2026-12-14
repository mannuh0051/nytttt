exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'POST only' }) };
  }

  const { phone, amount, reference } = JSON.parse(event.body || '{}');
  if (!phone || !amount || !reference) {
    return { statusCode: 400, body: JSON.stringify({ error: 'phone, amount, reference required' }) };
  }

  const apiKey = process.env.PAYLORKE_API_KEY;
  if (!apiKey) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Missing API Key' }) };
  }

  // Your correct Channel ID
  const channelId = '6a85756ef4871d2c61632c59';

  const resp = await fetch('https://api.paylorke.com/api/v1/merchants/payments/stk-push', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      phone: String(phone),
      amount: Number(amount),
      reference: String(reference),
      channelId: channelId
    })
  });

  const data = await resp.json();
  return {
    statusCode: resp.status,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  };
};
