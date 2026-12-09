'use strict';

// ——— Konfigurasi ———
// Alamat API. Untuk produksi, ganti dengan URL API yang sudah di-deploy
// (mis. https://downloader-api.onrender.com).
const API_BASE = 'http://localhost:3000';

const HISTORY_KEY = 'unduh-history';
const HISTORY_MAX = 8;

const form = document.getElementById('form');
const input = document.getElementById('url');
const pasteBtn = document.getElementById('pasteBtn');
const detectEl = document.getElementById('detect');
const errorEl = document.getElementById('error');
const submitBtn = document.getElementById('submitBtn');
const submitLabel = document.getElementById('submitLabel');
const spinner = document.getElementById('spinner');
const resultEl = document.getElementById('result');
const historySection = document.getElementById('history');
const historyList = document.getElementById('historyList');
const clearHistoryBtn = document.getElementById('clearHistory');

// ——— Deteksi platform (cerminan validasi di API) ———
function detectPlatform(raw) {
  let u;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  const h = u.hostname;
  const p = u.pathname;
  if (h === 'vt.tiktok.com' || h === 'vm.tiktok.com') return 'TikTok';
  if (['tiktok.com', 'www.tiktok.com', 'm.tiktok.com'].includes(h) &&
      (p.includes('/video/') || p.includes('/photo/'))) return 'TikTok';
  if (h === 'youtu.be' && p.length > 1) return 'YouTube';
  if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(h) &&
      (p === '/watch' || p.startsWith('/shorts/') || p.startsWith('/live/'))) return 'YouTube';
  if (['instagram.com', 'www.instagram.com'].includes(h) && /^\/(p|reel|reels|tv)\//.test(p)) return 'Instagram';
  return null;
}

input.addEventListener('input', () => {
  hideError();
  const raw = input.value;
  if (!raw.trim()) {
    detectEl.textContent = '';
    return;
  }
  const platform = detectPlatform(raw);
  detectEl.textContent = '';
  if (platform) {
    const strong = document.createElement('strong');
    strong.textContent = platform;
    detectEl.append(strong, document.createTextNode(' terdeteksi — siap diambil.'));
  } else {
    detectEl.textContent = 'Tautan belum dikenali. Pakai tautan video/foto TikTok, YouTube, atau Instagram.';
  }
});

// ——— Tombol Tempel ———
if (!navigator.clipboard || !navigator.clipboard.readText) {
  pasteBtn.hidden = true;
}
pasteBtn.addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    if (text) {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      input.focus();
    }
  } catch {
    showError('Izin membaca clipboard ditolak. Tempel manual dengan Ctrl+V / tekan-lama.');
  }
});

// ——— Status UI ———
function showError(msg) {
  errorEl.textContent = msg;
  errorEl.hidden = false;
}
function hideError() {
  errorEl.hidden = true;
  errorEl.textContent = '';
}
function setLoading(on) {
  submitBtn.disabled = on;
  spinner.hidden = !on;
  submitLabel.textContent = on ? 'Mengambil…' : 'Ambil Media';
}

// ——— Render hasil (semua teks lewat textContent: aman dari XSS) ———
const TYPE_LABEL = { video: 'Video', image: 'Foto', audio: 'Audio' };

function renderResult(data) {
  resultEl.textContent = '';

  const head = document.createElement('div');
  head.className = 'result-head';

  if (data.thumbnail) {
    const img = document.createElement('img');
    img.className = 'result-thumb';
    img.src = data.thumbnail;
    img.alt = 'Thumbnail konten';
    img.width = 96;
    img.height = 128;
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    head.appendChild(img);
  }

  const meta = document.createElement('div');
  meta.className = 'result-meta';
  const platformEl = document.createElement('p');
  platformEl.className = 'result-platform';
  platformEl.textContent = data.platform;
  const titleEl = document.createElement('p');
  titleEl.className = 'result-title';
  titleEl.textContent = data.title || '(tanpa judul)';
  meta.append(platformEl, titleEl);
  head.appendChild(meta);

  const list = document.createElement('ul');
  list.className = 'media-list';
  for (const m of data.media) {
    const li = document.createElement('li');
    li.className = 'media-row';

    const info = document.createElement('div');
    info.className = 'media-info';
    const typeEl = document.createElement('span');
    typeEl.className = 'media-type';
    typeEl.textContent = TYPE_LABEL[m.type] || m.type;
    const qualityEl = document.createElement('span');
    qualityEl.className = 'media-quality';
    qualityEl.textContent = m.quality;
    info.append(typeEl, qualityEl);

    const a = document.createElement('a');
    a.className = 'btn-dl';
    a.href = m.url;
    a.textContent = 'Unduh';
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('download', '');

    li.append(info, a);
    list.appendChild(li);
  }

  resultEl.append(head, list);
  resultEl.hidden = false;
  resultEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ——— Riwayat (localStorage, hanya di browser pengguna) ———
function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch {
    return [];
  }
}
function saveHistory(list) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
  } catch {
    /* penyimpanan penuh/diblokir — abaikan */
  }
}
function addHistory(entry) {
  const list = loadHistory().filter((e) => e.url !== entry.url);
  list.unshift(entry);
  saveHistory(list.slice(0, HISTORY_MAX));
  renderHistory();
}
function renderHistory() {
  const list = loadHistory();
  historyList.textContent = '';
  historySection.hidden = list.length === 0;
  for (const e of list) {
    const li = document.createElement('li');
    li.className = 'row';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'row-open';
    const title = document.createElement('span');
    title.className = 'history-title';
    title.textContent = e.title || '(tanpa judul)';
    const urlEl = document.createElement('span');
    urlEl.className = 'history-url';
    urlEl.textContent = `${e.platform} · ${e.url}`;
    btn.append(title, urlEl);
    btn.addEventListener('click', () => {
      input.value = e.url;
      input.dispatchEvent(new Event('input'));
      form.requestSubmit();
    });
    const badge = document.createElement('span');
    badge.className = 'row-status ' + (e.platform === 'TikTok' ? 'ok' : 'beta');
    badge.textContent = e.platform;
    li.append(btn, badge);
    historyList.appendChild(li);
  }
}
clearHistoryBtn.addEventListener('click', () => {
  saveHistory([]);
  renderHistory();
});

// ——— Ambil media ———
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideError();

  const url = input.value.trim();
  if (!url) {
    showError('Tempel dulu tautannya.');
    input.focus();
    return;
  }
  if (!detectPlatform(url)) {
    showError('Tautan tidak dikenali. Pakai tautan video/foto TikTok, YouTube, atau Instagram.');
    input.focus();
    return;
  }

  setLoading(true);
  resultEl.hidden = true;
  try {
    const res = await fetch(API_BASE + '/api/download', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error((data && data.error) || `Server merespons ${res.status}.`);
    }
    renderResult(data);
    addHistory({ url, platform: data.platform, title: data.title });
  } catch (err) {
    showError(
      err instanceof TypeError
        ? 'Tidak bisa menghubungi API. Pastikan API berjalan di ' + API_BASE + '.'
        : err.message
    );
  } finally {
    setLoading(false);
  }
});

// ——— PWA ———
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

renderHistory();
