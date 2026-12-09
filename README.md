# Downloader All-in-One — Download TikTok, Instagram & YouTube Gratis Tanpa Watermark

Alat web gratis untuk **download video TikTok tanpa watermark**, foto slideshow TikTok dan musiknya (MP3), foto & reels **Instagram**, dan video **YouTube** — cukup tempel tautan, pilih kualitas, unduh. Tanpa daftar, tanpa aplikasi tambahan. Ekstraksinya dikerjakan sendiri oleh **[yt-dlp](https://github.com/yt-dlp/yt-dlp)** yang di-host di server kita — **tanpa bergantung pada kuota API pihak ketiga**. Dibangun ringan dengan **Node.js + Express** untuk API dan **HTML/CSS/JavaScript vanilla** untuk web-nya (sekaligus PWA), tanpa framework berat.

## Fitur

- **TikTok** (mesin utama yt-dlp; fallback API publik [tikwm.com](https://tikwm.com) bila yt-dlp gagal):
  - Video **tanpa watermark**, foto slideshow, dan musik video sebagai **MP3**
  - Mendukung tautan pendek `vt.tiktok.com` / `vm.tiktok.com`
- **YouTube** (yt-dlp): video, Shorts, dan Live — pilihan kualitas progresif terbaik plus audio saja
- **Instagram** (yt-dlp): foto, reels, dan carousel dari akun publik.
  Sebagian konten Instagram hanya bisa diambil bila server memakai **cookies akun login** — lihat bagian *Mesin unduhan* di bawah
- **Web (PWA)**: bisa dipasang di layar utama HP, mode gelap mengikuti sistem,
  tombol **Tempel** dari clipboard, deteksi platform otomatis saat mengetik,
  dan **riwayat pengambilan terakhir** yang hanya tersimpan di browser pengguna (localStorage)
- **API**: validasi URL ketat per platform (anti SSRF — hanya domain platform yang diteruskan),
  yt-dlp dijalankan dengan argumen array (anti command injection), error JSON yang konsisten,
  timeout ekstraksi 30 detik, dan rate limit 30 request/menit/IP

## Cara menjalankan lokal

Butuh Node.js ≥ 18 dan biner **yt-dlp** (unduh sekali lewat skrip, atau pasang yt-dlp global di sistem).

### 1. API

```bash
cd api
./install-ytdlp.sh   # unduh biner yt-dlp resmi ke api/bin/ (Linux)
npm install
YTDLP_PATH=./bin/yt-dlp npm start   # jalan di http://localhost:3000
```

Bila yt-dlp sudah terpasang global (`yt-dlp` ada di PATH), cukup `npm start` saja.

Cek:

```bash
curl http://localhost:3000/api/health
# {"status":"ok"}

curl -X POST http://localhost:3000/api/download \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.tiktok.com/@pengguna/video/1234567890"}'
```

Respons sukses:

```json
{
  "platform": "TikTok",
  "title": "Judul konten…",
  "thumbnail": "https://…/cover.jpeg",
  "media": [
    { "type": "video", "quality": "720p · MP4", "url": "https://…" },
    { "type": "audio", "quality": "Audio · MP3", "url": "https://…" }
  ]
}
```

Error selalu berbentuk `{ "error": "pesan yang jelas" }` dengan status HTTP yang sesuai
(400 URL tidak valid/tidak didukung, 429 kena rate limit, 502 sumber gagal).

### 2. Web

Folder `web/` isinya statis murni — buka `web/index.html` lewat server statis apa pun, contoh:

```bash
npx serve web        # atau: python3 -m http.server -d web 8080
```

Secara bawaan web memanggil API di `http://localhost:3000`. Untuk produksi, ubah satu
konstanta `API_BASE` di baris teratas `web/app.js` ke alamat API yang sudah di-deploy.

## Cara deploy

- **API → Render**: repo ini menyertakan **`render.yaml`** (Blueprint) — buat Blueprint
  dari repo ini, atau buat Web Service manual dari folder `api/` dengan build command
  `./install-ytdlp.sh && npm install`, start command `npm start`, dan env
  `YTDLP_PATH=./bin/yt-dlp`. Port dibaca dari environment variable `PORT` secara otomatis.
  Skrip `install-ytdlp.sh` mengunduh biner yt-dlp standalone resmi dari
  [GitHub releases yt-dlp/yt-dlp](https://github.com/yt-dlp/yt-dlp/releases) saat build.
- **Alternatif Docker** (VPS/PaaS lain): buat image dari Node 18+ lalu pasang yt-dlp di
  dalamnya — intinya dua baris ini di `Dockerfile` Anda:
  ```dockerfile
  RUN curl -L -o /usr/local/bin/yt-dlp https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux \
      && chmod +x /usr/local/bin/yt-dlp
  ENV YTDLP_PATH=/usr/local/bin/yt-dlp
  ```
- **Web → Vercel / Netlify / GitHub Pages**: deploy folder `web/` sebagai situs statis,
  lalu ubah `API_BASE` di `web/app.js` ke URL API produksi dan deploy ulang web-nya.

## Struktur folder

```
downloader-all-in-one/
├── render.yaml             # Blueprint Render untuk API
├── api/
│   ├── index.js            # Server Express: /api/health, /api/download, rate limit
│   ├── install-ytdlp.sh    # Unduh biner yt-dlp resmi ke api/bin/ saat build
│   ├── package.json
│   └── platforms/
│       ├── ytdlp.js        # Mesin utama: jalankan yt-dlp, petakan hasilnya
│       ├── tiktok.js       # TikTok: yt-dlp, fallback tikwm
│       ├── youtube.js      # YouTube: yt-dlp
│       ├── instagram.js    # Instagram: yt-dlp
│       └── http.js         # fetch JSON + timeout 10 detik (untuk fallback tikwm)
└── web/
    ├── index.html          # Satu halaman, SEO + JSON-LD
    ├── style.css           # Gaya editorial: hairline, satu aksen, tanpa gradient
    ├── app.js              # Logika UI vanilla JS (±8 KB)
    ├── manifest.webmanifest
    ├── sw.js               # Service worker: cache file statis saja
    └── icon.svg
```

## Konfigurasi (environment variable)

| Nama | Bawaan | Keterangan |
| --- | --- | --- |
| `PORT` | `3000` | Port server API (diisi otomatis oleh Render) |
| `YTDLP_PATH` | `yt-dlp` | Path biner yt-dlp (di Render: `./bin/yt-dlp`) |
| `YTDLP_COOKIES` | — | Path file cookies (format Netscape `cookies.txt`) untuk konten yang butuh sesi login — terutama Instagram, kadang juga YouTube. Opsional |

## Mesin unduhan

Sebelum implementasi dikunci, repo-repo downloader yang masih aktif dicek satu per satu
(aktivitas per 9 Desember 2026):

| Repo | Bintang | Aktivitas terakhir | Keputusan |
| --- | ---: | --- | --- |
| [yt-dlp/yt-dlp](https://github.com/yt-dlp/yt-dlp) | ±214 ribu | Rilis **2026.12.06** (6 Des 2026), commit 8 Des 2026 | **Dipakai — mesin utama semua platform** |
| [mikf/gallery-dl](https://github.com/mikf/gallery-dl) | ±21 ribu | Rilis v1.32.22, 4 Des 2026 | Aktif, tapi engine kedua = kompleksitas tambahan; yt-dlp sudah mencakup platform yang sama |
| [imputnet/cobalt](https://github.com/imputnet/cobalt) | ±48 ribu | Commit terakhir 6 Apr 2026; instans publiknya kini menolak request tanpa autentikasi | **Ditinggalkan** (dulu dipakai di proyek ini) |
| [instaloader/instaloader](https://github.com/instaloader/instaloader) | ±14 ribu | Rilis v4.16.1, 29 Nov 2026 | Aktif, tapi khusus Instagram dan mayoritas konten kini butuh login — tidak lebih baik dari yt-dlp |
| [davidteather/TikTok-Api](https://github.com/davidteather/TikTok-Api) | ±6,8 ribu | Rilis v7.3.6, 28 Nov 2026 | Aktif, tapi API scraping berat (butuh sesi/token browser) — tidak realistis untuk API Node ringan; fallback tikwm yang sudah ada lebih sederhana |

**Kesimpulan:** satu engine — **yt-dlp** — untuk YouTube, TikTok, dan Instagram, plus
fallback tikwm khusus TikTok yang sudah teruji. yt-dlp adalah proyek downloader open-source
terbesar dan paling aktif (rilis baru hampir tiap minggu), berjalan sebagai satu biner
standalone, dan tidak memakai kuota layanan pihak ketiga mana pun.

### Hasil uji nyata (9 Des 2026, dari lingkungan pengembangan ini)

- **TikTok — ✅ berfungsi end-to-end.** URL publik diuji lewat API lokal: judul, thumbnail,
  video (sampai 1280p MP4), dan audio berhasil dipetakan dari keluaran yt-dlp.
- **Instagram — ⚠️ butuh cookies untuk sebagian besar konten.** Dua URL reel publik nyata
  diuji tanpa cookies: Instagram menjawab *"sent an empty media response"* / konten dibatasi
  audiens — perilaku standar Instagram terhadap request tanpa sesi login dari IP server.
  Modul sudah mendukung cookies: ekspor `cookies.txt` dari browser yang login ke Instagram,
  lalu set env `YTDLP_COOKIES` ke path file itu.
- **YouTube — ⚠️ terhalang bot-check dari IP pusat data.** Dari lingkungan uji ini, YouTube
  menjawab *"Sign in to confirm you're not a bot"* — YouTube memang agresif memblokir IP
  server/pusat data tanpa cookies. Penanganannya sama: set `YTDLP_COOKIES` dengan cookies
  akun YouTube. (Di lingkungan uji ini ada pula proxy TLS internal yang membuat verifikasi
  sertifikat biner standalone gagal — kendala khusus lingkungan uji, bukan di server deploy.)

Ketiga platform memakai jalur kode yang sama (`platforms/ytdlp.js`); yang membedakan hasil
di atas murni kebijakan anti-bot tiap platform terhadap IP tanpa sesi login, bukan perbedaan
implementasi.

## Disclaimer

Alat ini hanya mengambil media dari konten yang bersifat publik memakai yt-dlp yang
di-host sendiri. **Unduh hanya konten yang Anda miliki atau yang diizinkan pemiliknya.**
Hak cipta atas setiap konten tetap milik kreatornya, dan penggunaan hasil unduhan
sepenuhnya menjadi tanggung jawab pengguna.

## Lisensi

Bebas dipakai dan dimodifikasi untuk keperluan pribadi.
