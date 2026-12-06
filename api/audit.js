function normalizeUrl(raw) {
  const clean = String(raw || '').trim();
  return new URL(/^https?:\/\//i.test(clean) ? clean : `https://${clean}`);
}

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(200).end();
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'Parameter "url" is required.' });

  const start = Date.now();
  let target;
  try {
    target = normalizeUrl(url);
  } catch {
    return res.status(400).json({ error: 'Invalid URL.' });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);

  try {
    const response = await fetch(target.href, {
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'IlveroAegisAudit/4.5' }
    });
    clearTimeout(timer);

    const h = response.headers;
    const rawSetCookie = h.get('set-cookie') || '';
    const cookieHardened = rawSetCookie
      ? /httponly/i.test(rawSetCookie) && /secure/i.test(rawSetCookie)
      : true;

    const checks = {
      https: response.url.startsWith('https://'),
      hsts: Boolean(h.get('strict-transport-security')),
      csp: Boolean(h.get('content-security-policy')),
      xFrameOptions: Boolean(h.get('x-frame-options')),
      xContentTypeOptions: (h.get('x-content-type-options') || '').toLowerCase() === 'nosniff',
      referrerPolicy: Boolean(h.get('referrer-policy')),
      permissionsPolicy: Boolean(h.get('permissions-policy')),
      cookieHardened
    };

    let score = 0;
    if (checks.https) score += 20;
    if (checks.hsts) score += 20;
    if (checks.csp) score += 20;
    if (checks.xFrameOptions) score += 10;
    if (checks.xContentTypeOptions) score += 10;
    if (checks.referrerPolicy) score += 10;
    if (checks.permissionsPolicy) score += 5;
    if (checks.cookieHardened) score += 5;

    const grade = score >= 90 ? 'A+' : score >= 75 ? 'A' : score >= 55 ? 'B' : 'C/D';

    return res.status(200).json({
      provider: 'Ilvero Studios',
      engine: 'Ilvero AegisCrypt v4.5 Security Audit',
      latencyMs: Date.now() - start,
      target: target.href,
      finalUrl: response.url,
      httpStatus: response.status,
      grade,
      score,
      checks,
      headersLeaked: {
        server: h.get('server') || null,
        xPoweredBy: h.get('x-powered-by') || null
      }
    });
  } catch (err) {
    clearTimeout(timer);
    return res.status(502).json({ error: 'Audit failed.', detail: err.message });
  }
};