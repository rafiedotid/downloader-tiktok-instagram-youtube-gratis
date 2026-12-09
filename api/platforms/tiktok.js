const { fetchJson } = require('./http');
const { getViaYtdlp } = require('./ytdlp');

// TikTok: jalur utama yt-dlp (di-host sendiri, tanpa kuota pihak ketiga).
// Bila yt-dlp gagal, fallback ke API publik tikwm.com (tanpa API key) —
// respons tikwm: { code: 0, data: { title, cover, play, wmplay, hdplay, music, images } }

const PAGE_HOSTS = ['tiktok.com', 'www.tiktok.com', 'm.tiktok.com'];
const SHORT_HOSTS = ['vt.tiktok.com', 'vm.tiktok.com'];

function match(u) {
  if (SHORT_HOSTS.includes(u.hostname)) return true;
  if (!PAGE_HOSTS.includes(u.hostname)) return false;
  return u.pathname.includes('/video/') || u.pathname.includes('/photo/');
}

async function getViaTikwm(url) {
  const api = 'https://www.tikwm.com/api/?url=' + encodeURIComponent(url) + '&hd=1';
  const json = await fetchJson(api);
  if (json.code !== 0 || !json.data) {
    throw new Error('TikTok: ' + (json.msg || 'konten tidak ditemukan.'));
  }
  const d = json.data;
  const media = [];

  if (Array.isArray(d.images) && d.images.length) {
    // Postingan foto (slideshow)
    d.images.forEach((img, i) =>
      media.push({ type: 'image', quality: `Foto ${i + 1}`, url: img })
    );
  } else {
    if (d.hdplay) media.push({ type: 'video', quality: 'HD · Tanpa Watermark', url: d.hdplay });
    if (d.play) media.push({ type: 'video', quality: 'Tanpa Watermark', url: d.play });
    if (d.wmplay) media.push({ type: 'video', quality: 'Dengan Watermark', url: d.wmplay });
  }
  if (d.music) media.push({ type: 'audio', quality: 'Musik (MP3)', url: d.music });

  if (!media.length) throw new Error('TikTok: tidak ada media yang bisa diunduh.');
  return { platform: 'TikTok', title: d.title || '', thumbnail: d.cover || '', media };
}

async function getMedia(url) {
  try {
    return await getViaYtdlp(url, 'TikTok');
  } catch {
    return getViaTikwm(url);
  }
}

module.exports = { match, getMedia };
