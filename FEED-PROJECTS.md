# Menambah proyek portfolio

Cara biasa: lewat dashboard, lihat [admin/README.md](admin/README.md).

Cara manual, untuk Feed Design, Instastory Design, dan Web Design:

1. Taruh gambar di `assets/projects/<slug>/`. Feed memakai `FEED 01.jpg`, `FEED 02.jpg`, carousel `FEED 03 - 1.jpg`, `FEED 03 - 2.jpg`. Story memakai `IGS 01.webp`, sequence `IGS 03 - 1.webp`.
2. Di `js/projects-data.js`, salin satu proyek dari kategori yang sama, lalu ubah `id`, `slug` (keduanya harus unik), `title`, `sector`, `folder`, `cover`, `posts`, dan teksnya. Isinya JSON ketat: tanpa komentar dan tanpa koma di akhir.
3. `posts` menentukan urutan galeri. `cover` boleh salah satu post; gambar itu tampil sekali saja.
4. Teks khusus satu gambar ada di `details`, dengan nama file sebagai kuncinya. Terjemahan Indonesia ada di `tr`: teks Inggris persis, lalu terjemahannya.
5. `type` opsional: `practice`, `challenge`, atau `concept`. Kosong berarti tanpa label. `showcase: true` menampilkan proyek Feed di "A Few Feed Faves" (maksimal empat).
6. Jalankan `node build.mjs` (memeriksa data dan setiap gambar), lalu cek di `http://localhost:4173` dengan `node tools/serve.mjs`.
