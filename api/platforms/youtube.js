const { getViaCobalt } = require('./cobalt');

// YouTube — BETA/eksperimental, lewat cobalt (lihat cobalt.js).

const HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'];

function match(u) {
  if (u.hostname === 'youtu.be') return u.pathname.length > 1;
  if (!HOSTS.includes(u.hostname)) return false;
  return (
    u.pathname === '/watch' ||
    u.pathname.startsWith('/shorts/') ||
    u.pathname.startsWith('/live/')
  );
}

async function getMedia(url) {
  return getViaCobalt(url, 'YouTube');
}

module.exports = { match, getMedia };
