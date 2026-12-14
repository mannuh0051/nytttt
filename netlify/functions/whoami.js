exports.handler = async () => {
  try {
    const r = await fetch('https://api.ipify.org?format=json');
    const { ip } = await r.json();
    return { statusCode: 200, body: JSON.stringify({ netlify_egress_ip: ip }) };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: String(e) }) };
  }
};
