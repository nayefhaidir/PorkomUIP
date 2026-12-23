# Arsitektur

## Komponen

| Komponen | Teknologi | Tanggung jawab |
| --- | --- | --- |
| Frontend | Next.js App Router, React, TypeScript | Halaman, interaksi, validasi UI, dan request HTTP ke API. |
| Backend | Go REST API | Autentikasi, otorisasi, validasi domain, workflow rapat, audit, email, dan akses database. |
| Database | PostgreSQL atau SQLite | Data akun, rapat, ruangan, workflow, pengumuman, notifikasi, pengaturan, dan sesi. |
| File storage | Direktori `UPLOAD_DIR` | Dokumen rapat dan gambar pengumuman. |

Frontend tidak membuka koneksi database. Browser mengakses `/api/*` pada origin
frontend. Request diteruskan ke Go API oleh rewrite Next.js di Docker/dev atau
Pages Function pada Cloudflare Pages.

## Deployment Docker Compose

```text
Browser → Next.js app → Go API → PostgreSQL
                           └──→ uploads volume
```

Compose menjalankan service `app`, `api`, dan `db` (PostgreSQL). Mode SQLite
tetap memakai service `app` dan `api`; file SQLite berada pada volume backend.
Alamat `http://api:8080` adalah DNS internal Compose, bukan alamat yang dipakai
browser. Variabel `GO_API_URL` menentukan alamat Go API dari sisi container
frontend.

## Deployment Cloudflare Pages dan VPS

```text
Browser → Cloudflare Pages assets /api/* Function → HTTPS Nginx → Go API → DB
```

Static export menyajikan halaman dan asset. Pages Function meneruskan request
`/api/*` ke `API_ORIGIN`, yaitu origin backend HTTPS tanpa suffix `/api`. Cookie
session tetap berada di origin Pages di browser; Function meneruskan cookie ke
API. Karena itu browser tidak melakukan request lintas origin langsung dan
konfigurasi CORS backend dapat dibiarkan kosong.

## Session dan akses

Login membuat JWT bertanda tangan yang dikirim sebagai cookie HttpOnly
`uip_session`. Database menyimpan hash token, ID pengguna, waktu kedaluwarsa,
dan status pencabutan. Middleware API memvalidasi JWT dan mencocokkan session
database sebelum memberi konteks pengguna ke handler. Role utama ialah `ADMIN`,
`APPROVER`, `ORGANIZER`, dan `PARTICIPANT`; akses halaman tambahan dapat dibatasi
per pengguna melalui `page_access`.

## Alur data rapat

Rapat dibuat sebagai draft atau diajukan, lalu berjalan melalui keputusan
workflow. Detail rapat, peserta, persetujuan, kebutuhan, konsumsi, breakout room,
dokumen, dan notifikasi disimpan di tabel relasional terpisah. Aturan validasi
dan transisi status berada di Go API, bukan di komponen UI.
