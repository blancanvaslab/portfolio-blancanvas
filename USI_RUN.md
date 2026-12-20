# USI full — 20 Desember 2026

**COMPLETE WITH PENDING ACTIONS** · Profil Preservation: portofolio visual interaktif. Tidak ada perubahan desain atau teks pemasaran.

## Temuan dan tindakan

| Prioritas | Bukti dan tindakan | Status |
| --- | --- | --- |
| P1 | HTML katalog sebelumnya memakai metadata beranda. Implementasi yang sudah ada di checkout menghasilkan judul, deskripsi, heading dan tautan awal dari katalog publik melalui `search-pages.mjs` dan `api/search.mjs`. | AUTO, tervalidasi lokal |
| P1 | Sitemap dan robots kini tersedia melalui build dan rewrite di `build.mjs`, `vercel.json`, `tools/serve.mjs`. Data proyek tersembunyi disaring. | AUTO, tervalidasi lokal |
| P2 | URL file sebelumnya menjadi canonical tersendiri walau membuka dialog proyek yang sama. Kini canonical menunjuk proyek; sitemap menghindari duplikat. Ringkasan memakai catatan proyek publik bila deskripsi kosong. | AUTO, keyakinan tinggi |
| P2 | Beranda belum memiliki identitas situs terstruktur. `index.html` kini memuat WebSite dengan nama dan URL resmi. | AUTO, keyakinan tinggi |
| P2 | Pertanyaan tentang peran, tujuan dan hasil tiap proyek belum selalu terjawab. Tambahkan fakta yang boleh dipublikasikan jika tersedia. | DECISION REQUIRED, tanpa perubahan copy |

SEO: canonical dan tautan awal membantu penemuan. AEO/GEO: konteks proyek tersedia dalam HTML awal; bukti kutipan dan jawaban belum terukur. Tidak ada klaim peningkatan peringkat.

## Validasi

`node build.mjs` dan `node --test tests/search-pages.test.mjs` lulus. Preview lokal proyek Cuthief dibuka di browser, termasuk viewport 390 × 844; dialog dan tautan tampil, tanpa pesan error/warn yang tertangkap. Rewrite Vercel belum diuji di deployment. Pemeriksaan lapangan CWV belum tersedia.

## Penemuan dan tindak lanjut

Domain produksi dari konfigurasi: https://www.blancanvas.id. Akses produksi melalui alat web tidak berhasil; HTTP, WAF dan sitemap produksi belum terverifikasi. Tidak ada deployment atau pengiriman URL.

- Google Search Console: belum terhubung; status indeks dan crawl belum diketahui. Setelah rilis yang disetujui, verifikasi sitemap dan daftarkan di properti terverifikasi.
- Bing Webmaster Tools: belum terhubung; status indeks dan AI Performance belum diketahui. Daftarkan sitemap setelah rilis. IndexNow memerlukan verifikasi kepemilikan dan integrasi yang disetujui.
- ChatGPT, Perplexity, Gemini dan Copilot: akses produksi serta kutipan belum terverifikasi. Robots lokal tidak menambahkan larangan; kebijakan pelatihan tetap keputusan pemilik.
- Pemantauan terjadwal belum aktif. Setelah rilis, periksa pada hari 1, 3 dan 7 melalui konsol yang tersedia. Catat tanggal, bahasa, platform, pertanyaan dan URL kutipan untuk benchmark.

## Pemulihan

Pulihkan hanya perubahan USI pada `index.html`, `search-pages.mjs` dan `tests/search-pages.test.mjs` dari diff. Pertahankan pekerjaan awal yang belum di-commit. Perubahan awal terkait pencarian tercatat di `SEARCH_AUDIT.md`; tinjau diff sebelum memulihkannya.

Referensi: [Google JavaScript SEO](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics), [OpenAI crawlers](https://developers.openai.com/api/docs/bots), [IndexNow](https://www.indexnow.org/documentation).
