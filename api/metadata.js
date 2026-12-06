const cheerio = require('cheerio');

module.exports = async (req, res) => {
  const { url } = req.query;

  if (!url) {
    return res.status(400).json({
      provider: 'Ilvero Studios API',
      error: 'Parâmetro "url" é obrigatório. Ex: ?url=https://github.com'
    });
  }

  const start = Date.now();

  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; IlveroWebPulseBot/2.0)' }
    });
    const html = await response.text();
    const $ = cheerio.load(html);

    const title = $('title').text().trim() || $('meta[property="og:title"]').attr('content') || '';
    const description = $('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || '';
    const image = $('meta[property="og:image"]').attr('content') || '';
    const siteName = $('meta[property="og:site_name"]').attr('content') || '';
    const canonical = $('link[rel="canonical"]').attr('href') || '';
    const h1Count = $('h1').length;
    const linksCount = $('a').length;
    const imagesCount = $('img').length;

    // Cálculo simples de Score SEO (0 a 100)
    let seoScore = 0;
    if (title.length >= 10 && title.length <= 70) seoScore += 30;
    else if (title.length > 0) seoScore += 15;
    if (description.length >= 50 && description.length <= 165) seoScore += 30;
    else if (description.length > 0) seoScore += 15;
    if (image) seoScore += 20;
    if (h1Count === 1) seoScore += 10;
    if (canonical) seoScore += 10;

    return res.status(200).json({
      provider: 'Ilvero Studios',
      engine: 'Ilvero WebPulse v2.0',
      latencyMs: Date.now() - start,
      target: url,
      httpStatus: response.status,
      seoScore,
      metadata: {
        title,
        description,
        image,
        siteName,
        canonical
      },
      metrics: {
        h1Count,
        linksCount,
        imagesCount
      }
    });
  } catch (error) {
    return res.status(500).json({
      provider: 'Ilvero Studios',
      error: 'Falha ao rastrear a URL informada.',
      details: error.message
    });
  }
};