(function () {
  const scriptTag = document.currentScript;
  if (!scriptTag) return;

  const siteId = scriptTag.getAttribute('data-site-id') || 'default-site';
  const publicKey = scriptTag.getAttribute('data-key') || '';
  const target = scriptTag.getAttribute('data-target') || window.location.origin;
  const origin = new URL(scriptTag.src).origin;

  window.IlveroAegisBridge = {
    siteId,
    publicKey,
    target,
    async auditSelf() {
      const res = await fetch(`${origin}/api/audit?url=${encodeURIComponent(target)}`);
      return res.json();
    },
    async probeDns() {
      const res = await fetch(`${origin}/api/dns-tls-probe?domain=${encodeURIComponent(new URL(target).hostname)}`);
      return res.json();
    },
    async askCopilot(prompt, lang = 'pt') {
      const res = await fetch(`${origin}/api/copilot?prompt=${encodeURIComponent(prompt)}&lang=${encodeURIComponent(lang)}`);
      return res.json();
    }
  };

  window.dispatchEvent(new CustomEvent('ilvero:aegis-ready', { detail: window.IlveroAegisBridge }));
})();