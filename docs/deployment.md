# Deployment

Pilih Docker Compose untuk menjalankan seluruh stack dalam satu host, atau
Cloudflare Pages untuk frontend static dengan Go API yang tetap berjalan di VPS.
Jangan arahkan browser langsung ke port API jika Pages Function dapat menjadi
proxy same-origin.

## Docker Compose

1. Salin `.env.example` menjadi `.env`, lalu ganti nilai contoh.
2. Isi `AUTH_SECRET` dengan nilai acak minimal 32 karakter dan set `DEMO_PASSWORD`.
3. Untuk PostgreSQL, samakan password pada `POSTGRES_PASSWORD` dan
   `DATABASE_URL_DOCKER`. URL harus memakai hostname Compose `db`.
4. Pertahankan `GO_API_URL=http://api:8080` saat frontend dan API berada di
   Compose yang sama. Ini alamat internal Docker, bukan URL browser.
5. Atur `APP_PORT`, `API_PORT`, dan `DB_PORT` sesuai host. API dan database
   sebaiknya tetap bind ke `127.0.0.1`.
6. Atur `PUBLIC_APP_URL` ke alamat frontend yang akan dimasukkan ke email.
7. Jalankan dari root repository:

   ```sh
   sh scripts/deploy.sh postgres
   ```

Untuk SQLite, jalankan `sh scripts/deploy.sh sqlite`. Deploy script membangun
image, menunggu health check, menjalankan seed, dan memeriksa health API serta
frontend. Seed tidak mengubah data/akun yang sudah ada.

Contoh pemeriksaan (ganti port dengan nilai `.env`):

```sh
docker compose ps
curl --fail http://127.0.0.1:8080/api/health
curl --fail http://127.0.0.1:3000/healthz
```

`/api/health` memeriksa API dan database. `/healthz` hanya memeriksa proses
frontend.

## Cloudflare Pages + VPS

### Siapkan Go API di VPS

1. Siapkan checkout repository, `.env`, dan `.mail-encryption.env` pada VPS.
2. Jalankan `sh scripts/deploy.sh postgres`.
3. Pertahankan `API_BIND_ADDRESS=127.0.0.1` dan database bind ke loopback.
4. Konfigurasikan Nginx dengan hostname HTTPS API dan proxy `/api/*` ke port API
   host. Teruskan `X-Forwarded-Proto: https`; jangan expose port database.
5. Pastikan endpoint health API dapat dicapai melalui infrastruktur backend.

### Masukkan endpoint API ke Cloudflare Pages

URL API bukan input build static. Pages Function membaca `API_ORIGIN` saat
request berlangsung. Di Cloudflare Dashboard buka:

**Workers & Pages → project Pages → Settings → Variables and Secrets → Add**

Tambahkan variable `API_ORIGIN` pada Production, dan Preview jika preview
deployment dipakai. Nilai berupa origin HTTPS backend, misalnya
`https://api.example.com`, tanpa `/api`. Set Production dan Preview sesuai API
masing-masing. Setelah menyimpan, variable langsung tersedia bagi Function saat
runtime; perubahan ini tidak memerlukan build ulang asset static.

Jangan isi `NEXT_PUBLIC_API_URL` untuk pola proxy ini. Browser harus memakai
origin Pages yang sama untuk `/api/*` agar cookie sesi diteruskan melalui
Function. `CORS_ALLOWED_ORIGINS` backend boleh kosong untuk pola ini.

### Deploy frontend

Workflow `.github/workflows/deploy-pages.yml` memerlukan:

- GitHub variable `CF_PAGES_PROJECT`.
- GitHub secrets `CLOUDFLARE_ACCOUNT_ID` dan `CLOUDFLARE_API_TOKEN`.
- Cloudflare Pages environment variable `API_ORIGIN` yang dijelaskan di atas.

Workflow membangun static export dan deploy folder `frontend/out`. Workflow
tidak membuat project Pages dan tidak menulis `API_ORIGIN`; variable tersebut
diatur pada project di Dashboard. Push ke `main` menjalankan deployment.

Workflow VPS di `.github/workflows/deploy-vps.yml` hanya menjalankan deploy
backend/Compose pada VPS. Workflow itu tidak menyalin `.env` atau
`.mail-encryption.env` dari GitHub. Konfigurasikan file tersebut langsung di VPS
sebelum mengaktifkan workflow.

## Matriks endpoint

| Mode | Variabel endpoint | Contoh nilai | Dibaca oleh |
| --- | --- | --- | --- |
| Docker Compose | `GO_API_URL` dalam `.env` | `http://api:8080` | Container Next.js saat build/runtime |
| `next dev` | `GO_API_URL` di shell | `http://localhost:8080` | Next.js dev server |
| Cloudflare Pages | `API_ORIGIN` di Pages Variables and Secrets | `https://api.example.com` | Pages Function saat runtime |

`GO_API_URL` dan `API_ORIGIN` memiliki peran sama pada deployment berbeda,
tetapi hostname/nilai yang dipakai berbeda karena alamat jaringan yang terlihat
oleh masing-masing frontend berbeda.
