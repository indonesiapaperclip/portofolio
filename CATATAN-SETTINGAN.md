# CATATAN SETTINGAN — Portofolio Erwiyono Yusuf (Statis + Sveltia CMS)

Terakhir diperbarui: 11 Desember 2026. File ini sumber kebenaran settingan.
Baca file ini dulu sebelum lanjut kerja apa pun — jangan riset ulang dari nol.

## Arsitektur (ringkas)

- Situs publik: folder proyek ini (HTML/CSS/JS statis) → **GitHub Pages**.
- Edit / upload: panel CMS di `/admin/` (Sveltia CMS) → commit otomatis ke repo
  GitHub → Pages deploy ±1–2 menit.
- Login CMS: tombol **Sign In with GitHub** (OAuth via Cloudflare Worker),
  cadangan **Sign In with GitHub Using PAT**.
- Domain custom: **BELUM dipasang.** Domain `.site` dibeli Yang Mulia sendiri.
  Setelah dibeli → kabari Jarwo nama domainnya → Jarwo pasang (langkah di bawah).

## Akun (semua milik Yang Mulia)

- Google / profil Chrome: **paper clip indonesia**
  (`indonesiapaperclip@gmail.com`). JANGAN pakai `erwiyonoyusuf@gmail.com`
  (penyimpanan penuh).
- GitHub: **@indonesiapaperclip**
- Cloudflare: `indonesiapaperclip@gmail.com`
  (Account: Indonesiapaperclip@gmail.com's Account)
- Semua pembayaran/kartu kredit: manual oleh Yang Mulia.

## GitHub

- Repo: https://github.com/indonesiapaperclip/portofolio (Public, branch `main`)
- Pages live: https://indonesiapaperclip.github.io/portofolio/ (branch `main`, root)
- Custom domain: masih kosong → Settings → Pages → Custom domain (diisi nanti)
- Git lokal user: `Erwiyono Yusuf <erwiyono.yusuf@gmail.com>`;
  credential helper = `manager` (permanen, tidak ada dialog lagi)
- Commit penting: `c5b92c9` awal statis → `b1557fd` repo indonesiapaperclip →
  `7d5a84b` mode token → `ec07ab5` base_url worker → `d956574` fix script admin

## GitHub App (OAuth CMS)

- Nama: **Portofolio CMS Auth** — https://github.com/settings/apps/portofolio-cms-auth
- App ID: `6166814` · Client ID: `Iv23liZSr7FNG7qihYXw`
- Homepage URL: https://github.com/sveltia/sveltia-cms-auth
- Redirect URI: `https://sveltia-cms-auth.indonesiapaperclip.workers.dev/callback`
- Permissions repo: Contents=write, Pull requests=write (+ metadata mandatory);
  webhook OFF, wildcard matching OFF, expire user tokens ON
- Install: hanya repo `indonesiapaperclip/portofolio` (Only select repositories)
- **Client secret: hanya tersimpan di Cloudflare Worker** — jangan pernah tempel
  ke file repo/chat. Hilang → buat baru di Settings → Apps → Portofolio CMS Auth
  → Credentials → New secret → pasang via `wrangler secret put GITHUB_CLIENT_SECRET`.

## Cloudflare Worker (proxy auth)

- URL: https://sveltia-cms-auth.indonesiapaperclip.workers.dev
- Clone lokal: `C:\Users\Erwiyono Yusuf\AppData\Local\Temp\sveltia-cms-auth`
- Env: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` (secret) +
  `ALLOWED_DOMAINS = "indonesiapaperclip.github.io"` (var biasa di wrangler.toml)
- Deploy ulang: `cd` ke folder clone, pakai Node portabel v22.19.0 di
  `%LOCALAPPDATA%\Temp\node22\node-v22.19.0-win-x64` (tambah ke PATH sementara),
  lalu `npx wrangler deploy`. Node sistem v21 **tidak cukup** (wrangler butuh ≥22.19).
- `npx wrangler login` bila sesi habis; `whoami` harus `indonesiapaperclip@gmail.com`.

## File kunci di repo

- `admin/index.html` — halaman CMS; script `sveltia-cms.js` **TANPA `type="module"`**
  di akhir `<body>` (WAJIB persis seperti ini, sesuai docs resmi Sveltia —
  dengan `type="module"` halaman tampil blank putih).
- `admin/sveltia-cms.js` — bundle `@sveltia/cms@0.118.1` self-hosted (jangan
  ganti versi tanpa uji di browser).
- `admin/config.yml` — backend github + `base_url` worker + collections
  `projects` (file `data/projects.json`, media ke folder `image/`).
- `data/projects.json` — 6 proyek; yang `featured: true` tampil di landing page.
- `server/*.js` — panel Express LAMA, tidak dipakai online; masih bisa jalan
  lokal via `node server/server.js`.

## Cara pakai (dari HP / laptop)

1. Buka https://indonesiapaperclip.github.io/portofolio/admin/
2. Klik **Sign In with GitHub** → Authorize (sekali; sesi tersimpan di browser).
3. Cadangan: **Sign In with GitHub Using PAT** → buat token di
   https://github.com/settings/tokens (scope `repo`) → tempel.
4. Ubah/tambah proyek, unggah cover (tersimpan di `image/`), tempel URL video.
5. Publish → tunggu ±1–2 menit → situs publik terupdate.
   URL card: `portfolio.html?project=<slug>`.

## Kalau manual tanpa Jarwo (troubleshooting)

- **Admin blank putih** → cek console browser (F12); pastikan `admin/index.html`
  TIDAK pakai `type="module"`; hard reload Ctrl+Shift+R.
- **Login error "GitHub App client ID or secret is not configured"** → secret
  Worker hilang: generate baru (GitHub App → Credentials), pasang ke Worker
  (`wrangler secret put GITHUB_CLIENT_SECRET` dari folder clone), uji:
  buka `<worker>/auth?provider=github&site_id=indonesiapaperclip.github.io`
  harus balas 302 redirect ke github.com.
- **Push git macet minta credential** → pilih `manager` + centang
  "Always use this from now on" (sudah permanen per 11 Des 2026).
- **Pages 404 setelah push** → tunggu 1–2 menit; cek Settings → Pages di repo.

## Cara pasang domain nanti (oleh Jarwo, setelah Yang Mulia membeli)

1. Di registrar (Cloudflare / Domainesia): buat **CNAME**:
   `@` (root) → `indonesiapaperclip.github.io`
   (atau `www` → `indonesiapaperclip.github.io` bila pakai www).
2. Di GitHub repo → Settings → Pages → Custom domain: isi `<domain>.site` → Save;
   centang Enforce HTTPS setelah DNS terverifikasi.
3. Update Worker: tambah domain ke `ALLOWED_DOMAINS` di `wrangler.toml` clone
   (`"indonesiapaperclip.github.io,<domain>.site"`) → `npx wrangler deploy`.
4. Update `admin/config.yml`: `site_url`, `display_url`, `logo_url` →
   `https://<domain>.site/...` → commit + push.
5. Verifikasi: `https://<domain>.site/`, `/data/projects.json`, `/admin/` semua 200.
- Cek ketersediaan awal (11 Des 2026, RDAP): erwiyono-yusuf.site /
  indonesiapaperclip.site / paperclipindonesia.site → 404 (belum terdaftar);
  erwiyono.site → tidak ada jawaban (belum terkonfirmasi).

## Backup versi lama (sebelum diubah ke statis)

- `%LOCALAPPDATA%\Temp\backup-admin-lama\index-express.html` — panel Express lama
- `%LOCALAPPDATA%\Temp\backup-portofolio-lama` — salinan folder kerja
- `%LOCALAPPDATA%\Temp\backup-asli-sebelum-ubah` — salinan asli sebelum perubahan

## Instruksi lanjut hemat token

- Baca file ini dulu. Minta Jarwo merangkum percakapan terakhir menjadi catatan
  singkat di sini, lalu **hapus percakapan lama** (mulai sesi baru) agar hemat
  token. Jangan ulangi riset yang sudah tercatat di file ini.
- Status terakhir: situs + Pages + Worker + GitHub App + login OAuth SELESAI
  (fix script admin terbukti tampil). Sisa: (1) bila popup Authorize sempat
  kedaluwarsa, klik ulang "Sign In with GitHub" di /admin/; (2) domain `.site`
  menunggu dibeli Yang Mulia, lalu pasang mengikuti langkah di atas.

## Update domain (11 Desember 2026, oleh Jarwo)

- Domain DIBELI Yang Mulia di MyDomaiNesia: **erwiyonoyusuf.site**
  (Active, Auto Renew, Registration 2026-12-11, Next Due 2027-12-11).
  Akun MyDomaiNesia: indonesiapaperclip@gmail.com.
- Password yang disebut pengguna untuk MyDomaiNesia TIDAK dicatat di sini
  (jangan simpan password di repo/chat; catat di password manager pribadi).
- Pemasangan sedang berjalan: DNS di MyDomaiNesia → custom domain GitHub Pages
  → ALLOWED_DOMAINS worker → site_url/display_url/logo_url di config.yml.
