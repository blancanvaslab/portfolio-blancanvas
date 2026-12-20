# Audit pencarian Blancanvas

Tanggal 19 Desember 2026. Profil yang dipilih adalah Preservation, sesuai karakter portofolio interaktif dan karya visual. SEO teknis diprioritaskan, dengan AEO/GEO memakai informasi proyek yang sudah tersedia.

## Baseline dan perubahan

- P1 — HTML awal katalog memakai judul, deskripsi dan canonical beranda. Metadata khusus baru muncul setelah JavaScript berjalan. Kini `api/search.mjs` dan `search-pages.mjs` menghasilkan metadata, heading, deskripsi dan tautan proyek dalam HTML awal. Router tetap menggambar tampilan interaktif. Risiko utama adalah ketergantungan respons katalog pada fungsi Vercel.
- P1 — Tidak ada sitemap atau robots dalam repo. `/sitemap.xml` kini memakai URL canonical dari katalog publik, termasuk perubahan dashboard yang terlihat. `/robots.txt` merujuk sitemap tanpa menambahkan larangan crawler. Tidak ada lastmod buatan.
- P2 — URL proyek melalui All Work memiliki canonical sendiri. `js/catalog.js` kini menunjuk canonical kategori, konsisten dengan HTML awal dan sitemap. Deskripsi file memakai deskripsi file jika tersedia.
- `vercel.json` mengarahkan katalog dan sitemap ke fungsi pencarian. `tools/serve.mjs` menyediakan jalur pengujian lokal yang sama. `build.mjs` memvalidasi hasil render seed dan menulis robots ke dist. `tests/search-pages.test.mjs` memeriksa canonical, data publik, escaping dan penolakan rute.
- Halaman proyek tetap memakai data `js/content.js` atau daftar terbit dashboard. Proyek tersembunyi dari dashboard dikecualikan dari sitemap dan endpoint katalog. Aliases All Work tetap dapat dibuka dengan canonical kategori.

## AEO dan GEO

Pertanyaan yang sudah terbantu oleh konten saat ini meliputi jenis desain yang ditampilkan dan contoh karya per kategori. Detail proses dan konteks setiap karya masih beragam. Untuk memperkuat jawaban, pemilik dapat menambahkan tujuan, peran, dan hasil proyek yang benar-benar dapat dipublikasikan melalui dashboard. Tidak ada fakta atau klaim baru yang diterbitkan dalam perubahan ini.

HTML awal kini menyediakan konteks dan tautan yang dapat dibaca tanpa menjalankan JavaScript. Visibilitas dan kutipan AI tetap perlu bukti aktual. Benchmark yang disarankan menggunakan pertanyaan “Apa itu Blancanvas?” dan “Contoh portofolio desain Instagram Story?” dalam bahasa Indonesia dan Inggris, dengan tanggal, wilayah, platform, mode pencarian, serta URL kutipan dicatat.

## Validasi dan batasan

- `node build.mjs` lulus. `node --test tests/search-pages.test.mjs` lulus.
- Browser lokal membuka katalog dan URL proyek; pemeriksaan desktop dan viewport 390 × 844 tidak menemukan error konsol pada halaman proyek yang diuji. Sitemap lokal terbaca sebagai XML.
- Domain produksi tidak dapat diakses dari lingkungan audit. Status HTTP produksi, konfigurasi CDN/WAF, performa lapangan dan hasil deploy Vercel belum terverifikasi. Pemeriksaan rewrite Vercel belum diuji di deployment.
- Google Search Console dan Bing Webmaster Tools belum terhubung. Status indeks, crawl, dan kutipan Google/Gemini, Bing/Copilot, ChatGPT, serta Perplexity belum terverifikasi. Tidak ada URL yang disubmit.
- Robots lokal tidak membatasi crawler. Akses nyata OAI-SearchBot dan PerplexityBot perlu diuji pada produksi. Kebijakan pelatihan GPTBot tetap keputusan pemilik.
- Tidak ada scheduler eksternal yang diaktifkan. Validasi build berjalan saat build dijalankan. Setelah rilis yang disetujui, periksa sitemap dan URL utama, lalu gunakan Search Console dan Bing Webmaster Tools untuk pemantauan setelah 1, 3, dan 7 hari.

## Tindakan dan pemulihan

Rilis melalui alur develop → Preview → PR main sesuai instruksi proyek. Setelah produksi terverifikasi, daftarkan sitemap di Search Console dan Bing Webmaster Tools. IndexNow memerlukan verifikasi kepemilikan dan otorisasi sebelum notifikasi URL dikirim.

Untuk membatalkan perubahan audit, pulihkan hanya bagian SEO dalam `build.mjs`, `js/catalog.js`, `vercel.json`, dan `tools/serve.mjs`, lalu hapus file baru `api/search.mjs`, `search-pages.mjs`, dan `tests/search-pages.test.mjs`. Pertahankan perubahan lain yang sudah ada di checkout.

## Referensi

- https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect
- https://developers.openai.com/api/docs/bots
- https://docs.perplexity.ai/docs/resources/perplexity-crawlers
- https://www.bing.com/webmasters/help/ai-performance-9f8e7d6c
- https://www.indexnow.org/documentation
