# Portofolio — Erwiyono Yusuf

Situs portofolio video dengan panel admin mini. Frontend statis (bisa dibuka lewat
VS Code Live Server) + server Express opsional untuk mengelola konten tanpa mengedit
HTML.

```
index.html            Beranda (hero, showreel, FEATURED PROJECT dari JSON, layanan, kontak)
portfolio.html        Daftar karya: filter kategori + modal pemutar multi-sumber
contact.html          Form kontak (Formspree)
project_detail*.html  Pengalihan (redirect) ke portfolio.html?project=<slug>
admin/index.html      Panel admin: login, CRUD proyek, upload cover, urutan
css/modern.css        Lapisan modernisasi (navbar kaca, chip filter, kartu, modal, featured)
js/app.js             Render grid portfolio + modal detail + URL ?project=
js/featured.js        Render slide FEATURED PROJECT di beranda
js/player.js          Resolver YouTube / Vimeo / Instagram / file lokal + fallback
js/admin.js           Logika panel admin
js/glass-nav.js       State navbar kaca saat scroll
data/projects.json    Sumber data tunggal (dipakai frontend & admin)
image/                Cover, logo, aset gambar
server/server.js      API + static server (Express)
server/.env           Rahasia (TIDAK di-commit) — lihat server/.env.example
```

## 1. Menjalankan

### a. Pratinjau cepat — VS Code Live Server (tanpa Node)

1. Buka folder proyek di VS Code.
2. Klik kanan `index.html` → **Open with Live Server**.
3. Frontend membaca `data/projects.json` langsung (fallback otomatis bila `/api/projects`
   tidak tersedia).

Yang **tidak** bisa dilakukan di Live Server: login admin, simpan proyek, dan upload
cover — semuanya butuh server Express.

### b. Server lokal lengkap (admin + API)

```bash
npm install          # sekali saja
npm start            # http://localhost:3000
```

- Situs: <http://localhost:3000>
- Admin: <http://localhost:3000/admin/>

Ganti port: `PORT=8080 npm start` (PowerShell: `$env:PORT=8080; npm start`).

## 2. Konfigurasi admin (wajib, sekali)

1. Salin `server/.env.example` → `server/.env` (sudah ada; jangan di-commit).
2. Isi `server/.env`:

```ini
PORT=3000
ADMIN_USER=admin
ADMIN_PASS_HASH=$2a$10$...      # hash bcrypt, bukan password mentah
SESSION_SECRET=<minimal 32 karakter acak>
COOKIE_SECURE=false             # true hanya kalau situs sudah HTTPS
MAX_UPLOAD_BYTES=8388608        # 8 MB
```

3. Membuat hash password:

```bash
npm run hash -- "passwordRahasiaAnda"
```

Salin keluaran `$2a$10$...` ke `ADMIN_PASS_HASH`, lalu restart server.
Server **menolak jalan** bila hash atau `SESSION_SECRET` kosong/terlalu pendek —
ini pengaman agar tidak pernah ada kredensial default.

Membuat `SESSION_SECRET` acak:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## 3. Alur kerja di panel admin

- **Login** → sesi 4 jam, cookie `httpOnly` + `sameSite=strict`, rate limit 5 percobaan /
  15 menit per IP, token CSRF per sesi untuk setiap POST/PUT/DELETE.
- **+ Proyek Baru** → judul, kategori, klien, tahun, deskripsi, jenis sumber
  (YouTube/Vimeo/Instagram/File), link sumber, cover (path manual atau unggah gambar),
  centang *unggulan* agar muncul di slide beranda, status *tampil* / *draf*.
- **Urut** → tombol naik/turun mengubah urutan tampil (`order` di JSON).
- **Ubah / Hapus** → langsung menulis `data/projects.json` secara atomik
  (tulis ke `.tmp` lalu `rename`), jadi file tidak pernah setengah jadi.

Upload cover menyimpan file ke `image/` dengan nama `<judul>-<timestamp>.<ext>` dan
hanya menerima JPG/PNG/WEBP/AVIF/GIF maksimum 8 MB.

## 4. Pemutar video (multi-sumber)

| Jenis | Contoh link | Perilaku |
|---|---|---|
| YouTube | `youtube.com/watch?v=…`, `youtu.be/…`, `/shorts/…`, `/embed/…` | iframe `youtube-nocookie` |
| Vimeo | `vimeo.com/123456789` | iframe `player.vimeo.com` |
| Instagram | `instagram.com/reel/…`, `/p/…`, `/tv/…` | iframe `/embed/captioned` |
| File | `image/video.mp4` (atau URL mp4/webm) | `<video controls>` |

Bila embed diblokir (X-Frame-Options / cookie pihak ketiga) atau lambat >2,5 detik
(>3,2 detik untuk Instagram), pemutar diganti kartu fallback berisi cover + tombol
“Buka di sumber asli”. Tidak ada video yang gagal tampil tanpa jalan keluar.

## 5. URL lama tetap hidup

`project_detail.html` … `project_detail_6.html` masih ada, tetapi hanya berisi
pengalihan cepat (`location.replace` + `<meta refresh>` + tautan manual) ke
`portfolio.html?project=<slug>`. Backlink dan hasil pencarian lama tidak menjadi 404,
dan alamat `portfolio.html?project=<slug>` bisa dibagikan langsung (modal terbuka
otomatis).

## 6. Deploy

- **Hosting statis** (Netlify/Vercel/GitHub Pages/Cloudflare Pages): unggah semua file
  kecuali `server/`, `node_modules/`, `package*.json`. Admin tidak tersedia di mode ini.
- **Hosting Node** (Railway/Render/VPS): `npm install`, set variabel lingkungan dari
  `server/.env`, jalankan `npm start`. Set `COOKIE_SECURE=true` bila sudah HTTPS.
- Domain: `CNAME` sengaja tidak dipakai lagi — atur domain di dashboard hosting.
  Setelah domain final, perbarui `sitemap.xml`, `robots.txt`, dan tag `og:*`.

## 7. Yang masih perlu diisi manual

1. **Password admin asli** — hash di `server/.env` dibuat terpisah; ganti dengan
   `npm run hash -- "passwordAnda"` sebelum dipakai sungguhan.
2. **`SESSION_SECRET` produksi** — nilai acak baru, jangan pakai contoh.
3. **Domain final** di `sitemap.xml`, `robots.txt`, `og:url` (bila ditambahkan).
4. **Form kontak Formspree** — pastikan `action` di `contact.html` menunjuk ID form
   Formspree milik Anda.
5. **Cover asli** — unggah lewat admin atau taruh di `image/` lalu isi path-nya.
6. **File video lokal** — jika memakai `sourceType: file`, taruh MP4-nya di `image/`
   (atau folder lain) dan pastikan ukurannya wajar untuk hosting.

## 8. Troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| `Server tidak dijalankan … ADMIN_PASS_HASH` | `server/.env` belum diisi / hash bukan bcrypt → `npm run hash -- "pass"` |
| Halaman admin kosong setelah login | Server tidak berjalan, atau dibuka lewat Live Server (tidak ada `/api`) |
| `Token CSRF tidak valid` | Sesi kedaluwarsa / halaman lama → muat ulang `admin/` |
| Grid portofolio kosong | `data/projects.json` rusak (JSON tidak valid) → cek Console, perbaiki koma/kurung |
| Cover tidak muncul | Path salah atau nama file beda huruf besar/kecil (Linux hosting bersifat case-sensitive) |
| Video Instagram tidak tampil | Embed dibatasi Instagram → fallback “Buka di sumber asli” memang disengaja |
