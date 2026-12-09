const express = require('express');
const cors = require('cors');
const tiktok = require('./platforms/tiktok');
const youtube = require('./platforms/youtube');
const instagram = require('./platforms/instagram');

const app = express();
const PORT = process.env.PORT || 3000;
const platforms = [tiktok, youtube, instagram];

app.use(cors());
app.use(express.json({ limit: '10kb' }));

// Rate limit sederhana in-memory: maks 30 request / menit / IP.
const hits = new Map();
function rateLimit(req, res, next) {
  const now = Date.now();
  const windowMs = 60_000;
  const list = (hits.get(req.ip) || []).filter((t) => now - t < windowMs);
  if (list.length >= 30) {
    return res
      .status(429)
      .json({ error: 'Terlalu banyak permintaan. Coba lagi dalam semenit.' });
  }
  list.push(now);
  hits.set(req.ip, list);
  next();
}

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.post('/api/download', rateLimit, async (req, res) => {
  const { url } = req.body || {};
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Body harus berisi { "url": "..." }.' });
  }

  let parsed;
  try {
    parsed = new URL(url.trim());
  } catch {
    return res.status(400).json({ error: 'URL tidak valid.' });
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return res.status(400).json({ error: 'URL harus diawali http:// atau https://.' });
  }

  // Hanya domain platform yang dikenal yang diteruskan ke sumber luar (anti SSRF).
  const platform = platforms.find((p) => p.match(parsed));
  if (!platform) {
    return res.status(400).json({
      error: 'URL tidak dikenali. Pakai tautan video/foto TikTok, YouTube, atau Instagram.',
    });
  }

  try {
    const result = await platform.getMedia(parsed.toString());
    res.json(result);
  } catch (err) {
    res.status(502).json({ error: err.message || 'Gagal mengambil media dari sumber.' });
  }
});

app.use((req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan.' }));

app.listen(PORT, () => console.log(`API Downloader jalan di port ${PORT}`));
