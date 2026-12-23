# Data dictionary

Skema SQL otoritatif ada di [`backend/schema.sql`](../backend/schema.sql).
Endpoint dan bentuk JSON ada di [`openapi.yaml`](../openapi.yaml). Ringkasan ini
menjelaskan tujuan tabel inti tanpa menggantikan kedua definisi tersebut.

## Identitas dan konfigurasi

| Tabel | Isi |
| --- | --- |
| `users` | Akun, role, password hash, status, bidang, dan akses halaman. |
| `sessions` | Hash token session, expiry, dan waktu pencabutan. Token mentah tidak disimpan di tabel ini. |
| `departments` | Bidang organisasi dan atribut tampilannya. |
| `settings` | Pengaturan aplikasi berbentuk key/value. |

## Rapat dan sumber daya

| Tabel | Isi |
| --- | --- |
| `meetings` | Jadwal, status, metode, judul, penyelenggara, bidang, dan lokasi rapat. |
| `attendance` | Relasi pengguna peserta dengan rapat. |
| `meeting_guests` | Tamu rapat yang bukan pengguna portal. |
| `rooms` | Ruang fisik dan sumber rapat online. |
| `meeting_requirements` | Kebutuhan teknis/pelaksanaan per rapat. |
| `meeting_consumptions` | Jenis dan kuantitas konsumsi rapat. |
| `meeting_approvals` | Keputusan approver dan komentar workflow. |
| `breakout_rooms` | Breakout room yang dipakai pada rapat. |
| `zoom_breakout_rooms` | Slot breakout yang dikonfigurasi pada sumber Zoom. |
| `meeting_zoom_breakout_bookings` | Reservasi slot Zoom oleh rapat. |

## Konten, aktivitas, dan file

| Tabel | Isi |
| --- | --- |
| `documents` | Metadata dokumen rapat; file fisik berada di `UPLOAD_DIR`. |
| `announcements` | Pengumuman, target role/bidang, dan metadata gambar. |
| `notifications` | Notifikasi pengguna dan status dibaca. |
| `audit_logs` | Catatan aksi pengguna pada entitas aplikasi. |
| `email_outbox` | Queue email, status pengiriman, jumlah percobaan, dan error terakhir. |
| `notification_history` | Riwayat reminder/event email per rapat dan penerima. |
| `schema_migrations` | Versi migrasi yang telah diterapkan. |

Relasi utama: rapat memiliki penyelenggara dan bidang, serta dapat memiliki
peserta, tamu, persetujuan, kebutuhan, konsumsi, dokumen, dan reservasi breakout
room. Penghapusan rapat mengikuti foreign key yang didefinisikan di schema.
