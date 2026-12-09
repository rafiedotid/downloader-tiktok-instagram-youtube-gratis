const { getViaCobalt } = require('./cobalt');

// Instagram — BETA/eksperimental, lewat cobalt (lihat cobalt.js).
// Catatan: Instagram sering membatasi konten; postingan privat tidak bisa diambil.

const HOSTS = ['instagram.com', 'www.instagram.com'];

function match(u) {
  if (!HOSTS.includes(u.hostname)) return false;
  return /^\/(p|reel|reels|tv)\//.test(u.pathname);
}

async function getMedia(url) {
  return getViaCobalt(url, 'Instagram');
}

module.exports = { match, getMedia };
