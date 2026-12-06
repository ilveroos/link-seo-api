const cheerio = require('cheerio');

const PLATFORMS = [
  { name: 'GitHub', urlFor: u => `https://github.com/${u}` },
  { name: 'Reddit', urlFor: u => `https://www.reddit.com/user/${u}` },
  { name: 'YouTube', urlFor: u => `https://www.youtube.com/@${u}` },
  { name: 'Steam', urlFor: u => `https://steamcommunity.com/id/${u}` },
  { name: 'Instagram', urlFor: u => `https://www.instagram.com/${u}/` },
  { name: 'TikTok', urlFor: u => `https://www.tiktok.com/@${u}` }
];

async function checkPlatform(platform, username) {
  const url = platform.urlFor(username);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9,pt-BR;q=0.8'
      }
    });
    clearTimeout(timer);

    // Plataformas sociais frequentemente retornam 429/999/403 (instável/anti-bot) ou 404 (não encontrado)
    let state = 'UNKNOWN_OR_RATE_LIMITED';
    if (res.status === 200) state = 'LIKELY_ACTIVE';
    else if (res.status === 404) state = 'NOT_FOUND';
    else if (res.status === 429 || res.status === 403) state = 'ANTI_BOT_OR_RATE_LIMITED';

    return { platform: platform.name, url, httpStatus: res.status, state };
  } catch (err) {
    clearTimeout(timer);
    return {
      platform: platform.name,
      url,
      httpStatus: 0,
      state: 'UNSTABLE_TIMEOUT',
      detail: err.name === 'AbortError' ? 'Timeout' : err.message
    };
  }
}

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(200).end();

  const rawUser = String(req.query.username || req.query.handle || '').replace(/^@/, '').trim();
  const profileUrl = String(req.query.url || '').trim();

  if (!rawUser && !profileUrl) {
    return res.status(400).json({
      provider: 'Ilvero Studios',
      error: 'Provide "username" (handle) or "url" (public page).'
    });
  }

  const start = Date.now();
  let pageSignals = null;

  if (profileUrl) {
    const normalized = /^https?:\/\//i.test(profileUrl) ? profileUrl : `https://${profileUrl}`;
    try {
      const r = await fetch(normalized, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0 Safari/537.36' }
      });
      const html = await r.text();
      const $ = cheerio.load(html);
      const handles = new Set();
      $('a[href]').each((_, el) => {
        const href = $(el).attr('href') || '';
        const m = href.match(/(?:instagram\.com|tiktok\.com\/@|github\.com|youtube\.com\/@|x\.com|twitter\.com)\/([a-zA-Z0-9._-]+)/i);
        if (m && m[1]) handles.add(`${m[0].split('/')[0]} -> @${m[1].replace(/^@/, '')}`);
      });
      pageSignals = {
        targetUrl: normalized,
        httpStatus: r.status,
        title: $('title').first().text().trim(),
        detectedSocialLinks: [...handles].slice(0, 15)
      };
    } catch (err) {
      pageSignals = { targetUrl: normalized, error: err.message };
    }
  }

  const handleResults = rawUser
    ? await Promise.all(PLATFORMS.map(p => checkPlatform(p, rawUser)))
    : [];

  return res.status(200).json({
    provider: 'Ilvero Studios',
    engine: 'Ilvero Aegis v5.0 Social & OSINT Verifier',
    latencyMs: Date.now() - start,
    username: rawUser || null,
    handleEnumeration: handleResults,
    pageSignals
  });
};