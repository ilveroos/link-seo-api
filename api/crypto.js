const crypto = require('node:crypto');

function deriveKeyHkdf(keyMaterial, salt = 'ilvero-aegis-salt', info = 'aegis-v4.5-key') {
  return Buffer.from(
    crypto.hkdfSync('sha256', Buffer.from(String(keyMaterial)), Buffer.from(String(salt)), Buffer.from(String(info)), 32)
  );
}

function encryptAesGcm(plainText, keyMaterial) {
  const key = deriveKeyHkdf(keyMaterial);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plainText), 'utf8'), cipher.final()]);
  return {
    algorithm: 'aes-256-gcm + hkdf-sha256',
    ivHex: iv.toString('hex'),
    authTagHex: cipher.getAuthTag().toString('hex'),
    ciphertextBase64: encrypted.toString('base64')
  };
}

function decryptAesGcm({ ciphertextBase64, ivHex, authTagHex }, keyMaterial) {
  const key = deriveKeyHkdf(keyMaterial);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextBase64, 'base64')),
    decipher.final()
  ]).toString('utf8');
}

function signEd25519(message) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const signature = crypto.sign(null, Buffer.from(String(message), 'utf8'), privateKey);
  return {
    curve: 'Ed25519',
    publicKeyPem: publicKey.export({ type: 'spki', format: 'pem' }),
    signatureBase64: signature.toString('base64')
  };
}

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(200).end();

  const start = Date.now();
  const body = req.method === 'POST' && typeof req.body === 'object' && req.body !== null ? req.body : {};
  const action = String(req.query.action || body.action || 'suite').toLowerCase();
  const input = req.query.input ?? body.input ?? 'IlveroStudios_ZeroTrust_2026';
  const secretKey = req.query.key ?? body.key ?? 'ilvero-aegis-master-secret';

  try {
    if (action === 'encrypt') {
      return res.status(200).json({
        provider: 'Ilvero Studios',
        engine: 'Ilvero AegisCrypt v4.5',
        latencyMs: Date.now() - start,
        result: encryptAesGcm(input, secretKey)
      });
    }

    if (action === 'decrypt') {
      const ciphertextBase64 = req.query.ciphertext ?? body.ciphertext;
      const ivHex = req.query.iv ?? body.iv;
      const authTagHex = req.query.tag ?? body.authTag;
      if (!ciphertextBase64 || !ivHex || !authTagHex) {
        return res.status(400).json({ error: 'Provide ciphertext, iv, and authTag.' });
      }
      return res.status(200).json({
        provider: 'Ilvero Studios',
        engine: 'Ilvero AegisCrypt v4.5',
        latencyMs: Date.now() - start,
        result: { plainText: decryptAesGcm({ ciphertextBase64, ivHex, authTagHex }, secretKey) }
      });
    }

    if (action === 'sign') {
      return res.status(200).json({
        provider: 'Ilvero Studios',
        engine: 'Ilvero AegisCrypt v4.5',
        latencyMs: Date.now() - start,
        result: signEd25519(input)
      });
    }

    const sha256 = crypto.createHash('sha256').update(String(input)).digest('hex');
    const sha512 = crypto.createHash('sha512').update(String(input)).digest('hex');
    const hmacSha256 = crypto.createHmac('sha256', String(secretKey)).update(String(input)).digest('hex');

    return res.status(200).json({
      provider: 'Ilvero Studios',
      engine: 'Ilvero AegisCrypt v4.5',
      latencyMs: Date.now() - start,
      hashes: { sha256, sha512, hmacSha256 },
      ed25519: signEd25519(input),
      token: `ilv_aegis_${crypto.randomBytes(24).toString('hex')}`
    });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};