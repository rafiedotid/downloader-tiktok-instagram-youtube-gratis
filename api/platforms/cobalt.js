const { fetchJson } = require('./http');

// cobalt (github.com/imputnet/cobalt) — API publik open-source untuk mengambil
// media dari YouTube & Instagram. Status modul pemakai: BETA/eksperimental.
// Instans publik bisa lambat, berubah, atau kena limit — alamatnya bisa diganti
// lewat environment variable COBALT_API_URL (mis. instans cobalt yang di-host sendiri).
const BASE = (process.env.COBALT_API_URL || 'https://api.cobalt.tools').replace(/\/$/, '');

async function getViaCobalt(url, platformName) {
  let json;
  try {
    json = await fetchJson(BASE, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
  } catch (err) {
    // Instans publik api.cobalt.tools saat ini menolak request tanpa autentikasi
    // (HTTP 400, error.api.auth.jwt.missing) — pesan dibuat jelas untuk pengguna.
    if (/HTTP 400/.test(err.message)) {
      throw new Error(
        `${platformName} (beta): instans cobalt publik sedang tidak menerima request tanpa autentikasi. ` +
          'Arahkan env COBALT_API_URL ke instans cobalt sendiri untuk mengaktifkan platform ini.'
      );
    }
    throw new Error(`${platformName} (beta): ${err.message}`);
  }

  if (json.status === 'error') {
    throw new Error(
      `${platformName} (beta): sumber menolak permintaan (${json.error?.code || 'error'}).`
    );
  }

  const media = [];
  let thumbnail = '';

  if (json.status === 'picker' && Array.isArray(json.picker)) {
    json.picker.forEach((item, i) => {
      if (!item.url) return;
      if (item.type === 'photo') {
        media.push({ type: 'image', quality: `Foto ${i + 1}`, url: item.url });
      } else {
        media.push({ type: 'video', quality: 'Video', url: item.url });
      }
      if (!thumbnail && item.thumb) thumbnail = item.thumb;
    });
    if (json.audio) media.push({ type: 'audio', quality: 'Audio (MP3)', url: json.audio });
  } else if (json.url) {
    const isAudio = json.type === 'audio';
    media.push({
      type: isAudio ? 'audio' : 'video',
      quality: isAudio ? 'Audio (MP3)' : 'Video',
      url: json.url,
    });
  }

  if (!media.length) {
    throw new Error(`${platformName} (beta): tidak ada media yang bisa diunduh.`);
  }
  return { platform: platformName, title: json.filename || '', thumbnail, media };
}

module.exports = { getViaCobalt };
