# Memasukkan proyek Feed Design asli

Satu proyek = satu folder gambar + satu entry di `js/content.js` (blok `REAL_FEEDS`, sekitar baris 368).

1. Buat folder `assets/projects/<nama-proyek>/` dan taruh semua gambar di sana:
   - satu cover 1080 × 1350 px (4:5). Boleh salah satu post (tulis nama post itu di `cover`; post tampil sekali di tempatnya) atau file terpisah seperti `cover.jpg`
   - satu gambar per post, dengan angka di nama file: `FEED 01.jpg`, `Feed 02.jpg`, `feed 03.jpg`, … `FEED 10.jpg`
2. Post carousel: beberapa file dengan nomor post yang sama dan nomor slide sesudahnya, misalnya `FEED 03 - 1.jpg`, `FEED 03 - 2.jpg`, `FEED 03 - 3.jpg`.
3. Salin seluruh entry `fresli-juice` di `REAL_FEEDS`, beri koma, lalu isi `slug`, `title`, `sector`, `folder`, `cover`, `posts` (daftar nama file, urutannya boleh acak), `spark`, `mess`, `tools`. `magic` dan `remarks` boleh dikosongkan: bagian yang kosong tidak tampil. Pakai `showcase: true` supaya proyek punya kartu di "A Few Feed Faves" (maksimal empat kartu).
4. Urutan galeri ditentukan angka pada nama file (huruf besar/kecil tidak berpengaruh, 9 selalu sebelum 10). Cover yang file terpisah jadi gambar pertama di View Detail; cover yang juga post tidak ditambahkan dua kali.
5. Jalankan `node build.mjs`, lalu cek di `http://localhost:4173` (`node tools/serve.mjs`).

Entry `fresli-juice` memakai 12 gambar uji dan teks placeholder; ganti dengan yang asli. Aturan penamaan diuji oleh `tests/feed-files.test.mjs` (`node --test tests/feed-files.test.mjs`).
