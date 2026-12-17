# Dashboard admin Blancanvas

Alamat: `https://www.blancanvas.id/Adminnya-Blancanvas` (lokal: `http://localhost:4173/Adminnya-Blancanvas`).

Alamat yang tidak ditautkan **bukan** pengamanan. Pengamanannya ada di server (`api/admin.mjs`): login dengan username, password, dan
passcode yang hanya disimpan sebagai hash scrypt, cookie sesi bertanda tangan (HttpOnly, SameSite=Strict, 8 jam), pemeriksaan asal
permintaan, batas 5 percobaan gagal per 15 menit per alamat IP, dan validasi semua data serta file di server.

## Menyiapkan di komputer

1. `node tools/admin-setup.mjs` lalu ketik username, password, dan passcode Anda. Gunakan nilai baru, jangan yang pernah dikirim lewat chat.
2. `node tools/serve.mjs`, buka alamat lokal di atas. Data lokal disimpan di `.admin-data/`.

`.env.local` dan `.admin-data/` tidak masuk git. Jangan mengirim isinya lewat chat.

## Menyiapkan di produksi (dilakukan oleh pemilik)

1. Vercel → project → **Storage** → buat **Blob** store dengan akses **Public**, hubungkan ke project, dan centang *Add a read-write token env var*
   (menambahkan `BLOB_READ_WRITE_TOKEN`).
2. Vercel → **Settings → Environment Variables**: tambahkan `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `ADMIN_PASSCODE_HASH`,
   `ADMIN_SESSION_SECRET`, `ADMIN_DATA_KEY` (salin dari `.env.local`), untuk Production dan Preview. Tandai sebagai Sensitive.
3. Deploy. Uji dahulu di Preview. Preview dan Production yang memakai store yang sama juga berbagi data yang sama.
4. Buka dashboard, tekan **Impor semua project** satu kali. Website publik tetap sama; setelah itu project dikelola dari dashboard.

Tanpa langkah 1–2, website publik tampil seperti biasa dan login admin menjawab "belum dikonfigurasi".

## Perlu diketahui

- Perubahan tampil di website publik paling lambat sekitar 5 menit (daftar di-cache agar hemat kuota).
- Kuota Blob paket Hobby: 10.000 operasi ringan dan 2.000 operasi berat (simpan/unggah/gagal login) per bulan. Jika habis, Vercel memblokir
  Blob sampai 30 hari. Percobaan login massal dari banyak IP bisa menghabiskannya: tambahkan aturan rate limit untuk `/api/admin` di Vercel Firewall.
- Setelah diimpor, perubahan data project di `js/content.js` tidak lagi dipakai (yang dipakai data dashboard).
- Jika penyimpanan sedang gagal, website menampilkan `js/content.js` (termasuk project yang sudah disembunyikan atau dihapus di dashboard).
- Teks tetap seperti "Six feeds, six moods" tidak ikut menghitung ulang jumlah project. Teks baru tidak diterjemahkan otomatis ke ID.
- `ADMIN_DATA_KEY` jangan diganti: data tersimpan dikunci dengan kunci itu. Untuk mengakhiri semua sesi, ganti `ADMIN_SESSION_SECRET`.
- Gambar yang diunggah bersifat publik (siapa pun yang tahu alamatnya bisa membukanya). Daftar project dienkripsi.

## Mencabut fitur ini sepenuhnya

1. Hapus folder `admin/`, `api/`, file `js/projects-apply.js`, `tools/admin-setup.mjs`, dan `package.json`.
2. `index.html`: hapus dua baris `/api/content` dan `js/projects-apply.js`.
3. `vercel.json`: hapus dua rewrite `Adminnya-Blancanvas`, blok `functions`, dan kembalikan `"installCommand": ""`.
4. `tools/serve.mjs`: hapus blok bertanda `admin`. `.gitignore`: hapus `.admin-data/`.
5. Vercel: hapus lima variabel `ADMIN_*` dan Blob store.

Jika project sudah diubah lewat dashboard, pindahkan dulu perubahan itu ke `js/content.js`; tanpa itu website kembali ke isi `js/content.js`.
