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

# Memasukkan proyek Instagram Story asli

Sama dengan Feed Design, tetapi untuk gambar 9:16 dan blok `REAL_STORIES` di `js/content.js` (tepat di bawah `REAL_FEEDS`). Hasilnya muncul di showcase Story yang bergeser otomatis di beranda (section "Designed to Disappear.", gambar saja, tidak bisa diklik) dan di halaman Instastory Design. Klik kartu di halaman itu membuka View Detail yang sama dengan Feed Design.

1. Taruh gambar di `assets/projects/<nama-proyek>/`: satu gambar per story, dengan angka di nama file (`IGS 01.webp`, `Igs 02.webp`, `igs 03.webp`, … `IGS 10.webp`).
2. Story Sequence (satu kampanye berurutan): beberapa file dengan nomor story yang sama dan nomor frame sesudahnya, misalnya `IGS 03 - 1.webp`, `IGS 03 - 2.webp`; label di View Detail menjadi "Story 03 · frame 1 of 2".
3. Salin entry `kedai-rakyat-stories` di `REAL_STORIES`, beri koma, lalu isi `slug` (harus unik, jangan sama dengan slug proyek Feed), `title`, `sector`, `folder`, `cover`, `posts`, `spark`, `mess`, `tools`, serta `color`, `ink`, `accent` (warna buku). `cover` boleh salah satu story (tampil sekali, tetap di urutannya) atau file terpisah. `magic`, `remarks`, dan `tools` boleh kosong: bagian kosong tidak tampil.
4. Teks khusus satu story: `details: { 'IGS 02.webp': { headline, spark, mess, magic } }`.
5. Jalankan `node build.mjs`, lalu cek di `http://localhost:4173`.
