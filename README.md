# Downloader All-in-One — Download TikTok, Instagram & YouTube Gratis Tanpa Watermark

Alat web gratis untuk **download video TikTok tanpa watermark**, foto slideshow TikTok dan musiknya (MP3), foto & reels **Instagram**, dan video **YouTube** — cukup tempel tautan, pilih kualitas, unduh. Tanpa daftar, tanpa aplikasi tambahan. Dibangun ringan dengan **Node.js + Express** untuk API dan **HTML/CSS/JavaScript vanilla** untuk web-nya (sekaligus PWA), tanpa framework berat.

> Status platform: **TikTok aktif penuh**. **YouTube & Instagram masih beta/eksperimental** — baca catatan di bawah sebelum kecewa.

## Fitur

- **TikTok** (via API publik [tikwm.com](https://tikwm.com), tanpa API key):
  - Video **tanpa watermark**, versi **HD** bila tersedia, dan versi dengan watermark
  - Postingan foto (slideshow) — semua foto bisa diunduh satu per satu
  - Musik video sebagai **MP3**
  - Mendukung tautan pendek `vt.tiktok.com` / `vm.tiktok.com`
- **YouTube** *(beta)*: video, Shorts, dan Live lewat API publik cobalt
- **Instagram** *(beta)*: foto dan reels dari akun publik lewat API publik cobalt
- **Web (PWA)**: bisa dipasang di layar utama HP, mode gelap mengikuti sistem,
  tombol **Tempel** dari clipboard, deteksi platform otomatis saat mengetik,
  dan **riwayat pengambilan terakhir** yang hanya tersimpan di browser pengguna (localStorage)
- **API**: validasi URL ketat per platform (anti SSRF — hanya domain platform yang diteruskan),
  error JSON yang konsisten, timeout sumber 10 detik, dan rate limit 30 request/menit/IP

## Cara menjalankan lokal

Butuh Node.js ≥ 18.

### 1. API

```bash
cd api
npm install
npm start          # jalan di http://localhost:3000
```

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
    { "type": "video", "quality": "HD · Tanpa Watermark", "url": "https://…" },
    { "type": "video", "quality": "Tanpa Watermark", "url": "https://…" },
    { "type": "audio", "quality": "Musik (MP3)", "url": "https://…" }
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

- **API → Render** (atau PaaS Node sejenis): buat Web Service dari folder `api/`,
  build command `npm install`, start command `npm start`. Port dibaca dari
  environment variable `PORT` secara otomatis.
- **Web → Vercel / Netlify / GitHub Pages**: deploy folder `web/` sebagai situs statis,
  lalu ubah `API_BASE` di `web/app.js` ke URL API produksi dan deploy ulang web-nya.

## Struktur folder

```
downloader-all-in-one/
├── api/
│   ├── index.js            # Server Express: /api/health, /api/download, rate limit
│   ├── package.json
│   └── platforms/
│       ├── tiktok.js       # TikTok via tikwm.com (aktif)
│       ├── youtube.js      # YouTube via cobalt (beta)
│       ├── instagram.js    # Instagram via cobalt (beta)
│       ├── cobalt.js       # Helper bersama untuk modul beta
│       └── http.js         # fetch JSON + timeout 10 detik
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
| `COBALT_API_URL` | `https://api.cobalt.tools` | Alamat instans cobalt untuk modul beta YouTube & Instagram |

## Catatan beta: YouTube & Instagram

Kedua platform diambil lewat [cobalt](https://github.com/imputnet/cobalt), API publik
open-source yang memang umum dipakai untuk keperluan ini. Namun saat proyek ini dibuat,
instans publik `api.cobalt.tools` **menolak request tanpa autentikasi**
(`error.api.auth.jwt.missing`), jadi YouTube & Instagram **tidak langsung berfungsi**
memakai instans publik tersebut. Modulnya sudah jadi dan mengikuti pola yang sama
seperti TikTok — untuk mengaktifkannya, jalankan instans cobalt sendiri (proyeknya
open-source) lalu arahkan `COBALT_API_URL` ke instans itu. API akan menjawab dengan
pesan error yang menjelaskan hal ini bila instans publik menolak permintaan.

TikTok tidak terpengaruh: modulnya memakai tikwm.com dan sudah teruji end-to-end.

## Disclaimer

Alat ini hanya mengambil media dari konten yang bersifat publik lewat API pihak ketiga;
ketersediaannya bergantung pada layanan tersebut. **Unduh hanya konten yang Anda miliki
atau yang diizinkan pemiliknya.** Hak cipta atas setiap konten tetap milik kreatornya,
dan penggunaan hasil unduhan sepenuhnya menjadi tanggung jawab pengguna.

## Lisensi

Bebas dipakai dan dimodifikasi untuk keperluan pribadi.
