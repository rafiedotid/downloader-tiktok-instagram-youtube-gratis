const { getViaYtdlp } = require('./ytdlp');

// Instagram — ditenagai yt-dlp yang di-host sendiri (lihat ytdlp.js).
// Catatan: sebagian konten Instagram hanya bisa diambil bila server memakai
// cookies akun login (env YTDLP_COOKIES); postingan privat tidak bisa diambil.

const HOSTS = ['instagram.com', 'www.instagram.com'];

function match(u) {
  if (!HOSTS.includes(u.hostname)) return false;
  return /^\/(p|reel|reels|tv)\//.test(u.pathname);
}

async function getMedia(url) {
  return getViaYtdlp(url, 'Instagram');
}

module.exports = { match, getMedia };
