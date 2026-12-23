# UIP Meeting Portal Frontend

Frontend Next.js dapat dijalankan terpisah dan berkomunikasi dengan Go API
melalui route same-origin `/api`.

## Arsitektur dan pilihan deployment

Frontend hanya menangani UI dan request HTTP. Database, login, session, dan
aturan bisnis dimiliki Go API di `../backend`; frontend tidak menyimpan database
atau menggantikan API.

| Mode | Frontend | API dan database | Penghubung API |
| --- | --- | --- | --- |
| Docker Compose | Container Next.js | Container Go API dan PostgreSQL/SQLite | Rewrite Next.js `/api/*` ke `GO_API_URL` |
| Cloudflare Pages | Static export Next.js | Go API dan PostgreSQL/SQLite di VPS | Pages Function `functions/api/[[path]].ts` memakai `API_ORIGIN` |
| Pengembangan lokal tanpa Docker | `next dev` | Proses Go API lokal | Rewrite Next.js ke `GO_API_URL` |

Pilih satu mode frontend untuk deployment. `API_ORIGIN` adalah konfigurasi
Pages Function, sedangkan `GO_API_URL` adalah konfigurasi server Next.js/Docker;
keduanya tidak saling menggantikan.

Jalankan mode pengembangan lokal dengan:

```sh
npm ci
GO_API_URL=http://localhost:8080 npm run dev
```

Jika API memakai alamat lain, ubah `GO_API_URL`. Untuk build standalone
production, berikan nilai itu saat build; Compose sudah mengaturnya otomatis.
`GET /healthz` memeriksa proses frontend tanpa bergantung pada API. Health API
diperiksa terpisah melalui `/api/health`.

## Docker Compose

Compose dibangun dari root repository, bukan dari folder `frontend`:

```sh
cd ..
cp .env.example .env
# Isi AUTH_SECRET, DEMO_PASSWORD, dan nilai PostgreSQL yang diperlukan.
sh scripts/deploy.sh postgres
```

Untuk SQLite, jalankan `sh scripts/deploy.sh sqlite`. Compose membangun frontend
dan API sebagai service terpisah. Frontend container menerima `GO_API_URL` dari
`.env`; nilainya default ke `http://api:8080`, alamat internal pada network
Docker. Pertahankan nilai ini saat frontend dan API berada di Compose yang sama.
Jika API berada di luar Compose, isi dengan alamat backend yang dapat dijangkau
dari container frontend. Jangan gunakan `localhost` di dalam container: alamat
itu menunjuk container frontend itu sendiri.

Port host diatur oleh `.env`: `APP_PORT` untuk frontend, `API_PORT` untuk API,
dan `DB_PORT` untuk PostgreSQL. API dan database default hanya bind ke loopback;
frontend bind ke semua interface. `PUBLIC_APP_URL` harus memakai alamat
frontend yang benar-benar dibuka pengguna (sertakan port jika non-default).
Sesudah mengubah `.env`, jalankan ulang skrip deploy agar environment baru
diterapkan.

Periksa status dengan `docker compose ps`, lalu cek frontend pada
`http://localhost:<APP_PORT>/healthz` dan API pada
`http://127.0.0.1:<API_PORT>/api/health`. Health frontend hanya memeriksa proses
Next.js; health API memeriksa koneksi database.

## Static frontend on Cloudflare Pages

Frontend dapat dibangun sebagai static export Next.js dengan
`npm run build:static` dari folder `frontend/`. Request browser memakai Pages
Function proxy pada `/api/*`; Go API tetap berjalan di VPS dan tidak masuk ke
artifact frontend statis.

Untuk auto-deploy dari GitHub, buat project Cloudflare Pages terlebih dahulu,
lalu atur GitHub Actions:

- Repository variable `CF_PAGES_PROJECT`: nama project Pages.
- Repository secret `CLOUDFLARE_ACCOUNT_ID`.
- Repository secret `CLOUDFLARE_API_TOKEN` dengan izin deploy Cloudflare Pages.

Endpoint API tidak dimasukkan ke perintah build static dan workflow deploy yang
ada tidak meminta URL itu sebagai input. Atur URL-nya di Cloudflare Dashboard:
**Workers & Pages → pilih project Pages → Settings → Variables and Secrets →
Add**. Tambahkan variable bernama `API_ORIGIN` pada environment **Production**
(dan **Preview** jika preview deployment juga dipakai). Isinya adalah origin
HTTPS backend yang dilayani Nginx di VPS, contohnya `https://api.example.com`,
**tanpa akhiran `/api`**. Nginx harus meneruskan path `/api/*` ke port API Docker
yang bind ke loopback. Pages Function meneruskan path, query, method, body, dan
cookie request ke origin tersebut.

Variable ini dibaca saat Function menerima request, jadi perubahan nilainya
tidak memerlukan rebuild artifact static. Pastikan production dan preview
masing-masing menunjuk API environment yang benar.
Browser tetap berkomunikasi dengan origin Pages yang sama, sehingga cookie sesi
tidak memerlukan CORS lintas situs. Biarkan `NEXT_PUBLIC_API_URL` tidak diatur;
jika diisi, request browser dapat melewati Pages Function dan mengubah alur
cookie/CORS.

Pastikan API HTTPS dapat dijangkau dari Cloudflare dan sertifikat TLS valid.
`API_ORIGIN` kosong menghasilkan 503 dari Pages Function. Jika API tidak dapat
dijangkau, periksa DNS, Nginx, firewall VPS, dan log API. Push ke `main`
menjalankan workflow `.github/workflows/deploy-pages.yml` setelah nama project,
account ID, dan token Cloudflare tersedia di GitHub.

API VPS sebaiknya hanya dapat diakses melalui HTTPS Nginx. Pertahankan port API
Docker pada loopback dan expose melalui Nginx; jangan expose port database ke
internet. Nginx harus mengirim `X-Forwarded-Proto: https` agar cookie session
memiliki atribut `Secure`. Jika browser memanggil API langsung alih-alih melalui
Pages proxy, atur `CORS_ALLOWED_ORIGINS` ke origin frontend secara tepat dan
gunakan `SESSION_COOKIE_SAME_SITE=none`; akses langsung lintas origin harus
menggunakan HTTPS.

## VPS auto-deploy workflow

Workflow repository `.github/workflows/deploy-vps.yml` mengirim perubahan
backend dan Compose ke VPS yang sudah disiapkan. Tambahkan repository variables
`VPS_DEPLOY_PATH` (path absolut checkout), `VPS_SSH_HOST`, `VPS_SSH_USER`, dan
opsional `VPS_SSH_PORT` (default `22`). Tambahkan secrets `VPS_SSH_KEY` dan
`VPS_SSH_KNOWN_HOSTS`; nilai terakhir harus berisi host key VPS yang sudah
diverifikasi. User SSH perlu izin menjalankan Docker Compose dan menarik
repository.

Sebelum menjalankan workflow, siapkan checkout repository, `.env`, dan
`.mail-encryption.env` di VPS. Workflow menjalankan
`sh scripts/deploy.sh postgres`; workflow **tidak** menyalin environment secret
dari GitHub ke VPS. Pastikan `.env` VPS memakai `DATABASE_URL_DOCKER` yang cocok
dengan password PostgreSQL, `AUTH_SECRET` yang stabil, password seed, serta port
dan bind address yang benar. Push ke `main` pada file backend/deployment
menjalankan workflow; manual dispatch juga tersedia.

## Sesi login dan 401

`GET /api/auth/me` mengembalikan 401 jika browser belum mempunyai sesi valid.
Request ini normal pada halaman publik dan sebelum login. Setelah login, periksa
Network → `POST /api/auth/login`: 401 di sana berarti email/password salah,
akun nonaktif, atau seed berjalan pada database yang berbeda. Seed ulang tidak
mengganti password akun yang sudah ada.

Jika login merespons 200 tetapi request `/api/auth/me` berikutnya 401, periksa
bahwa browser menerima cookie `uip_session`, proxy meneruskan cookie, `AUTH_SECRET`
tidak berubah, dan API tetap memakai database yang sama. Jangan membagikan nilai
cookie atau password saat meminta bantuan.
