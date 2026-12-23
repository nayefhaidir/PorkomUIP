# Operasional dan troubleshooting

## Start, status, dan log

Dari root repository:

```sh
sh scripts/deploy.sh postgres
docker compose ps
docker compose logs --tail=100 app api db
```

Untuk SQLite, tambahkan `-f docker-compose.sqlite.yml` ke perintah Compose yang
sesuai. Skrip deploy memeriksa `/api/health` dan `/healthz` setelah container
siap. Health frontend tidak menjamin backend sehat; periksa keduanya.

## Login dan 401

1. 401 dari `GET /api/auth/me` sebelum login adalah normal: belum ada cookie sesi.
2. Jika kredensial ditolak, lihat response `POST /api/auth/login`. API
   mengembalikan pesan umum untuk email/password salah atau akun nonaktif.
3. Akun seed adalah `admin@uip.local` dan `approver@uip.local`, dengan password
   yang dipakai saat akun pertama kali dibuat melalui `DEMO_PASSWORD`.
4. Seed menggunakan insert-if-missing. Mengubah `DEMO_PASSWORD` lalu menjalankan
   seed kembali tidak mengubah password akun lama.
5. Jika login memberi 200 tetapi `/api/auth/me` berikutnya 401, cek browser
   menerima cookie `uip_session`, frontend proxy meneruskan cookie, API memakai
   database yang sama, dan `AUTH_SECRET` tidak berubah.
6. Jika deployment memakai Pages, pastikan `API_ORIGIN` di Production benar dan
   backend HTTPS dapat dijangkau. Variable kosong menghasilkan 503 dari Function.

Jangan membagikan password maupun cookie ketika meminta bantuan. Untuk
memastikan seed masuk ke database yang dipakai service aktif, jalankan seed
melalui container `api` dari Compose deployment aktif.

## Seed dan akun

Deploy script menjalankan seed idempoten. Seed melengkapi baris awal yang belum
ada, tetapi tidak menimpa akun dan data. Untuk mengubah password akun yang sudah
ada, gunakan pengaturan akun admin setelah login atau prosedur reset yang
disetujui administrator. Jangan menghapus volume database sebagai cara reset
password kecuali seluruh data memang boleh dihapus.

## File persisten dan backup

- PostgreSQL Compose memakai named volume `postgres_data`.
- SQLite Compose memakai file database di named volume `backend_data`.
- Upload berada di `uploads/` pada host.
- `.env` berisi konfigurasi dan secret; `.mail-encryption.env` berisi key untuk
  password SMTP terenkripsi.

Backup database tidak otomatis mencakup folder upload atau file environment.
Cadangkan ketiganya secara terpisah dan simpan key email yang sama. Jangan
jalankan `docker compose down -v` jika data masih dibutuhkan.

## Kegagalan umum

| Gejala | Pemeriksaan |
| --- | --- |
| Container API keluar saat startup | Periksa `.env`, `AUTH_SECRET`, `DATABASE_URL_DOCKER`, password PostgreSQL, dan `docker compose logs api db`. |
| Pages Function memberi 503 | Pastikan `API_ORIGIN` ditambahkan pada environment Pages yang tepat dan origin HTTPS dapat dijangkau. |
| Login 401 | Bedakan response login dari `/api/auth/me`; cek email/password, status akun, database yang di-seed, dan cookie. |
| Browser tidak menyimpan sesi pada domain publik | Pastikan HTTPS, `Secure` cookie, proxy meneruskan cookie dan `X-Forwarded-Proto: https`. |
| Email berisi URL lokal/salah port | Sesuaikan `PUBLIC_APP_URL` ke base URL frontend publik. |
| Frontend sehat tetapi fitur gagal memuat | Cek `/api/health`, `GO_API_URL` (Docker/dev) atau `API_ORIGIN` (Pages), lalu log backend. |
