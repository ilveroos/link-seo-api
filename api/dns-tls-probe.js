const dns = require('node:dns').promises;

function cleanHost(raw) {
  const s = String(raw || '').trim().replace(/^https?:\/\//i, '').split('/')[0].split(':')[0];
  if (!s || !/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(s)) {
    throw new Error('Invalid hostname for DNS/network verification.');
  }
  return s;
}

async function safeResolve(fn) {
  try {
    const data = await fn();
    return { status: 'ok', data };
  } catch (err) {
    return { status: 'unstable_or_missing', error: err.code || err.message };
  }
}

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(200).end();

  const target = req.query.domain || req.query.url;
  if (!target) {
    return res.status(400).json({
      provider: 'Ilvero Studios',
      error: 'Parameter "domain" or "url" is required.'
    });
  }

  const start = Date.now();
  let host;
  try {
    host = cleanHost(target);
  } catch (err) {
    return res.status(400).json({ provider: 'Ilvero Studios', error: err.message });
  }

  const [aRecords, aaaaRecords, mxRecords, txtRecords] = await Promise.all([
    safeResolve(() => dns.resolve4(host)),
    safeResolve(() => dns.resolve6(host)),
    safeResolve(() => dns.resolveMx(host)),
    safeResolve(() => dns.resolveTxt(host))
  ]);

  const flatTxt = txtRecords.status === 'ok' ? txtRecords.data.flat() : [];
  const hasSpf = flatTxt.some(t => /v=spf1/i.test(t));
  const hasDmarc = flatTxt.some(t => /v=dmarc1/i.test(t));

  // Teste HTTP de instabilidade real (timeout curto de 5s)
  let httpProbe = { reachable: false, statusCode: 0, latencyMs: null, note: 'Unstable or blocked' };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  const t0 = Date.now();
  try {
    const r = await fetch(`https://${host}`, {
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'IlveroWhiteHatProbe/5.0' }
    });
    clearTimeout(timer);
    httpProbe = {
      reachable: true,
      statusCode: r.status,
      latencyMs: Date.now() - t0,
      finalUrl: r.url,
      note: r.status >= 500 ? 'Target server returning 5xx instability' : 'Responded'
    };
  } catch (err) {
    clearTimeout(timer);
    httpProbe.note = err.name === 'AbortError' ? 'Timeout (>5000ms) — High instability' : (err.message || 'Network failure');
  }

  return res.status(200).json({
    provider: 'Ilvero Studios',
    engine: 'Ilvero Aegis v5.0 DNS & Instability Probe',
    totalLatencyMs: Date.now() - start,
    domain: host,
    emailSecurityPosture: { hasSpf, hasDmarc },
    dns: {
      ipv4: aRecords,
      ipv6: aaaaRecords,
      mx: mxRecords,
      txt: txtRecords
    },
    httpProbe
  });
};