# Penyimpanan project (sisa dari dashboard lama)

Dashboard admin lama (`/Adminnya-Blancanvas`, login, halaman dashboard, `api/admin.mjs`, pembuat kredensial `tools/admin-setup.mjs`) sudah dihapus dari codebase. Yang tersisa di sini adalah lapisan data yang dipakai portofolio publik dan yang bisa dipakai lagi oleh dashboard baru.

| File | Fungsi |
| --- | --- |
| `admin/server/store.mjs` | Tempat daftar project dan gambar upload disimpan: Vercel Blob (publik) di Vercel, folder `.admin-data/` di lokal. Daftar project dienkripsi dengan `ADMIN_DATA_KEY`. |
| `admin/server/schema.mjs` | Bentuk dan aturan data project (validasi, daftar gambar). |
| `api/content.mjs` | API baca publik: mengirim project yang tampil ke `js/projects-apply.js`. Tanpa data tersimpan, situs memakai `js/content.js`. |
| `api/search.mjs` | Halaman pencarian dan sitemap; membaca daftar yang sama lewat `store.mjs`. |

Variabel lingkungan yang masih dipakai: `BLOB_READ_WRITE_TOKEN` (atau `BLOB_STORE_ID`) dan `ADMIN_DATA_KEY`. Jangan ganti `ADMIN_DATA_KEY`: data tersimpan dikunci dengan kunci itu.
`ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `ADMIN_PASSCODE_HASH`, dan `ADMIN_SESSION_SECRET` tidak dipakai lagi oleh kode; hapus di Vercel kapan pun (Sensitive, Production dan Preview) kalau mau.
`.env.local` dan `.admin-data/` tidak masuk git.
