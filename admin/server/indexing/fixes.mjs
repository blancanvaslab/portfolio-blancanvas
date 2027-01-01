/* What the owner can do about a failure, found by its reason (the texts in pages.mjs, google.mjs and indexnow.mjs). The first that fits counts.
   Added when the list is shown, so a better answer here also reaches results that were stored before. */
const AGAIN = 'klik Refresh Status', CODE = 'Ini harus diperbaiki di kode website. Kirim screenshot halaman ini ke developer.', REQUEST = `klik "Buka di GSC", lalu "Request indexing"`;
const FIXES = [
  [/^Tidak dikirim karena halamannya bermasalah/, ''],   // the reason above it says what to do
  [/Kuota Google/, `Tunggu sampai besok, lalu ${AGAIN}.`],
  [/Terlalu banyak kiriman/, `Tunggu sekitar satu jam, lalu ${AGAIN}.`],
  [/tidak merespons|sedang bermasalah|Terjadi kesalahan|menjawab dengan error|HTTP 5/, `Biasanya hanya gangguan sebentar. Tunggu beberapa menit, lalu ${AGAIN}. Kalau tetap gagal, kirim screenshot ke developer.`],
  [/HTTP 4/, `Cek di Projects apakah proyeknya masih ada dan sudah dipublish, lalu ${AGAIN}.`],
  [/Google tidak menemukan halaman|Website error saat Google/, `Buka alamat halamannya. Kalau terbuka normal, ${REQUEST}. Kalau tidak terbuka, cek proyeknya di Projects.`],
  [/soft 404/, `Lengkapi deskripsi proyeknya dan Publish. Setelah tayang, ${REQUEST}.`],
  [/salinan/, `Buat judul dan deskripsinya lebih berbeda dari proyek lain, lalu Publish. Setelah tayang, ${REQUEST}.`],
  [/GOOGLE_SERVICE_ACCOUNT|menolak kuncinya|izin Full|tidak ditemukan di Search Console/, 'Sambungan ke Google perlu diatur ulang. Langkahnya ada di admin/README.md.'],
  [/dialihkan|noindex|Alamat utamanya|robots\.txt|Diblokir untuk|versi lain|Kunci IndexNow/, CODE]
];
/* `fine`: the dashboard has just opened the page itself, and there it is all right. Then Google goes by an older visit, and only has to come again. */
const OLD = `Halamannya sekarang normal, Google masih memakai bacaan lamanya. ${REQUEST[0].toUpperCase()}${REQUEST.slice(1)}. Setelah Google membacanya lagi, ${AGAIN}.`;
export const fixOf = (engine, text = '', fine = false) => fine && engine === 'google' && /dialihkan|noindex|robots\.txt|Website error saat|tidak menemukan halaman/.test(text) ? OLD : FIXES.find(([reason]) => reason.test(text))?.[1] ?? (engine === 'google' ? 'Klik "Buka di GSC" untuk melihat alasan lengkapnya dari Google.' : CODE);
