# Dashboard Blancanvas (admin.blancanvas.id)

Tempat owner mengelola semua proyek portfolio dan konten situs. Tombol Publish mengubahnya menjadi commit di `develop`, pull request ke `main`, lalu merge setelah checks lulus.

## Cara kerjanya

| Bagian | Tempat |
| --- | --- |
| Proyek yang tampil di situs (satu-satunya sumber) | `js/projects-data.js` |
| Konten situs selain proyek (sekarang: Kontak, Where I’ve Been, Build Your Brief, dan Behind The Canvas) | `js/site-data.js` |
| Font dan warna dashboard, serta daftar bagian dan kolom yang bisa diedit | `admin/kit.mjs` |
| Proyek yang diarsipkan (tidak ikut terkirim ke pengunjung) | `content/archive.json` |
| Gambar proyek | `assets/projects/<kategori>-<slug>/` (proyek lama tetap di foldernya). Slug boleh sama antar kategori, tidak boleh sama di kategori yang sama |
| Akun owner, draft, upload yang belum terbit, status publish | Vercel Blob **private** (lokal: `.admin-data/`), file statusnya dienkripsi dengan `ADMIN_DATA_KEY` |
| API | `api/admin.mjs` dan `admin/server/` |
| Tampilan | `admin/ui/` |

Repo ini publik. Draft dan secret tidak pernah masuk Git; yang masuk hanya proyek yang dipublish. Data `archive.json` dan gambar proyek yang diarsipkan juga tetap terlihat di repo.

## Setup (sekali, oleh owner)

### 1. Vercel, project `portfolio-blancanvas`

1. **Storage → Create Database → Blob**, akses **Private**, hubungkan ke project ini untuk environment **Production** saja. Vercel mengisi `BLOB_READ_WRITE_TOKEN` atau `BLOB_STORE_ID` sendiri. Jangan pakai store lama yang Public.
2. Di komputer, jalankan `node tools/admin-env.mjs production`. File `.env.admin-production` berisi tiga nilai acak. Masukkan ketiganya di **Settings → Environment Variables**, environment **Production** saja, tandai **Sensitive**:

| Variabel | Isi |
| --- | --- |
| `ADMIN_DATA_KEY` | Kunci data. Simpan cadangannya: kalau diganti, akun dan draft tidak bisa dibuka lagi |
| `ADMIN_SESSION_SECRET` | Kunci cookie login |
| `ADMIN_SETUP_TOKEN` | Kode untuk membuka setup akun |
| `GITHUB_APP_ID` | Dari langkah 2 |
| `GITHUB_APP_INSTALLATION_ID` | Dari langkah 2 |
| `GITHUB_APP_PRIVATE_KEY` | Seluruh isi file `.pem` dari langkah 2 |

3. Pastikan **Settings → Environment Variables → Automatically expose System Environment Variables** aktif. Status Live memakainya untuk mengenali versi yang tayang.
4. **Settings → Domains → Add** `admin.blancanvas.id`, environment Production.

### 2. GitHub App

Buat dari akun atau organisasi `blancanvaslab`: **Settings → Developer settings → GitHub Apps → New GitHub App**.

- Homepage: `https://admin.blancanvas.id`. Matikan **Webhook → Active**.
- **Repository permissions**: Contents *Read and write*, Pull requests *Read and write*, Actions *Read and write* (menjalankan ulang check), Checks *Read-only*, Commit statuses *Read-only*, Metadata *Read-only*. Selain itu *No access*.
- **Where can this app be installed**: Only on this account.
- Setelah jadi: catat **App ID**, buka **Credentials → Key pairs** dan buat private key (file `.pem` terunduh), lalu **Install App → Only select repositories → `portfolio-blancanvas`**. Angka di akhir alamat halaman instalasi adalah **Installation ID**.
- Di komputer: `node tools/admin-github.mjs <App ID> <Installation ID>`. Perintah ini mencoba kuncinya ke GitHub, menambahkannya ke `.env.admin-production`, dan menyalin semua variabel. Tempel sekaligus di kolom **Key** pada **Add Environment Variable** di Vercel (Secret, Production saja).

Perubahan file `.github/workflows/` tidak bisa di-merge lewat dashboard karena App sengaja tidak diberi izin Workflows. Rilis perubahan seperti itu manual.

### 3. DNS di Hostinger

**Domains → blancanvas.id → DNS / Nameservers**: tambah record **CNAME**, name `admin`, target persis seperti yang ditampilkan Vercel setelah domain ditambahkan. HTTPS dibuat otomatis oleh Vercel. Record lain jangan diubah.

### 4. Branch protection di GitHub (disarankan)

**Settings → Rules → Rulesets → New branch ruleset** untuk `main`: Require a pull request before merging, dan Require status checks to pass dengan `checks` dan `Vercel`. Tanpa ini pun dashboard tetap menunggu kedua check tersebut. Kalau review diwajibkan, dashboard menampilkan "Menunggu review" sampai ada yang menyetujui di GitHub.

Setelah variabel terisi, lakukan **Redeploy** production supaya terbaca.

### 5. Google Search Console, untuk halaman Indexing (opsional)

Tanpa langkah ini, Indexing tetap mengecek AEO dan GEO dan mengirim ke Bing. Status indeks Google dan kiriman sitemap perlu izin sekali:

1. [Google Cloud Console](https://console.cloud.google.com): pilih atau buat project, lalu aktifkan **Google Search Console API**.
2. **IAM & Admin → Service Accounts → Create service account**, nama bebas, tanpa role. Buka akunnya, **Keys → Add key → Create new key → JSON**. Sebuah file terunduh.
3. [Search Console](https://search.google.com/search-console), properti `https://www.blancanvas.id/`: **Settings → Users and permissions → Add user**. Isi alamat email akun tadi (berakhiran `gserviceaccount.com`) dengan izin **Full**.
   Kalau muncul **email not found** (masalah di Google untuk akun layanan baru sejak April 2026), akunnya diverifikasi lewat situs: aktifkan **Site Verification API**, minta token metode FILE dengan kunci akun itu, taruh filenya di root dan di `publicEntries` (`build.mjs`), rilis, lalu panggil `siteVerification.webResource.insert` dan `sites.add`. Akunnya menjadi Owner. Blancanvas memakai cara ini: `google905f9bb73b58b372.html` jangan dihapus.
4. Vercel: tambahkan `GOOGLE_SERVICE_ACCOUNT` (Production, Sensitive) berisi seluruh isi file JSON, lalu Redeploy. Hapus file JSON dari komputer. Kunci ini tidak boleh masuk repo.

## Indexing

Halaman **Indexing** bekerja dengan dua cara: otomatis untuk halaman yang berubah begitu sebuah publish tayang, dan lewat tombol **Index Manual** untuk semua halaman di sitemap. Kodenya di `admin/server/indexing/`.

| Bagian | Yang dilakukan |
| --- | --- |
| GSC | Mengirim sitemap (dengan tanggal perubahan tiap halaman, dari `content/updated.json`) dan membaca status indeks tiap halaman. Google tidak menyediakan cara meminta indeks halaman biasa dari luar; untuk itu ada tombol **Buka di GSC**, lalu tekan **Request indexing** |
| AEO | Mengecek apakah halaman punya deskripsi dan teks sendiri (patokan dashboard: 20 kata; teks View Detail ikut dihitung), tanpa tulisan Placeholder |
| GEO | Mengecek apakah robot AI boleh masuk dan apakah data terstruktur menjelaskan pembuat, layanan, atau karyanya |
| Bing | Mengirim alamat yang baru, berubah, atau dihapus lewat IndexNow. Yang tidak berubah dilewati, sesuai aturan IndexNow |

Kotak **Semua halaman** selalu menghitung seluruh situs dari hasil cek terakhir tiap halaman. Kotak **Proses terakhir** di bawahnya menyebut halaman apa saja yang baru diproses, dan tiap baris punya jam ceknya sendiri.

**Refresh Status** hanya mengecek ulang halaman yang belum beres, misalnya untuk tahu apakah Google sudah mengindeksnya. Pengecekan yang sama berjalan otomatis sekali sehari selama ada dashboard yang terbuka.

Prosesnya maju selama dashboard terbuka, dan dilanjutkan saat dashboard dibuka lagi. Dari localhost, sitemap dan IndexNow tidak pernah dikirim.

## Akun owner

1. Buka `https://admin.blancanvas.id`. Isi kode setup (`ADMIN_SETUP_TOKEN`) dan password baru, minimal 12 karakter.
2. Scan QR dengan aplikasi authenticator, lalu isi kode enam angka yang muncul.
3. Simpan sepuluh recovery codes. Tampil sekali saja, masing-masing berlaku satu kali.

Setelah itu setup tertutup. Login berikutnya: username `alfianrhmnsyah`, password, dan kode authenticator. Sesi berlaku 8 jam. Lima percobaan gagal mengunci alamat itu 15 menit.

**Ponsel dan recovery codes hilang, atau lupa password:** ganti `ADMIN_SETUP_TOKEN` di Vercel dengan nilai acak baru (minimal 24 karakter), redeploy, lalu ulangi setup. Draft tetap ada. Setelah setup selesai, `.env.admin-production` pindahkan ke password manager.

## Mengelola proyek

- **Save Draft** hanya menyimpan di dashboard. Di Projects, setelah tersimpan kamu kembali ke daftar dan draft itu ada di paling atas. **Preview** memakai halaman situs yang asli. Situs berubah hanya setelah **Publish**.
- Urutan awal galeri dibaca dari angka di nama file: `FEED 01`, `IGS 02`, sequence `IGS 03 - 1`. Setelah itu urutannya diubah dengan menyeret gambar (di HP dan tablet: panah di bawah gambar). Tombol caption di bawah gambar membuka popup caption gambar itu.
- **Carousel** (Feed): satu carousel adalah satu desain di website, slidenya digeser di dalam gambar dan captionnya satu untuk semua slide. Galerinya punya dua bagian dengan kotak upload masing-masing: **Single feed** (tiap gambar jadi satu post, apa pun nama filenya) dan **Carousel** (semua gambar yang dipilih atau diseret jadi satu carousel, urutannya dari nama file). Di website, single feed tampil dulu, lalu carousel. Gambar baru tidak pernah menimpa slide carousel. Kalau namanya sama dengan single feed yang sudah ada, dashboard bertanya: ganti, atau tambah sebagai post baru. Dari gambar yang sudah ada: **Buat dari single feed**, lalu klik gambarnya sesuai urutan slide. **Atur slide** untuk mengubah urutan, menambah, mengeluarkan, atau memisahkannya lagi. Paling banyak 20 slide. Susunannya disimpan di kolom `carousels` di `js/projects-data.js`.
- **Batas ukuran gambar: 1 MB per gambar, 2 MB untuk screenshot Full page website.** Gambar yang lebih besar dikompres otomatis di browser saat upload: ukuran pikselnya sama, kualitasnya setinggi mungkin yang masih muat (WebP; di Safari: JPG). Hanya kalau tetap tidak muat, ukuran pikselnya ikut dikecilkan. Yang sudah di bawah batas tidak disentuh. Server menolak gambar di atas batas. Animasi (GIF) tidak dikompres supaya tetap bergerak, maksimal 4 MB. Rasio asli selalu dipertahankan. Batasnya diatur di `LIMITS` dalam `admin/server/drafts.mjs`. Simpan file asli untuk cetak atau revisi.
- **Versi ringan untuk HP:** setiap kali terbit, website otomatis membuat salinan kecil dari semua gambar proyek (`small-copies.mjs`). HP memuat salinan itu, dan gambar aslinya tetap utuh. Tidak ada yang perlu dilakukan.
- **Screenshot otomatis (proyek Web):** isi *Alamat website*, lalu **Ambil screenshot**. Server membuka website itu di browser, lalu memotret bagian atas (Homepage) dan seluruh halaman (Full page, paling banyak 20 layar). Full page diambil per section, lalu digabung: section yang menahan layar sementara isinya berganti saat di-scroll dipotret sekali untuk setiap isi, saat gerakannya sudah tenang. Layar pembuka dengan satu tombol masuk dilewati otomatis, kecuali yang menanyakan cookie, umur, atau persetujuan. Website yang seluruh isinya digambar di satu kanvas yang diam di layar (misalnya 3D) dipotret sambil di-scroll pelan-pelan, lalu dipilih adegan yang paling tenang, paling banyak 20. Website seberat itu bisa butuh sampai sekitar 2,5 menit. Layar loading ditunggu sampai hilang (paling lama sekitar 10 detik, atau 25 detik selama scroll masih dikunci animasi pembuka); kalau baru hilang setelah cover dipotret, cover dipotret sekali lagi di akhir. Hasilnya WebP dengan batas ukuran yang sama, masuk sebagai upload biasa. **Ambil ulang** di bawah Homepage hanya mengambil cover: server memotret layar pertama di beberapa saat (paling lama sekitar 50 detik), lalu kamu memilih yang pas. **Ganti** dan **Ambil ulang** sama-sama membuka jendela untuk menggeser dan memperbesar gambar (16:10); cover lama baru berubah setelah **Pakai gambar ini**. GIF dan WebP bergerak langsung dipasang tanpa dipotong. **Download** menyimpan keduanya sebagai ZIP berisi satu folder, selama belum terbit. Hanya alamat publik yang bisa dibuka. Website yang butuh login atau menolak browser otomatis perlu di-screenshot manual. Kodenya `admin/server/shot.mjs`, jalan di function sendiri (`api/shot.mjs`); di komputer memakai Google Chrome yang terpasang.
- Semua caption diisi lewat popup yang dibuka dari galeri. **Caption Bersama** (kartu di bawah gambar) berlaku untuk semua gambar di proyek itu yang tidak punya caption khusus. Bagian kosong tidak tampil. **+ Indonesia** di atas popup membuka kolom terjemahan. Teks yang belum punya bahasa Indonesia disebut di halaman Publish dan ditanyakan sekali sebelum terbit; tetap boleh dipublish, dan di halaman `/id` teks itu tampil dalam bahasa Inggris. Teks yang memang sama di dua bahasa (nama produk): isi kolom Indonesianya dengan teks yang sama. Industry dipilih dari empat pilihan utama atau ditulis lewat Other, selalu huruf kapital. Yang ditulis lewat Other tidak masuk ke daftar pilihan.
- Tombol **(i)** di samping nama bagian atau kolom berisi penjelasannya: arahkan mouse atau ketuk. Di `admin/kit.mjs` teksnya adalah `hint`.
- **Caption khusus**: tekan **Isi caption** di bawah gambarnya, lalu isi kolom di popup. Begitu satu kolom terisi, gambar itu memakai captionnya sendiri; kalau semua kolom dikosongkan, kembali ke Caption Bersama. Isian baru tersimpan setelah Save Draft.
- Dua link opsional di Feed dan Instastory (harus https). **Link sosmed atau website klien** di Informasi proyek berlaku untuk seluruh proyek dan jadi tombol "Visit client". **Link postingan** (Instastory: **Link story**) ada di popup caption tiap gambar, langsung ke postingan itu, dan jadi tombol "See it live" di gambar itu saja. Mengisinya tidak mengubah caption gambar.
- **Hapus** selalu bertanya dulu. Draft yang belum pernah terbit langsung hilang permanen. Proyek yang sudah terbit ditandai "Akan dihapus" dan baru hilang setelah dipublish; sebelum itu ada **Batal hapus**. File gambarnya tetap ada di repo karena bagian lain situs bisa memakainya.
- **Archive** proyek yang sudah terbit berlaku setelah dipublish. **Restore** mengembalikannya dengan data dan gambar yang sama.
- **Batalkan** di halaman Publish membatalkan perubahan yang dicentang, setelah bertanya dulu. Arsip, hapus, dan restore hanya dicabut tandanya; hasil edit dan draft baru dihapus permanen.
- Beranda butuh minimal satu proyek Feed di "A Few Feed Faves" (paling banyak empat), satu Instastory, dan satu Web di Web Chapters. Publish ditolak kalau aturan ini dilanggar.

## Status Publish

| Status | Artinya |
| --- | --- |
| Menyimpan perubahan, Menyiapkan rilis | Commit ke `develop`, lalu pull request `develop` → `main` |
| Butuh konfirmasimu | `develop` berisi commit lain yang akan ikut tayang. Periksa daftarnya dulu |
| Sedang diperiksa | `checks` (Pemeriksaan isi website) dan `Vercel` (Menyiapkan website) sedang berjalan untuk commit itu. Check yang tidak wajib tidak ditampilkan |
| Siap dirilis | Semua check lulus, sebentar lagi di-merge |
| Menunggu persetujuan | Aturan repo meminta persetujuan di GitHub |
| Gagal dipublish | Alasannya ditampilkan. **Coba lagi** melanjutkan commit dan PR yang sama |
| Sebentar lagi tayang | Sudah di `main`, deployment berjalan |
| Sudah tayang | `blancanvas.id` sudah memakai versi yang memuat perubahan |

Proses maju selama dashboard terbuka. Kalau ditutup, proses berhenti sementara dan lanjut saat dibuka lagi.

## Mencoba di komputer

`node tools/admin-env.mjs` sekali, `npm install`, lalu `node tools/serve.mjs` dan buka <http://localhost:4173/admin>. Tanpa GitHub App, draft dan preview jalan, Publish nonaktif. Tes: `node --test tests/*.test.mjs` (GitHub-nya tiruan di memori).
