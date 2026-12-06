function normalizeDomain(raw) {
  const clean = String(raw || '').trim();
  return new URL(/^https?:\/\//i.test(clean) ? clean : `https://${clean}`);
}

async function probePath(origin, path) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(`${origin}${path}`, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'IlveroThreatIntel/4.5' }
    });
    clearTimeout(timer);
    return { path, status: res.status, present: res.status >= 200 && res.status < 300 };
  } catch {
    clearTimeout(timer);
    return { path, status: 0, present: false };
  }
}

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(200).end();
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'Parameter "url" is required.' });

  const start = Date.now();
  let parsed;
  try {
    parsed = normalizeDomain(url);
  } catch {
    return res.status(400).json({ error: 'Invalid target URL.' });
  }

  const probes = await Promise.all([
    probePath(parsed.origin, '/robots.txt'),
    probePath(parsed.origin, '/security.txt'),
    probePath(parsed.origin, '/.well-known/security.txt')
  ]);

  const hasSecurityTxt = probes[1].present || probes[2].present;
  const riskLevel = hasSecurityTxt ? 'LOW' : 'MEDIUM';

  return res.status(200).json({
    provider: 'Ilvero Studios',
    engine: 'Ilvero AegisCrypt v4.5 Threat Intel',
    latencyMs: Date.now() - start,
    domain: parsed.hostname,
    riskLevel,
    hasResponsibleDisclosurePolicy: hasSecurityTxt,
    probes
  });
};