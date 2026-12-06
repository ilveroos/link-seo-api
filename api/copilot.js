const COPY = {
  pt: {
    header: 'AegisCrypt AI Copilot [PT-BR]',
    fix: 'Diagnóstico: confira parâmetros obrigatórios, formato da URL (https://) e headers X-RapidAPI-Key / X-RapidAPI-Host.',
    javaNote: 'Dica Java: utilize HttpClient (Java 11+) e valide assinatura HMAC/Ed25519 antes de confiar em payloads externos.'
  },
  en: {
    header: 'AegisCrypt AI Copilot [EN-US]',
    fix: 'Diagnosis: verify required parameters, valid https:// URL format, and X-RapidAPI-Key / X-RapidAPI-Host headers.',
    javaNote: 'Java tip: use HttpClient (Java 11+) and verify HMAC/Ed25519 signatures before trusting external payloads.'
  },
  es: {
    header: 'AegisCrypt AI Copilot [ES-ES]',
    fix: 'Diagnóstico: revisa parámetros obligatorios, formato https:// válido y cabeceras X-RapidAPI-Key / X-RapidAPI-Host.',
    javaNote: 'Consejo Java: usa HttpClient (Java 11+) y valida firmas HMAC/Ed25519 antes de confiar en datos externos.'
  }
};

function buildCodeSnippet(lang, endpoint, targetLang) {
  if (targetLang === 'java') {
    return `import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class IlveroClient {
  public static void main(String[] args) throws Exception {
    HttpClient client = HttpClient.newHttpClient();
    HttpRequest req = HttpRequest.newBuilder()
      .uri(URI.create("https://SEU-PROJETO.vercel.app${endpoint}?input=IlveroStudios"))
      .header("X-RapidAPI-Key", "SUA_CHAVE")
      .header("X-RapidAPI-Host", "SEU-HOST-RAPIDAPI")
      .GET()
      .build();
    HttpResponse<String> res = client.send(req, HttpResponse.BodyHandlers.ofString());
    System.out.println(res.body());
  }
}`;
  }

  return `const res = await fetch("https://SEU-PROJETO.vercel.app${endpoint}?input=IlveroStudios", {
  headers: {
    "X-RapidAPI-Key": "SUA_CHAVE",
    "X-RapidAPI-Host": "SEU-HOST-RAPIDAPI"
  }
});
console.log(await res.json());`;
}

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(200).end();
  const body = req.method === 'POST' && typeof req.body === 'object' && req.body !== null ? req.body : {};

  const lang = ['pt', 'en', 'es'].includes(String(req.query.lang || body.lang || 'pt').toLowerCase())
    ? String(req.query.lang || body.lang || 'pt').toLowerCase()
    : 'pt';
  const prompt = String(req.query.prompt || body.prompt || '').trim();
  const errorLog = String(req.query.error || body.error || '').trim();
  const endpoint = String(req.query.endpoint || body.endpoint || '/api/crypto').trim();
  const codeLang = String(req.query.codeLang || body.codeLang || 'js').toLowerCase();

  if (process.env.OLLAMA_URL) {
    try {
      const r = await fetch(`${process.env.OLLAMA_URL.replace(/\/$/, '')}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: process.env.OLLAMA_MODEL || 'llama3.2',
          stream: false,
          prompt: `Respond in ${lang}. Cybersecurity & API Copilot. Prompt: ${prompt}. Error: ${errorLog}. Endpoint: ${endpoint}`
        })
      });
      if (r.ok) {
        const j = await r.json();
        return res.status(200).json({
          provider: 'Ilvero Studios',
          engine: 'AegisCrypt AI Copilot (Ollama)',
          language: lang,
          analysis: j.response,
          snippet: buildCodeSnippet(lang, endpoint, codeLang)
        });
      }
    } catch { }
  }

  const c = COPY[lang];
  const analysis = [
    c.header,
    errorLog ? `${c.fix} | Log: ${errorLog}` : c.fix,
    c.javaNote,
    prompt ? `Query: ${prompt}` : null
  ].filter(Boolean).join(' — ');

  return res.status(200).json({
    provider: 'Ilvero Studios',
    engine: 'AegisCrypt AI Copilot v4.5',
    language: lang,
    analysis,
    snippet: buildCodeSnippet(lang, endpoint, codeLang)
  });
};