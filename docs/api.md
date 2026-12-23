# REST API

Definisi endpoint, parameter, schema, dan response lengkap tersedia di
[`openapi.yaml`](../openapi.yaml). Semua path di bawah ini memakai prefix
`/api`.

## Transport dan session

- Format request/response utama adalah JSON; upload dokumen menggunakan
  `multipart/form-data`.
- Session disimpan dalam cookie HttpOnly `uip_session`, dibuat oleh
  `POST /api/auth/login` dan dicabut oleh `POST /api/auth/logout`.
- Endpoint terlindungi memberi 401 jika cookie hilang, kedaluwarsa, dicabut,
  atau tidak cocok dengan session database.
- 403 berarti pengguna terautentikasi tetapi tidak memiliki akses yang sesuai.
- Endpoint publik schedule dan health tidak memerlukan session.

## Endpoint menurut area

| Area | Endpoint utama |
| --- | --- |
| Health dan auth | `GET /health`, `POST /auth/login`, `POST /auth/logout`, `GET/PATCH /auth/me` |
| Rapat dan workflow | `GET/POST /meetings`, `GET/PATCH/DELETE /meetings/{id}`, `POST /meetings/{id}/workflow` |
| Dokumen | `POST /meetings/{id}/documents`, `GET /documents/{id}`, `PATCH /documents/{id}/verification` |
| Ketersediaan | `GET /availability`, `GET /public/schedule` |
| Master data | `/departments`, `/rooms`, `/users` dengan method sesuai OpenAPI |
| Pengumuman/notifikasi | `/announcements`, `/notifications` |
| Laporan/admin | `/reports/monthly`, `/audit-logs`, `/settings`, `/email/*`, `/backup` |

Path tabel memakai bentuk tanpa prefix `/api` agar mudah dibaca; tambahkan
prefix itu pada request aktual. Contoh login:

```http
POST /api/auth/login
Content-Type: application/json

{"email":"admin@example.com","password":"<password>"}
```

Simpan cookie dari response untuk request berikutnya. Jangan mencetak atau
membagikan nilai cookie session.

## 401 pada `/api/auth/me`

401 sebelum login adalah normal. Halaman publik memeriksa sesi untuk menentukan
apakah pengunjung sudah login. Untuk mendiagnosis login yang gagal, periksa
response `POST /api/auth/login` terlebih dahulu. Jika login 200 tetapi `/me`
tetap 401, periksa cookie browser/proxy, stabilitas `AUTH_SECRET`, dan apakah
API menggunakan database yang sama. Lihat juga [panduan operasional](operations.md).
