module.exports = async (req, res) => {
  const { url } = req.query;

  if (!url) {
    return res.status(400).json({ error: 'Parâmetro "url" é obrigatório.' });
  }

  const start = Date.now();
  try {
    const response = await fetch(url, { redirect: 'follow' });
    const responseTimeMs = Date.now() - start;

    return res.status(200).json({
      url,
      finalUrl: response.url,
      redirected: response.redirected,
      status: response.status,
      ok: response.ok,
      responseTimeMs
    });
  } catch (error) {
    return res.status(500).json({ url, ok: false, error: error.message });
  }
};