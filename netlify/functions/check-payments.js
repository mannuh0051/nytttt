
require('dns').setDefaultResultOrder('ipv4first');

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') return { statusCode: 405, body: JSON.stringify({ error: 'GET only' }) };
  const id = event.queryStringParameters?.transactionId || event.queryStringParameters?.id;
  if (!id) return { statusCode: 400, body: JSON.stringify({ error: 'transactionId required' }) };
  const apiKey = process.env.PAYLORKE_API_KEY;
  if (!apiKey) return { statusCode: 500, body: JSON.stringify({ error: 'Missing API Key' }) };

  const resp = await fetch(`https://api.paylorke.com/api/v1/merchants/payments/transactions/${encodeURIComponent(id)}`, {
    headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' }
  });
  const data = await resp.json();
  return { statusCode: resp.status, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) };
};exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, body: JSON.stringify({ error: 'GET only' }) };
  }

  const id = event.queryStringParameters?.transactionId || event.queryStringParameters?.id;
  if (!id) {
    return { statusCode: 400, body: JSON.stringify({ error: 'transactionId required' }) };
  }

  const apiKey = process.env.PAYLORKE_API_KEY;
  if (!apiKey) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Missing API Key' }) };
  }

  const resp = await fetch(
    `https://api.paylorke.com/api/v1/merchants/payments/transactions/${encodeURIComponent(id)}`,
    {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    }
  );

  const data = await resp.json();
  return {
    statusCode: resp.status,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  };
};
