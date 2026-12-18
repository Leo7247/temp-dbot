// api/proxy.js — Zero Vercel Environment Variables
const BOT_BRIDGE_URL = 'http://YOUR_WISPBYTE_IP:15345'; // <-- Change ONLY this line (no trailing slash)
const OPTIONAL_BRIDGE_SECRET = '';                      // <-- Leave blank unless you set a bridge secret in Admin Settings

module.exports = async (req, res) => {
  const origin = req.headers.origin || '*';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Password, X-User-Session');

  if (req.method === 'OPTIONS') return res.status(204).end();

  const targetPath = String(req.query.path || '/health');
  if (!targetPath.startsWith('/')) return res.status(400).json({ error: 'Invalid path' });

  const headers = { 'Content-Type': 'application/json' };
  if (OPTIONAL_BRIDGE_SECRET) headers['Authorization'] = `Bearer ${OPTIONAL_BRIDGE_SECRET}`;
  if (req.headers['x-admin-password']) headers['X-Admin-Password'] = String(req.headers['x-admin-password']);
  if (req.headers['x-user-session']) headers['X-User-Session'] = String(req.headers['x-user-session']);

  try {
    const opts = { method: req.method, headers };
    if (['POST', 'PATCH', 'DELETE'].includes(req.method) && req.body) {
      opts.body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    }
    const upstream = await fetch(`${BOT_BRIDGE_URL.replace(/\/+$/, '')}${targetPath}`, opts);
    const text = await upstream.text();
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json; charset=utf-8');
    return res.status(upstream.status).send(text);
  } catch (err) {
    return res.status(502).json({ error: 'Bot bridge unreachable', detail: String(err.message || err) });
  }
};
