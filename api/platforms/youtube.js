const { getViaYtdlp } = require('./ytdlp');

// YouTube — ditenagai yt-dlp yang di-host sendiri (lihat ytdlp.js).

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
  return getViaYtdlp(url, 'YouTube');
}

module.exports = { match, getMedia };
