# USI — Laporan akhir pemantauan 20 Desember 2026

## Temuan dan perbaikan terarah — 22 Desember 2026 WIB

### Indeks dan akses

Snapshot terarsip menunjukkan 15 URL: 1 terindeks, 8 ditemukan tetapi belum
terindeks, 6 belum dikenal Google, 0 kesalahan indeks yang dilaporkan. Dibanding
21 Desember (1/10/4), perubahan bersih belum dikenal adalah +2. Status inspeksi
dapat berubah setelah snapshot; ini bukan bukti penalti atau kegagalan crawl.
Lima berubah dari ditemukan menjadi belum dikenal: Fresli Juice, Mandailing
Estate Coffee, /story-works, Cuthief dan Doomspy. Tiga berubah dari belum dikenal
menjadi ditemukan: PT Kedai Rakyat Sumber Berkat pada feed dan story, serta
/all-works. Tidak ada tindakan pengiriman ulang yang diperlukan.

Pemeriksaan produksi atas empat kategori dan empat proyek prioritas memperoleh
HTTP 200, canonical yang sesuai, URL sitemap yang konsisten, tautan HTML awal
dan tampilan interaktif yang berfungsi. Robots mengizinkan akses; URL proyek
yang tidak dikenal mengembalikan 404. Tidak ada bukti soft 404 atau alasan
spesifik penolakan dari Google. Inspeksi URL nonindeks tidak memberikan
status fetch atau canonical Google yang dapat dipakai untuk menyimpulkan
penyebab. Tidak ada pengiriman ulang URL yang tidak berubah.

Metadata beberapa proyek memuat catatan `Placeholder: write`. Metadata
description dan Open Graph kini memakai nama proyek dan kategori yang sudah
ada bila catatan tersebut terdeteksi, baik pada HTML awal maupun navigasi
klien. Isi yang terlihat dan desain tetap dipertahankan. Ini memperbaiki sinyal
metadata, belum terbukti sebagai penyebab status indeks. Penggantian catatan
yang terlihat memerlukan persetujuan pemilik.

### Visibilitas dan peluang

Baseline Google final 20 Desember: 4 klik, 22 impresi, CTR 18,18%, posisi
rata-rata 2,59. Halaman beranda memperoleh data yang teramati. Kueri
blancanvas 3 klik/13 impresi, blank canvas 1/2, blikanvas 0/3. Kueri lain
dapat dianonimkan. Volume ini terlalu kecil untuk menyimpulkan tren ranking.
Berikut usulan komersial, bukan ranking atau volume terverifikasi:

| Layanan | Usulan kueri | Halaman yang sudah ada |
| --- | --- | --- |
| Feed | jasa desain feed Instagram | /feed-works |
| Story | jasa desain Instagram Story | /story-works |
| Web | jasa pembuatan website | /web-works |
| Carousel | jasa desain carousel Instagram | /feed-works |
| Media sosial | jasa desain media sosial | /feed-works |
| Poster | jasa desain poster | /#services |
| Kartu nama | jasa desain kartu nama | /#services |
| Custom | jasa desain custom | /#services |

Kategori memiliki heading dan tautan proyek pada HTML awal. Pemetaan ini
memerlukan evaluasi data berikutnya; tidak ada halaman, artikel, atau teks
layar baru yang diterbitkan.

### Bing

GetUserSites mengonfirmasi properti https://www.blancanvas.id/ dan akses API
berhasil. GetRankAndTrafficStats, GetQueryStats dan GetPageStats merespons
HTTP 200 dengan daftar kosong. Tidak ada bukti kegagalan autentikasi,
properti keliru, atau endpoint tidak didukung pada pemeriksaan ini.
Keterlambatan pelaporan versus tidak adanya data belum dapat dibedakan tanpa
memeriksa antarmuka Bing. Bukti crawl tidak menetapkan status indeks.

### Jadwal dan arsip

- [Primary](https://github.com/blancanvaslab/portfolio-blancanvas/actions/runs/51012908192):
  event schedule pada main dibuat dan dimulai 15.39.17 WIB; job mulai 15.39.32,
  pemeriksaan 15.39.48–15.41.35, performa 15.41.35–15.41.37, HTML dibuat
  15.41.39, Gmail menerima 15.41.48, job selesai 15.41.49 dan workflow
  selesai 15.42.02. Semua waktu WIB. Gmail menerima pesan; penempatan inbox
  tidak dapat dibuktikan dari API pengiriman.
- [Watchdog](https://github.com/blancanvaslab/portfolio-blancanvas/actions/runs/51020245716):
  dibuat dan dimulai 16.17.40 WIB, job mulai 16.17.46, gate menemukan laporan
  terkirim 16.17.54 dan melewati pengiriman; workflow selesai 16.18.09.
- Keterlambatan terjadi sebelum event terlihat, sekitar 6 jam 39 menit untuk
  primary dan 6 jam 48 menit untuk watchdog. Tidak ada timestamp antrean
  terpisah atau penyebab internal scheduler yang tersedia. GitHub
  mendokumentasikan kemungkinan keterlambatan saat beban tinggi, terutama
  awal jam. Waktu eksekusi dan pelaporan tidak menjelaskan selisih tersebut.
- Jadwal tetap 09.00 dan 09.30 WIB. Usulan 09.07 dan 09.37 WIB
  (`7 2 * * *` dan `37 2 * * *` UTC) memerlukan persetujuan pemilik.
  Watchdog dan pencegahan duplikat tetap aktif.
- Folder Desember privat telah diperiksa melalui Drive API: JSON dan CSV
  berada pada parent yang benar, dibuat 21 Desember 03.24 WIB dan diperbarui
  22 Desember sekitar 15.41.48 dan 15.41.46 WIB. JSON memuat run 21 dan
  22 Desember dengan marker pengiriman 22 Desember; CSV memuat 15 baris
  Google, tanggal data terbaru 20 Desember. File lama diperbarui, bukan
  file baru setiap hari. ID file disampaikan melalui percakapan agar tidak
  dipublikasikan dalam repo.

### Laporan harian

Tampilan HTML harian menggunakan ringkasan dan kartu KPI berbahasa Indonesia.
Detail URL ditampilkan saat status berubah atau ada masalah; bukti per URL
disimpan dalam riwayat JSON untuk run berikutnya. Data performa opsional yang
kosong tidak memicu status kritis. Ringkasan mingguan dan PDF bulanan tetap
menggunakan alur yang ada. Kutipan AI tetap belum terverifikasi. Pengujian
lokal tidak mengirim email. Verifikasi rilis dicatat dalam percakapan.

**Implementasi lokal terverifikasi.** Uji proses baru tanpa terminal berhasil mengakses Keychain dan kedua API. Eksekusi pada waktu jadwal berikutnya masih perlu diamati.

## Hasil API

Pemeriksaan 2026-12-20T18:41:21+0700 menemukan 15 URL. Google berhasil memperbarui token dan mengembalikan 15 hasil inspeksi. Bing mengembalikan 15 hasil GetUrlInfo. Tidak ada kesalahan API pada uji akhir.

Google melaporkan 1 URL terindeks, 11 ditemukan tetapi belum terindeks, dan 3 tidak dikenal. Hasil menggambarkan versi indeks saat inspeksi. Bing menyediakan bukti penemuan dan crawl. Nilai IsPage tidak menetapkan status indeks.

| URL | Google | Bukti Bing |
| --- | --- | --- |
| [https://www.blancanvas.id/](https://www.blancanvas.id/) | Submitted and indexed | Tanggal crawl tersedia |
| [https://www.blancanvas.id/feed-works](https://www.blancanvas.id/feed-works) | Discovered - currently not indexed | Tidak diketahui |
| [https://www.blancanvas.id/feed-works/fresli-juice](https://www.blancanvas.id/feed-works/fresli-juice) | Discovered - currently not indexed | Tidak diketahui |
| [https://www.blancanvas.id/feed-works/pt-indra-mulya](https://www.blancanvas.id/feed-works/pt-indra-mulya) | Discovered - currently not indexed | Tidak diketahui |
| [https://www.blancanvas.id/feed-works/kedai-rakyat-sumber-berkat](https://www.blancanvas.id/feed-works/kedai-rakyat-sumber-berkat) | Discovered - currently not indexed | Tidak diketahui |
| [https://www.blancanvas.id/feed-works/mandailing-estate-coffee](https://www.blancanvas.id/feed-works/mandailing-estate-coffee) | Discovered - currently not indexed | Tidak diketahui |
| [https://www.blancanvas.id/story-works](https://www.blancanvas.id/story-works) | Discovered - currently not indexed | Tidak diketahui |
| [https://www.blancanvas.id/story-works/kedai-rakyat-stories](https://www.blancanvas.id/story-works/kedai-rakyat-stories) | URL is unknown to Google | Tidak diketahui |
| [https://www.blancanvas.id/web-works](https://www.blancanvas.id/web-works) | Discovered - currently not indexed | Tidak diketahui |
| [https://www.blancanvas.id/web-works/cuthief](https://www.blancanvas.id/web-works/cuthief) | Discovered - currently not indexed | Tidak diketahui |
| [https://www.blancanvas.id/web-works/pigogo](https://www.blancanvas.id/web-works/pigogo) | Discovered - currently not indexed | Tidak diketahui |
| [https://www.blancanvas.id/web-works/slownobi](https://www.blancanvas.id/web-works/slownobi) | Discovered - currently not indexed | Tidak diketahui |
| [https://www.blancanvas.id/web-works/chicken-rekt](https://www.blancanvas.id/web-works/chicken-rekt) | URL is unknown to Google | Tidak diketahui |
| [https://www.blancanvas.id/web-works/doomspy](https://www.blancanvas.id/web-works/doomspy) | Discovered - currently not indexed | Tidak diketahui |
| [https://www.blancanvas.id/all-works](https://www.blancanvas.id/all-works) | URL is unknown to Google | Tidak diketahui |

Bing mengembalikan HTTP 400 untuk `/feed-works/pt-indra-mulya` pada hasil awal. Permintaan ulang langsung berhasil dengan HTTP 200, dan uji akhir juga berhasil. Penyebab awal belum diketahui. Monitor mencoba ulang sekali untuk HTTP 400. Respons API yang berhasil tidak memastikan halaman terindeks.

Tanggal Bing tahun 1 dan HTTP status 0 dinormalisasi menjadi tidak diketahui. Hanya satu URL memiliki tanggal crawl, 14 URL belum memiliki bukti tanggal yang valid. Seluruh verdict indeks Bing tetap tidak diketahui.

## Implementasi dan pengujian

- `tools/usi-monitor.py` memakai kredensial Keychain yang sudah tersedia. Tidak ada kredensial di laporan atau berkas sumber. Hasil lokal disimpan di `.admin-data/usi-monitor.json`, yang diabaikan Git.
- Uji setara tugas terjadwal memakai proses baru tanpa TTY dan tanpa input, dengan lingkungan minimal. Uji selesai dengan kode 0 dan 15 hasil untuk masing-masing API. Akses Keychain dan jaringan memerlukan eksekusi lokal yang diizinkan. Sandbox bawaan tidak dapat membaca Keychain.
- Lima pengujian otomatis lulus untuk nilai Bing kosong, bukti crawl, percobaan ulang HTTP 400, deteksi URL baru/berubah/dihapus, dan fingerprint halaman.
- Deteksi perubahan membandingkan daftar sitemap dan metadata/katalog HTML yang dirender server. Penghapusan dari sitemap diperiksa melalui respons URL. Perubahan aset saja atau konten yang hanya muncul di JavaScript mungkin tidak terdeteksi. Perubahan HTML beranda dapat memicu pembaruan beranda.
- Tidak ada perubahan proyek pada uji akhir. Pengiriman URL otomatis dan deployment tetap dinonaktifkan.

## Jadwal dan pemantauan eksternal

Tugas **Monitor Blancanvas search discovery** tetap ACTIVE setiap hari pukul 09.00 waktu lokal, ID `cf3fdadf-86ab-4561-a134-7cf3be6aa37b`. Konfigurasi tugas yang sama diperbarui dan diperiksa. Tidak ada tugas duplikat. Instruksi meminta eksekusi lokal melalui izin yang disetujui jika sandbox membatasi akses. Persetujuan otomatis dan akses pada eksekusi terjadwal nyata bergantung pada lingkungan aplikasi. Jika ditolak, tugas harus melaporkan hambatan.

Tugas juga memeriksa robots, canonical dan akses crawler simulasi, serta mencari bukti publik pengindeksan dan kutipan AI bila alat tersedia. Pencarian publik untuk Blancanvas dan Cuthief pada pemeriksaan ini tidak mengembalikan hasil. Kutipan AI belum terverifikasi. Akses crawler simulasi tidak membuktikan kunjungan crawler asli atau kutipan AI.

## Tindak lanjut

Pantau pemrosesan Google untuk 14 URL yang belum terindeks atau belum dikenal dan bukti Bing yang belum tersedia. Periksa hasil eksekusi 09.00 berikutnya untuk memastikan izin lokal tetap tersedia. Tinjau kegagalan otorisasi jika token dicabut atau kedaluwarsa. Tidak diperlukan pengiriman sitemap berulang.

## Riwayat rilis


PR [#6](https://github.com/blancanvaslab/portfolio-blancanvas/pull/6) merilis metadata katalog, canonical, sitemap, robots dan identitas situs. PR [#7](https://github.com/blancanvaslab/portfolio-blancanvas/pull/7) merilis file verifikasi Google dan key IndexNow. PR [#8](https://github.com/blancanvaslab/portfolio-blancanvas/pull/8) mencatat hasil rilis. Pemeriksaan produksi sebelumnya menemukan 15 URL merespons HTTP 200 dan URL proyek tidak dikenal merespons 404. Build dan empat tes lulus. Tidak ada perubahan situs atau deployment baru pada pemeriksaan ini.

## Referensi

- [Google URL Inspection API](https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect)
- [Google OAuth scopes](https://developers.google.com/webmaster-tools/v1/how-tos/authorizing)
- [Bing API access](https://learn.microsoft.com/bingwebmaster/getting-access)
- [Bing GetUrlInfo](https://learn.microsoft.com/en-us/dotnet/api/microsoft.bing.webmaster.api.interfaces.iwebmasterapi.geturlinfo)

## Migrasi GitHub Actions — 20 Desember 2026

Implementasi cloud disiapkan di `.github/workflows/usi-monitor.yml`. Pengujian lokal mode cloud berhasil untuk 15 URL Google dan Bing, enam agen crawler simulasi, serta enkripsi dan dekripsi state. Tujuh tes monitor dan delapan tes proyek lulus. Build berhasil.

Workflow memakai runner Ubuntu standar dan jadwal 09.00 Asia/Jakarta. Repository terlihat publik. Menurut dokumentasi GitHub, menit runner standar pada repositori publik gratis. Penyimpanan artifact mengikuti kuota akun dan dapat menimbulkan biaya di luar kuota. Workflow menggunakan artifact terenkripsi berukuran kecil dengan retensi terbatas. Tidak ada runner atau layanan berbayar yang diaktifkan.

**Status migrasi** masih menunggu otorisasi GitHub CLI, konfigurasi Secrets, dan verifikasi run GitHub-hosted. Tugas Codex lokal tetap aktif sampai run cloud berhasil. Petunjuk operasional tersedia di [USI_CLOUD.md](USI_CLOUD.md).

### Hasil hosted sementara

- Commit `8a0ea39` berada di develop dan [PR #9](https://github.com/blancanvaslab/portfolio-blancanvas/pull/9) berstatus draft.
- [Vercel Preview](https://portfolio-blancanvas-git-develop-blancanvas1.vercel.app) berstatus Ready dan halaman dapat dibuka.
- [Run GitHub Actions pertama](https://github.com/blancanvaslab/portfolio-blancanvas/actions/runs/50662007469) gagal pada langkah monitoring. Secrets belum dikonfigurasi, sehingga hasil API hosted belum dapat diverifikasi.
- Otorisasi GitHub CLI diperlukan untuk transfer Secrets secara aman. Jalankan `gh auth login --hostname github.com --git-protocol ssh --web` dan selesaikan otorisasi. Setelah itu skrip `tools/usi-cloud-setup.py` dapat memindahkan kredensial yang sudah ada dari Keychain.
- Tugas Codex lokal tetap aktif. Tunggu run hosted yang sukses sebelum menonaktifkannya.

### Verifikasi GitHub-hosted

- Ketujuh Actions Secrets dikonfigurasi langsung dari Keychain melalui GitHub CLI tanpa menampilkan nilainya.
- [Run hosted develop](https://github.com/blancanvaslab/portfolio-blancanvas/actions/runs/50662007469) percobaan kedua sukses. Runner Ubuntu mengembalikan 15 hasil Google dan 15 hasil Bing, tanpa kesalahan URL. Enam pemeriksaan crawler simulasi dijalankan.
- Artifact terenkripsi berhasil diunduh dan didekripsi dengan autentikasi AES-GCM. Pengiriman IndexNow dinonaktifkan pada develop dan akan diperiksa pada main.
- PR #9 siap dilanjutkan setelah pemeriksaan repository. Verifikasi run main dan penghentian tugas lokal dicatat setelah selesai.

### Hasil akhir migrasi hosted — 21 Desember 2026 WIB

- [PR #9](https://github.com/blancanvaslab/portfolio-blancanvas/pull/9) telah digabung ke `main` setelah Preview dan pemeriksaan Vercel berhasil. Tidak ada perubahan desain atau optimasi situs dalam migrasi ini.
- [Run main pertama](https://github.com/blancanvaslab/portfolio-blancanvas/actions/runs/50663761692) berhasil dengan 15 hasil Google, 15 hasil Bing, dan tanpa kesalahan URL. Kepemilikan IndexNow terverifikasi dan tidak ada URL berubah untuk dikirim.
- [Run main berikutnya](https://github.com/blancanvaslab/portfolio-blancanvas/actions/runs/50664100905) berhasil memulihkan state terenkripsi dari artifact sebelumnya dan kembali memperoleh 15 hasil per API tanpa kesalahan URL. Enam pemeriksaan crawler simulasi dijalankan. Kutipan AI tetap belum terverifikasi.
- Tugas Codex lokal yang sama telah dijeda setelah verifikasi hosted. Tidak ada tugas duplikat. Runner GitHub mengakses API dan state tanpa Keychain, Mac, atau Codex. Jadwal aktif setiap hari pukul 09.00 Asia/Jakarta. Eksekusi otomatis pertama belum diamati dan GitHub dapat menunda jadwal.
- Secrets disimpan di GitHub Actions. Artifact state dan laporan dienkripsi. Notifikasi kegagalan menggunakan issue GitHub. Tidak ada infrastruktur berbayar yang diaktifkan.
- **Batas otorisasi Google saat migrasi awal**. Aplikasi OAuth lama berstatus External / Testing dan memiliki batas token tujuh hari. Batas ini telah ditangani melalui aplikasi Personal di bagian berikut. Bing dan IndexNow tidak bergantung pada token Google.
- Hasil crawl Bing yang tidak tersedia tetap tidak diketahui. Hasil inspeksi API tidak memastikan seluruh URL terindeks. Deteksi perubahan dan pengiriman IndexNow berlaku sesuai dukungan yang dijelaskan di [USI_CLOUD.md](USI_CLOUD.md).

### Otorisasi Google Personal terverifikasi — 21 Desember 2026 WIB

- Google Auth Platform mengonfirmasi tipe pengguna **Personal** untuk akun pemilik Blancanvas. Search Console API diaktifkan pada proyek baru. Consent satu kali selesai dengan scope `webmasters.readonly` saja.
- Refresh token berhasil diuji dan API mengembalikan akses `siteOwner` untuk properti Blancanvas. Tiga Google Actions Secrets diperbarui melalui input aman GitHub CLI. Kredensial tidak dicatat di repository atau laporan.
- [Run hosted main](https://github.com/blancanvaslab/portfolio-blancanvas/actions/runs/50669428644) sukses. State terenkripsi dipulihkan dan disimpan kembali, refresh Google berhasil, 15 hasil Google dan 15 hasil Bing diterima tanpa kesalahan URL. IndexNow memverifikasi kepemilikan dan tidak menemukan perubahan untuk dikirim.
- Menurut [dokumentasi Google](https://support.google.com/cloud/answer/15544987), aplikasi Personal bebas dari kedaluwarsa token uji tujuh hari. Token tetap dapat dicabut atau menjadi tidak berlaku karena kebijakan Google. Pantau notifikasi kegagalan.
- Jadwal GitHub tetap 09.00 Asia/Jakarta, integrasi Bing dan IndexNow tetap aktif, dan tugas Codex lokal tetap dijeda. Kutipan AI masih belum terverifikasi. Tidak ada deployment situs untuk perubahan otorisasi ini.

### Integrasi pelaporan dan pengiriman — persiapan 21 Desember 2026 WIB

- Implementasi laporan PDF, JSON, HTML, pengiriman Gmail, arsip Drive privat, dan deduplikasi disiapkan pada workflow yang sama. Jadwal 09.00 WIB dan tugas lokal yang dijeda tetap dipertahankan.
- Penerima dikonfirmasi sebagai akun Blancanvas Lab. Gmail API dan Drive API diaktifkan pada proyek Personal. Otorisasi client pelaporan terpisah dan pengujian hosted masih menunggu.
- Format laporan diuji dengan data hosted terverifikasi sebelumnya. Pengiriman email dan arsip belum dinyatakan berhasil sebelum ada bukti provider. Lihat [USI_REPORTING.md](USI_REPORTING.md).

### Audit favicon Google Search — 21 Desember 2026 WIB

- Sebelum perbaikan, homepage merujuk favicon WebP pada host eksternal. Probe Googlebot dan Googlebot-Image menerima HTTP 403, meskipun browser biasa menerima 200. WebP juga tidak tercantum dalam format favicon Google Search yang didokumentasikan. Penyebab pemilihan ikon globe oleh Google sendiri tidak dapat dipastikan dari probe.
- Canonical dan `WebSite` sudah konsisten pada `https://www.blancanvas.id/` dan nama Blancanvas. Tidak ada manifest pada head. Domain tanpa `www` mengarahkan ke host canonical. Robots mengizinkan crawler.
- [PR #11](https://github.com/blancanvaslab/portfolio-blancanvas/pull/11) dirilis melalui Preview dan merge normal. Homepage kini merujuk PNG asli 180×180 dan ICO 16/32/48/64 pada host canonical. ICO dibuat dengan mengubah ukuran favicon asli tanpa mengubah desain. Sinyal `og:site_name` ditambahkan sebagai Blancanvas.
- Build dan 11 tes JavaScript lulus. Preview berhasil membuka homepage dan navigasi Feed Design. Produksi mengembalikan HTTP 200 untuk PNG dan ICO dengan `image/png` dan `image/vnd.microsoft.icon`. Byte file cocok dengan sumber lokal. Probe Googlebot dan Googlebot-Image berhasil pada kedua hostname melalui redirect ke `www`. Robots tetap mengizinkan akses.
- Search Console menerima permintaan indexing homepage dan menampilkan konfirmasi masuk antrean crawl prioritas. Tampilan favicon pada hasil Google Search belum terverifikasi berubah. Pemrosesan bergantung pada Google.
- Referensi [panduan favicon Google](https://developers.google.com/search/docs/appearance/favicon-in-search) dan [site name](https://developers.google.com/search/docs/appearance/site-names). Workflow monitoring, integrasi pencarian, Admin Studio, konten dan Master Command Kit tidak diubah dalam perbaikan ini.

### Search visibility and storage-efficient reporting — 21 December 2026 WIB

- Reused the existing USI workflow, Google Search Console read-only authorization,
  Bing Webmaster API, IndexNow, encrypted state, and paused local Codex task.
  The existing 09:00 Asia/Jakarta schedule is unchanged. No new scheduler was created.
- Reused the existing Blancanvas Daily Reporting Desktop OAuth client. The owner
  completed one-time consent for Gmail send and app-specific Drive access. The
  separate reporting credentials were stored in GitHub Actions Secrets without
  writing tokens to the repository. No new OAuth client or cloud project was created.
- Search Analytics and supported Bing traffic, query and page endpoints were
  queried on GitHub-hosted runners. The [final hosted test](https://github.com/blancanvaslab/portfolio-blancanvas/actions/runs/50675934612)
  completed successfully. Google and Bing returned no performance rows during
  the historical baseline. Search performance and keyword movement remain
  UNAVAILABLE until provider data arrives. Missing days are never counted as zero.
- The [first delivery test](https://github.com/blancanvaslab/portfolio-blancanvas/actions/runs/50675215420)
  was accepted by Gmail and verified private Drive files. The final hosted test
  reported deduplicated email delivery. Gmail acceptance does not confirm inbox
  placement. The separate reporting grant does not include mailbox read access.
- Daily HTML, weekly summaries in the same email, consolidated monthly JSON/CSV,
  and monthly PDF generation are implemented. A monthly PDF is pending finalized
  provider data for a complete month. The synthetic PDF fixture passed validation
  and measured 4,846 bytes. It was not sent as real performance data.
- The [hosted size check](https://github.com/blancanvaslab/portfolio-blancanvas/actions/runs/50675934612)
  measured 7,979 bytes for HTML, 7,855 bytes for the daily JSON preview and
  1,830 bytes for encrypted state. The initial private Drive JSON and CSV measured
  365 and 63 bytes respectively. With similar sparse data, daily HTML email traffic
  is about 239 KB/month or 2.9 MB/year. Monitoring JSON grows by roughly 365 bytes
  per run, about 11 KB/month or 133 KB/year, plus one CSV header per month.
  Actual search rows and monthly PDFs will increase storage. Encrypted artifacts
  retain 30 days and are compressed before encryption.
- Twenty-eight unit tests passed. Tests cover missing data, weighted positions,
  keyword classification, delayed months, partial failures, duplicate delivery,
  incremental CSV updates, and daily versus monthly attachments.
- AI crawler accessibility remains simulated. AI retrieval, mentions, citations
  and referrals remain UNVERIFIED without independent authorized evidence.
  Bing crawl evidence is not an indexing verdict. Search query data may be
  anonymized or truncated.
- Public website files, Admin Studio, the Master Command Kit and existing
  optimizations are unchanged. No paid infrastructure was enabled. The
  repository is public and uses standard GitHub-hosted runners, which GitHub
  documents as free for public repositories. No public Drive sharing is enabled.
- The repository variable `USI_REPORTING_ENABLED` was set to `true` after
  successful hosted verification. Scheduled delivery takes effect when this PR
  merges into main. The next expected run is 09:00 WIB on 21 December 2026.
  The first automatic run and monthly delivery remain unobserved.

### Scheduled reporting incident — 21 December 2026 WIB

**Recovered manually on GitHub Actions. Automatic execution remains unverified.**

- The workflow history contained no `schedule` events. The workflow was active
  on the actual default branch `main`, and reporting was enabled. The previous
  main run was a manual dispatch whose delivery step correctly skipped.
- The earlier email was a test. Drive contained `testDelivery` for the date
  and no `dailyDelivery` marker. Test and production markers are independent.
  The absence of a scheduled event prevented the operational report from running.
  GitHub does not expose the internal reason the event was not emitted.
  The former timezone-aware cron was valid according to
  [GitHub documentation](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).
  GitHub documents that scheduled events may be delayed or dropped under load.
- [PR #12](https://github.com/blancanvaslab/portfolio-blancanvas/pull/12) changed
  the primary schedule to the equivalent `0 2 * * *` UTC, or 09:00 WIB.
  A distinct 09:30 WIB watchdog in the same workflow checks the private
  production marker and runs only when the daily report is missing. Scheduled
  recovery is bounded to 09:30–18:00 WIB. Ambiguous prior sends require review.
  The watchdog shares GitHub's scheduler and cannot guarantee recovery if both
  events are dropped.
- [Manual production recovery](https://github.com/blancanvaslab/portfolio-blancanvas/actions/runs/50743341231)
  succeeded. Gmail accepted the daily email at approximately 13:31:55 WIB and
  Drive verified the private archive. The run inspected 15 sitemap URLs.
  Search Analytics returned one finalized day and Bing performance was
  unavailable. Neither blocked daily reporting. Gmail acceptance does not
  confirm inbox placement.
- The private December JSON and CSV were verified at 463 and 419 bytes. The
  JSON contains the recovered run and both separate sent markers. A
  [repeat recovery](https://github.com/blancanvaslab/portfolio-blancanvas/actions/runs/50743845317)
  skipped monitoring and delivery after finding the production marker.
- Thirty-one unit tests passed. The next primary schedule is 09:00 WIB on
  22 December 2026, followed by the 09:30 watchdog if needed. No automatic
  scheduled run has yet been observed after the correction.
- Existing credentials, historical reports, local pause, website, Master
  Command Kit, daily HTML, weekly summary and monthly PDF behavior are preserved.
  No paid infrastructure or additional workflow was enabled.
