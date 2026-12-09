const { spawn } = require('child_process');

// Mesin utama: yt-dlp (github.com/yt-dlp/yt-dlp) dijalankan sebagai biner
// lewat spawn dengan argumen array — tidak pernah lewat string shell,
// jadi URL dari pengguna tidak bisa jadi command injection.
// Path biner dari env YTDLP_PATH (bawaan "yt-dlp" dari PATH).
// File cookies opsional dari env YTDLP_COOKIES (format Netscape cookies.txt),
// terutama untuk Instagram yang sebagian kontennya butuh sesi login.
const BIN = process.env.YTDLP_PATH || 'yt-dlp';
const TIMEOUT_MS = 30_000;

function runYtdlp(url) {
  return new Promise((resolve, reject) => {
    const args = ['-J', '--no-warnings', '--no-playlist', '--socket-timeout', '15'];
    if (process.env.YTDLP_COOKIES) args.push('--cookies', process.env.YTDLP_COOKIES);
    args.push(url);

    const child = spawn(BIN, args);
    let out = '';
    let err = '';
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error('yt-dlp terlalu lama merespons (timeout 30 detik).'));
    }, TIMEOUT_MS);

    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('error', (e) => {
      clearTimeout(timer);
      reject(new Error(`yt-dlp tidak bisa dijalankan (${e.code || e.message}). Pastikan biner yt-dlp terpasang.`));
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        const line = err
          .split('\n')
          .map((l) => l.trim())
          .filter((l) => l.startsWith('ERROR'))
          .pop();
        // Pesan yt-dlp bisa sangat panjang — potong agar rapi dibaca pengguna.
        const msg = line ? line.replace(/^ERROR:\s*/, '').slice(0, 220) : '';
        reject(new Error(msg || 'yt-dlp gagal mengambil konten.'));
        return;
      }
      try {
        resolve(JSON.parse(out));
      } catch {
        reject(new Error('Respons yt-dlp tidak bisa dibaca.'));
      }
    });
  });
}

function qualityLabel(f) {
  const res = f.height ? `${f.height}p` : f.abr ? `${Math.round(f.abr)}kbps` : '';
  return [res, f.ext ? f.ext.toUpperCase() : ''].filter(Boolean).join(' · ') || 'Standar';
}

// Petakan satu entri yt-dlp (video/foto) ke daftar media format respons API.
function mapEntry(entry) {
  const media = [];
  const formats = (entry.formats || []).filter(
    (f) => f.url && f.protocol !== 'mhtml' && !(f.format_note || '').includes('storyboard')
  );

  // Video progresif (video+audio dalam satu file) — yang paling gampang diunduh.
  const progressive = formats
    .filter((f) => f.vcodec && f.vcodec !== 'none' && f.acodec && f.acodec !== 'none')
    .sort((a, b) => (b.height || 0) - (a.height || 0));
  const seenHeight = new Set();
  for (const f of progressive) {
    if (seenHeight.has(f.height)) continue;
    seenHeight.add(f.height);
    media.push({ type: 'video', quality: qualityLabel(f), url: f.url });
    if (media.length >= 3) break;
  }

  // Audio saja terbaik (mis. musik TikTok / audio YouTube).
  const audioOnly = formats
    .filter((f) => (!f.vcodec || f.vcodec === 'none') && f.acodec && f.acodec !== 'none')
    .sort((a, b) => (b.abr || 0) - (a.abr || 0))[0];
  if (audioOnly) media.push({ type: 'audio', quality: 'Audio · ' + qualityLabel(audioOnly), url: audioOnly.url });

  // Format tunggal di level atas (umum di TikTok/Instagram: satu file jadi).
  if (!media.length && entry.url) {
    const isImage = entry.ext === 'jpg' || entry.ext === 'png' || entry.ext === 'webp';
    media.push({ type: isImage ? 'image' : 'video', quality: qualityLabel(entry), url: entry.url });
  }
  return media;
}

async function getViaYtdlp(url, platformName) {
  let info;
  try {
    info = await runYtdlp(url);
  } catch (err) {
    throw new Error(`${platformName}: ${err.message}`);
  }

  // Carousel/multi-file (mis. slideshow Instagram) datang sebagai daftar entries.
  const entries = Array.isArray(info.entries) && info.entries.length ? info.entries : [info];
  const media = [];
  entries.forEach((entry, i) => {
    const items = mapEntry(entry);
    if (entries.length > 1) {
      items.forEach((m) => media.push({ ...m, quality: `${m.quality} · #${i + 1}` }));
    } else {
      media.push(...items);
    }
  });

  if (!media.length) {
    throw new Error(`${platformName}: tidak ada media yang bisa diunduh.`);
  }
  return {
    platform: platformName,
    title: info.title || entries[0].title || '',
    thumbnail: info.thumbnail || entries[0].thumbnail || '',
    media,
  };
}

module.exports = { getViaYtdlp };
