const crypto = require('node:crypto');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(200).end();

  const body = req.method === 'POST' && typeof req.body === 'object' && req.body !== null ? req.body : {};
  const siteUrl = String(req.query.site || body.site || 'https://seusite.com.br').trim();
  const normalizedSite = /^https?:\/\//i.test(siteUrl) ? siteUrl : `https://${siteUrl}`;

  let hostname = 'invalid-site';
  try {
    hostname = new URL(normalizedSite).hostname;
  } catch {
    return res.status(400).json({ provider: 'Ilvero Studios', error: 'Invalid site URL.' });
  }

  const siteId = `site_${crypto.createHash('sha256').update(hostname).digest('hex').slice(0, 14)}`;
  const publicWidgetKey = `aegis_pub_${crypto.createHash('sha256').update(`${hostname}:ilvero-aegis`).digest('hex').slice(0, 24)}`;

  const embedScript = `<script src="/aegis-connector.js" data-site-id="${siteId}" data-key="${publicWidgetKey}" data-target="https://${hostname}" defer></script>`;

  return res.status(200).json({
    provider: 'Ilvero Studios',
    engine: 'Ilvero Aegis v5.0 Site Connector',
    site: normalizedSite,
    hostname,
    siteId,
    publicWidgetKey,
    embedScript
  });
};