// Fetch JSON dengan timeout 10 detik — dipakai semua modul platform.
async function fetchJson(url, options = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10_000);
  try {
    const res = await fetch(url, {
      ...options,
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'downloader-all-in-one/1.0 (+https://github.com/rafiedotid)',
        ...(options.headers || {}),
      },
    });
    if (!res.ok) throw new Error(`Sumber merespons HTTP ${res.status}.`);
    return await res.json();
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Sumber terlalu lama merespons (timeout 10 detik).');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { fetchJson };
