# CATATAN SETTINGAN — Portofolio Erwiyono Yusuf (Statis + Sveltia CMS)

Terakhir diperbarui: 12 Desember 2026. File ini sumber kebenaran settingan.
Baca file ini dulu sebelum lanjut kerja apa pun — jangan riset ulang dari nol.

## Arsitektur (ringkas)

- Situs publik: folder proyek ini (HTML/CSS/JS statis) → **GitHub Pages**.
- Edit / upload: panel CMS di `/admin/` (Sveltia CMS) → commit otomatis ke repo
  GitHub → Pages deploy ±1–2 menit.
- Login CMS: tombol **Sign In with GitHub** (OAuth via Cloudflare Worker),
  cadangan **Sign In with GitHub Using PAT**.
- Domain custom: **erwiyonoyusuf.site** (dibeli di MyDomaiNesia, DNS terpasang,
  DNS check GitHub sukses, HTTPS berjalan; Enforce HTTPS dicentang 11 Des 2026).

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
- Pages live: https://erwiyonoyusuf.site/ (branch `main`, root;
  cadangan https://indonesiapaperclip.github.io/portofolio/)
- Custom domain: `erwiyonoyusuf.site` terisi di Settings → Pages; DNS check
  sukses; checkbox Enforce HTTPS tercentang (11 Des 2026).
- Git lokal user: `Erwiyono Yusuf <erwiyono.yusuf@gmail.com>`;
  credential helper = `manager` (permanen, tidak ada dialog lagi)
- Commit penting: `c5b92c9` awal statis → `b1557fd` repo indonesiapaperclip →
  `7d5a84b` mode token → `ec07ab5` base_url worker → `d956574` fix script admin
  → `4c4b449` favicon EY + hero HP (§Update 12 Des) → `a7195b4` SEO on-site →
  `a4883d9` SEO slug PESTAPORA + sitemap (12 Des 2026)
- Proyek saat ini: **7** (`data/projects.json`), 3 featured tampil di landing.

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
  `ALLOWED_DOMAINS = "indonesiapaperclip.github.io,erwiyonoyusuf.site,www.erwiyonoyusuf.site"`
  (var biasa di wrangler.toml; terverifikasi GET `/auth?...&site_id=...`
  membalas 302 ke github.com untuk ketiganya, 11 Des 2026).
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

1. Buka https://erwiyonoyusuf.site/admin/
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

## Cara pasang domain (sudah selesai 11 Des 2026 — referensi bila perlu pasang ulang)

Domain: **erwiyonoyusuf.site** di MyDomaiNesia (DNS Manager, ns1/ns2.domainesia.net).

1. Record DNS di registrar (MyDomaiNesia → DNS Manager), semua TTL 14400:
   - **A** `@` → `185.199.108.153`
   - **A** `@` → `185.199.109.153`
   - **A** `@` → `185.199.110.153`
   - **A** `@` → `185.199.111.153`
   - **CNAME** `www` → `indonesiapaperclip.github.io`
   (jangan pakai CNAME di `@`/root — GitHub Pages tidak mendukung CNAME apex).
2. Di GitHub repo → Settings → Pages → Custom domain: isi `erwiyonoyusuf.site` → Save;
   tunggu "DNS check successful", lalu centang **Enforce HTTPS**
   (sertifikat Let's Encrypt terbit otomatis; repo punya file `CNAME` berisi
   domain itu).
3. Update Worker: `ALLOWED_DOMAINS` di `wrangler.toml` clone
   (`"indonesiapaperclip.github.io,erwiyonoyusuf.site,www.erwiyonoyusuf.site"`)
   → `npx wrangler deploy` (Node portabel v22.19.0, lihat bagian Worker).
4. Update `admin/config.yml`: `site_url`, `display_url`, `logo_url` →
   `https://erwiyonoyusuf.site/...` → commit + push.
5. Verifikasi: `https://erwiyonoyusuf.site/`, `/data/projects.json`, `/admin/`
   semua 200; GET `https://sveltia-cms-auth.indonesiapaperclip.workers.dev/auth?provider=github&site_id=erwiyonoyusuf.site`
   harus 302 ke github.com (uji dengan GET, bukan HEAD — Worker hanya
   menangani GET/POST dan HEAD membalas 404).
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
- Status terakhir (12 Des 2026): situs + Pages + Worker + GitHub App + login
  OAuth + domain custom `erwiyonoyusuf.site` (DNS A ×4 + CNAME www, HTTPS,
  Enforce HTTPS tercentang) SELESAI. SEO on-site + Google Search Console
  (verifikasi TXT DNS, submit `sitemap.xml` status Success 10 URL terdeteksi,
  request indexing beranda antre prioritas) SELESAI 12 Des 2026 (§Update 12 Des).
  Sisa opsional: (1) bila popup Authorize sempat kedaluwarsa, klik ulang
  "Sign In with GitHub" di `https://erwiyonoyusuf.site/admin/`;
  (2) perpanjang domain sebelum 11 Des 2027 di MyDomaiNesia.

## Update domain (11 Desember 2026, oleh Jarwo)

- Domain DIBELI Yang Mulia di MyDomaiNesia: **erwiyonoyusuf.site**
  (Active, Auto Renew, Registration 2026-12-11, Next Due 2027-12-11).
  Akun MyDomaiNesia: indonesiapaperclip@gmail.com.
- Password yang disebut pengguna untuk MyDomaiNesia TIDAK dicatat di sini
  (jangan simpan password di repo/chat; catat di password manager pribadi).
- Pemasangan SELESAI 11 Des 2026: DNS A ×4 di apex + CNAME `www` →
  `indonesiapaperclip.github.io` (TTL 14400); Settings → Pages: DNS check
  sukses, Enforce HTTPS tercentang; `admin/config.yml` memakai
  `erwiyonoyusuf.site` (commit `67d8a76`); Worker `ALLOWED_DOMAINS` memuat
  apex + www + github.io dan  terverifikasi 302 ke github.com.

## Update SEO + Search Console + favicon/hero (12 Desember 2026, oleh Jarwo)

- Favicon: hapus referensi PNG lama `image/favicon3.png` (kotak oranye kamera)
  dari `index.html`, `portfolio.html`, `contact.html` — tersisa hanya inline
  SVG "EY"; ikon `admin/index.html` diganti data-URI SVG EY yang sama. File PNG
  tetap ada di repo, tidak lagi dirujuk (commit `4c4b449`).
- Hero HP (`css/modern.css`): sapaan `h5.font-4` `white-space: nowrap` +
  `clamp(1.05rem, 4.6vw, 1.5rem)` di ≤767px; headline `h1.font-3`
  `clamp(1.9rem, 10.2vw, 3rem)` + `.d-flex{width:100%}` — kata "PROFESSIONAL"
  kini muat di viewport HP (terukur CDP: 390px → 39.78px, 360px → 36.72px,
  320px → 32.64px, x=32 selalu). Desktop TIDAK berubah (tetap 100px).
- SEO on-site (commit `a7195b4`, `a4883d9`): akar masalah situs tak terindeks
  adalah `robots.txt`/`sitemap.xml`/meta `og:` masih menunjuk domain lama
  mati `erwiyonoyusuf.com`. Kini title/meta description/canonical/OG/Twitter
  lengkap domain `.site` (frasa "Videographer Jakarta"), JSON-LD `@graph`
  (`ProfessionalService` @id `/#business` + `Person` + `WebSite`),
  `robots.txt` benar, `sitemap.xml` 10 URL `.site` lastmod 2026-12-12
  (beranda 1.00, portfolio 0.90, contact + 7 proyek 0.80).
- Google Search Console: properti **Domain** `erwiyonoyusuf.site` dibuat dan
  **TERVERIFIKASI** via record TXT di DNS MyDomaiNesia (Name `@`, TTL 14400;
  token persis divalidasi dari teks mesin modal GSC, dibuktikan publik via
  DoH `dns.google/resolve?name=erwiyonoyusuf.site&type=TXT`).
- Sitemap disubmit 12 Des 2026 dengan alamat LENGKAP
  `https://erwiyonoyusuf.site/sitemap.xml` (format nama-file saja /
  `/sitemap.xml` ditolak "Invalid sitemap address" — sesuai Help: URL persis,
  redirect tidak diikuti). Hasil: status **Success**, Last read 12 Dec 2026,
  **10 halaman terdeteksi**. Request indexing beranda: "Indexing requested —
  URL was added to a priority crawl queue" (bukan janji instan).
- Logo panel CMS: `admin/config.yml` `logo_url` masih menunjuk
  `image/logo.png` yang ternyata logo **CINESTAR** (temuan investigasi
  favicon) — BELUM diperbaiki; ganti ke aset EY bila tersedia, atau hapus
  baris `logo_url` agar default. Jangan commit logo CINESTAR sebagai brand.
- Catatan push: bila push ditolak non-fast-forward, itu commit CMS dari
  panel admin — selesaikan dengan `git pull --rebase`, JANGAN force-push.
