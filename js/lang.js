/* THE TWO LANGUAGES: which address belongs to which language, and the words. English is at /…, Indonesian at /id/… (the same page, js/i18n.js draws it).
   Read by the page (before js/core.js) and by the server (search-pages.mjs), so it touches the document only at the end.
   The dictionary maps the exact English text of a node to Indonesian. Names, brands and anything not listed stay as written. */
(function () {
  'use strict';
  const BLAN = window.BLAN = window.BLAN || {};
  // the address without its language, and the address in a language (the one on screen when none is named). Both keep ?… and #…
  const bare = (path) => path.replace(/^\/id(?=[/?#]|$)/, '').replace(/^(?!\/)/, '/');
  const full = (path, lang = BLAN.lang) => { const [, at, rest] = /^([^?#]*)(.*)$/.exec(bare(path)); return lang === 'id' ? `/id${at === '/' ? '' : at}${rest}` : at + rest; };
  const D = {
    'Skip to the work': 'Lewati ke karya', 'About': 'Tentang', 'Back': 'Kembali', 'Work': 'Karya', 'Story': 'Cerita', 'Services': 'Layanan', 'Contact': 'Kontak', 'Close': 'Tutup',
    'Home': 'Beranda',
    'All Work': 'Semua Karya', 'Every format, one archive': 'Semua format dalam satu arsip',
    'View Instastory Design': 'Lihat Desain Instastory', 'View Feed Design': 'Lihat Desain Feed',
    'Behind the Canvas': 'Di Balik Kanvas',
    'Where I’ve Been': 'Jejak Langkahku',
    'Contact us': 'Hubungi kami',
    'Blan is editing': 'Blan sedang mengedit', 'Psst. Wanna peek inside?': 'Psst. Mau ngintip ke dalam?',
    'Welcome to blancanvas. A little space for design, creativity, and everything in between.': 'Selamat datang di blancanvas. Ruang kecil untuk desain, kreativitas, dan banyak hal seru lainnya.',
    'Explore My Work': 'Jelajahi Karyaku', '· tap to remix': '· ketuk untuk remix', 'Can you make the logo bigger?': 'Bisa logonya dibesarin?', 'every client, ever': 'kata semua klien, dari dulu',
    'Different designs, different vibes.': 'Berbeda desain, berbeda juga nuansanya.', 'Grab a ticket and explore': 'Ambil tiket dan jelajahi', 'Shuffle the tickets': 'Acak tiketnya',
    'Most Loved': 'Paling Disukai', 'Social Media': 'Media Sosial', 'A little creativity in every scroll.': 'Sedikit kreativitas di setiap scroll.',
    'Design count': 'Jumlah desain', 'Projects': 'Proyek', 'View Details': 'Lihat Detail', 'Quick Hit': 'Singkat & Kena', 'Small screens, big impressions.': 'Layarnya kecil, kesannya besar.',
    'Digital spaces with a little more personality.': 'Ruang digital yang lebih berkarakter.', 'Full Set': 'Semua Ada', 'Everything': 'Semuanya',
    'A little bit of everything I’ve created.': 'Kumpulan semua yang pernah kubuat.', 'Fresh feeds, served with personality.': 'Feed segar dengan karakternya masing-masing.',
    'Pick a design. Meet the story.': 'Pilih desainnya. Kenali ceritanya.', 'Feed design · Concept sample': 'Desain feed · Contoh konsep',
    'Sample feed: a cosy coffee brand where twelve posts still feel like one voice.': 'Contoh feed: brand kopi yang nyaman, dua belas postingan terasa satu suara.',
    'Open the story': 'Buka ceritanya',
    'Concept sample: a live-music night that has to feel like velvet before anyone hears a note.': 'Contoh konsep: malam musik live yang harus terasa selembut beludru sebelum satu nada pun terdengar.',
    'Sample feed: a streetwear drop that reads as a poster wall.': 'Contoh feed: rilis streetwear yang terbaca seperti dinding poster.',
    'Concept sample: a neighbourhood bakery that sells the first batch of the morning.': 'Contoh konsep: toko roti lingkungan yang menjual adonan pertama pagi hari.',
    'Sample feed: a skincare brand that feels like a slow breath.': 'Contoh feed: brand skincare yang terasa seperti napas pelan.',
    'Sample feed: a travel brand that wants you to pack tonight.': 'Contoh feed: brand travel yang bikin kamu ingin packing malam ini.',
    'Designed to Disappear.': 'Tayang Sehari, Lalu Hilang.', 'Instagram Stories get 24 hours. Here, you can take your time with every frame.': 'Instagram Story hanya punya 24 jam. Di sini, kamu bisa menikmati setiap frame tanpa terburu-buru.', 
    'Electric launch · Automotive': 'Peluncuran listrik · Otomotif',
    'Automotive': 'Otomotif', 'Electric launch': 'Peluncuran listrik', '4 stories': '4 story', 'Sample': 'Contoh',
    'Character website': 'Website karakter',
    'Explore Website': 'Jelajahi Website', 'Different ideas, different websites.': 'Berbeda ide, berbeda juga websitenya.', 'Open live site': 'Buka website',
    'Back to Showcase': 'Kembali ke Galeri', 'Next Section ↓': 'Bagian Berikutnya ↓',
    'Good things start with a blank canvas': 'Karya bagus berawal dari kanvas kosong', 'Behind every pixel, there’s a person': 'Di balik setiap pixel, ada seorang manusia',
    'Name': 'Nama', 'Role': 'Peran', 'Let’s collaborate': 'Ayo berkolaborasi',
    'The places, people, and projects that shaped my creative journey': 'Tempat, orang, dan proyek yang membentuk perjalanan kreatifku',
    'slide to the left, tap a card to flip it': 'geser ke kiri, ketuk kartu untuk membaliknya',
    'Build beyond the screen': 'Website yang punya cerita',
    'More than just websites. A little world of ideas, brought to life through design.': 'Lebih dari sekadar website. Dunia kecil penuh ide, dihidupkan lewat desain.',
    'A Few Feed Faves': 'Beberapa Feed Favorit', 'The Posts I’d Circle': 'Karya yang Paling', 'Twice.': 'Kusuka.', 'Instagram grids with a little personality in every post.': 'Grid Instagram dengan sentuhan karakter di setiap postingan.',
    'About This Role': 'Tentang Peran Ini',
    'next stop?': 'selanjutnya ke mana?',
    'Build Your': 'Susun', 'Brief.': 'Brief-mu.', 'Pick what you need, build your brief, and': 'Pilih yang kamu butuhkan, susun brief-mu, lalu', 'let’s make it happen.': 'kita wujudkan bersama.',
    'Build a Brief': 'Susun Brief', 'All Services': 'Semua Layanan', 'Choose a service': 'Pilih layanan', 'Package': 'Paket',
    'Quantity': 'Jumlah', 'Add to Brief': 'Tambah ke Brief',
    'your project brief ·': 'brief proyekmu ·', 'Your brief is blank. Add a service to get started!': 'Brief-mu masih kosong. Tambahkan layanan untuk memulai!',
    /* the WhatsApp brief (js/pricing.js message) */
    'Hi Blancanvas!': 'Halo Blancanvas!', 'I would like to start a project. Here is my brief:': 'Saya ingin memulai sebuah proyek. Berikut brief saya:',
    'Brand / Business': 'Brand / Bisnis', 'Preferred deadline': 'Tenggat yang diinginkan', 'Selected services': 'Layanan yang dipilih', 'Pack Include': 'Isi Paket',
    'Notes': 'Catatan', 'Additional requirements': 'Kebutuhan tambahan', 'Looking forward to hearing from you. Thank you!': 'Saya tunggu kabar baiknya. Terima kasih!',
    'month': 'bulan', 'months': 'bulan',
    'Brand / Business Name': 'Nama Brand / Bisnis', 'optional': 'opsional', 'Preferred Deadline': 'Tenggat yang Diinginkan', 'Pick a date': 'Pilih tanggal',
    'Additional Requirements': 'Kebutuhan Tambahan', 'Selected Services': 'Layanan Terpilih', 'Send via WhatsApp': 'Kirim lewat WhatsApp', 'Copy Brief': 'Salin Brief',
    'Every project is unique. Pricing is discussed privately.': 'Setiap proyek unik. Harga dibicarakan langsung.',
    'May': 'Mei', 'Aug': 'Agu', 'Oct': 'Okt', 'Dec': 'Des', 'MO': 'SN', 'TU': 'SL', 'WE': 'RB', 'TH': 'KM', 'FR': 'JM', 'SA': 'SB', 'SU': 'MG',
    'Confirm': 'Konfirmasi', 'Cancel': 'Batal', 'Clear': 'Hapus',
    'Let’s': 'Yuk', 'Make': 'Bikin', 'Something': 'Sesuatu', 'Got an idea?': 'Punya ide?', 'Let’s bring it to life': 'Ayo wujudkan',
    'Blan is on standby': 'Blan siap sedia', 'YOU': 'KAMU', 'Your idea': 'Ideamu', 'FROM': 'DARI', 'TO': 'KE', 'Anywhere': 'Mana saja', 'Blancanvas': 'Blancanvas', 'Studio in': 'Studio di', 'Studio time ·': 'Jam studio ·', 'Destination time ·': 'Jam tujuan ·',
    'On the line': 'Tersambung', 'Copy address': 'Salin alamat', 'Slide to send': 'Geser untuk kirim',
    'Just a human having fun with': 'Cuma manusia yang lagi asyik main', 'pixels': 'pixel', 'What’s Inside?': 'Apa Isinya?',
    'Built on ideas, powered by effort.': 'Lahir dari ide, jadi karena usaha.', 'Nothing’s free': 'Gak ada yang gratis', ', dude!': ', bro!',
    'Up, Up & Away!': 'Terbang ke Atas!', 'Sample design': 'Contoh desain', 'Previous': 'Sebelumnya', 'Next': 'Berikutnya', 'Concept Sample': 'Contoh Konsep', 'Concept sample': 'Contoh konsep',
    'Inside the feed': 'Isi feed', 'View larger': 'Lihat lebih besar', 'Back to story': 'Kembali ke story', 'Fit': 'Pas',
    'Hello,': 'Halo,', 'Creativity!': 'Kreativitas!',
    'Here come a few of my favourite feeds.': 'Ini dia beberapa feed favoritku.',
    'There’s more where these came from.': 'Masih banyak lagi di koleksinya.',
    'Grab a ticket. Every design has a vibe.': 'Ambil tiket. Setiap desain punya vibe-nya.',
    'Shuffle! Nobody likes a fixed order.': 'Acak! Nggak ada yang suka urutan kaku.',
    'Round and round they go. Enjoy the view.': 'Berputar terus. Nikmati saja pemandangannya.',
    'No 24-hour limit in here.': 'Di sini tidak ada batas 24 jam.',
    'Keep scrolling. Every scroll is a new chapter.': 'Terus scroll. Tiap scroll, satu bab baru.',
    'Hit Explore Website to step inside one.': 'Tekan Jelajahi Website untuk masuk ke dalamnya.', 'Tap the arrows for the next website.': 'Ketuk panah untuk website berikutnya.',
    'This is the human behind the pixels.': 'Ini manusia di balik pixel-pixelnya.',
    'Like what you see? Let’s collaborate.': 'Suka yang kamu lihat? Yuk berkolaborasi.',
    'Slide along. Tap a card to flip it.': 'Geser terus. Ketuk kartu untuk membaliknya.',
    'Every stop taught me something new.': 'Setiap tempat memberiku pelajaran baru.',
    'Pick what you need. I’ll do the math.': 'Pilih yang kamu butuhkan. Sisanya biar aku yang hitung.',
    'Add a service and your brief fills itself in.': 'Tambah layanan, brief-mu terisi sendiri.',
    'Got an idea? Slide to send it my way.': 'Punya ide? Geser untuk mengirimnya ke aku.',
    'Pick the channel you like best.': 'Pilih kanal yang paling nyaman buatmu.',
    'Make it pop!': 'Bikin lebih nendang!', 'also every client': 'klien lain juga', 'Pop. Got it. Totally clear.': 'Nendang. Oke. Jelas banget.',
    'Love it. Just one tiny change…': 'Suka banget. Cuma ganti sedikit aja…', 'famous last words': 'katanya sih begitu', 'Tiny. Sure. Of course.': 'Sedikit. Iya. Tentu saja.',
    'I’ll know it when I see it.': 'Nanti kalau cocok, aku pasti tahu.', 'a client, Friday, 5pm': 'klien, Jumat, jam 5 sore', 'Deep breaths, Blan.': 'Tarik napas, Blan.',
    'Yes. I’ve heard that one.': 'Iya. Sudah sering dengar yang itu.',
    'Add a service first.': 'Tambahkan layanan dulu.', 'Brief copied. Paste it into any chat.': 'Brief tersalin. Tempel di chat mana saja.', 'Copied!': 'Tersalin!'
  };
  // the texts of the Design Deck tickets, the hero note, the detail views and the portfolio pages (added to the dictionary above)
  Object.assign(D, {
    'The Design Deck': 'Koleksi Desain', 'Feed Design': 'Desain Feed', 'Instastory Design': 'Desain Instastory', 'Web Design': 'Desain Website', 'Feed Faves': 'Feed Favorit', '24h Stories': 'Story 24 Jam', 'Design Deck': 'Koleksi Desain', 'About Me': 'Tentangku', 'My Journey': 'Perjalanan', 'Your Brief': 'Brief-mu',
    'Web Chapters': 'Kisah Website', 'Build Your Brief': 'Susun Brief-mu', 'Work Archive': 'Arsip Karya',
    'Websites': 'Website', 'Pixel Perfect': 'Detail Sempurna', 'blan artboard': 'artboard Blan', 'blan finishing': 'sentuhan akhir Blan', 'blan story mode': 'mode cerita Blan',
    'blan browser time': 'Blan di browser', 'blan studio': 'studio Blan',
    // the sticky note of the hero, and what Blan says back
    'The canvas was blank for about five minutes.': 'Kanvasnya kosong sekitar lima menit.', 'Blan, allegedly': 'kata Blan, sih', 'Then I found the colour swatches.': 'Lalu aku menemukan palet warnanya.',
    'I shuffled the deck. Now I want to open everything.': 'Tiketnya sudah kuacak. Sekarang aku malah ingin membuka semuanya.', 'Blan, easily distracted': 'Blan, gampang teralihkan', 'Go on. Pick a ticket.': 'Ayo. Pilih satu tiket.',
    'I said one more scroll. That was three grids ago.': 'Katanya cuma scroll sekali lagi. Itu tiga grid yang lalu.', 'Blan, still scrolling': 'Blan, masih scroll', 'Pick a grid. You’re already here.': 'Pilih satu grid. Kamu sudah di sini.',
    'This one’s a page-turner. Literally.': 'Sekali buka, pasti ingin balik halaman terus.', 'Blan, in story mode': 'Blan, mode cerita', 'Go ahead. Flip a page.': 'Silakan. Balik satu halaman.',
    // the detail views
    'The idea': 'Ide', 'The challenge': 'Tantangan', 'The solution': 'Solusi', 'Tools': 'Alat', 'Find it online': 'Temukan online', 'Notes': 'Catatan', 'Inside the feed': 'Isi feed', 'Inside the stories': 'Isi story',
    'Cover': 'Sampul', 'Loading': 'Memuat', 'Visit live site': 'Kunjungi website', 'See it live': 'Lihat aslinya', 'Visit client': 'Kunjungi klien',
    'Food and Beverage': 'Makanan dan Minuman', 'FOOD AND BEVERAGE': 'MAKANAN DAN MINUMAN', 'AUTOMOTIVE AND RUBBER': 'OTOMOTIF DAN KARET', 'ONLINE GAMES': 'GAME ONLINE', 'GAMING AND E-SPORT': 'GAME DAN E-SPORT', 'AUTOMOTIVE AND E-COMMERCE': 'OTOMOTIF DAN E-COMMERCE', 'COFFEE AND BEVERAGE': 'KOPI DAN MINUMAN', 'Automotive and Rubber': 'Otomotif dan Karet', 'Online Games': 'Game Online', 'Coffee and Beverage': 'Kopi dan Minuman',
    'Automotive': 'Otomotif', 'Food & Beverage': 'Makanan & Minuman', 'Commercial': 'Komersial',
    // the portfolio pages
    'A Feed of Ideas.': 'Feed Penuh Ide.', 'From the first spark to the final post. A collection of ideas, brought into view.': 'Dari ide pertama sampai postingan jadi, semuanya terkumpul di sini.',
    'Stories Worth a Second Tap.': 'Story yang Bikin Nagih.', 'Explore my Instagram Story designs, from the opening frame to the final call to action.': 'Jelajahi desain Instagram Story-ku, dari frame pembuka sampai call to action di akhir.',
    'Not so blank anymore.': 'Kanvasnya tak lagi kosong.', 'Every format, one archive. A little of everything I have been making, collected in one place.': 'Semua karyaku dari berbagai format, terkumpul di satu tempat.',
    'Added to your brief': 'Sudah masuk ke brief',
    'Package duration': 'Durasi paket',
    'Pick a package, then how many months.': 'Pilih paket, lalu jumlah bulannya.',
    'Copying is blocked here. Use Send via WhatsApp instead.': 'Browser ini tidak mengizinkan salin. Pakai tombol Kirim lewat WhatsApp saja.',
    'Brief cleared.': 'Brief sudah dikosongkan.',
    'Copy blocked': 'Gagal menyalin',
    'Slide to open': 'Geser untuk buka',
    'Coming soon': 'Segera hadir',
    'Not connected yet': 'Belum tersambung',
    'Copy link': 'Salin link',
    'Okay, okay! Now I’m dizzy.': 'Oke, oke! Sekarang aku pusing.',
    'You said my name! Sticker weather!': 'Kamu menyebut namaku! Hujan stiker!',
    'Fling the planets. They love it.': 'Lempar planetnya. Mereka suka, kok.',
    'Tap a planet to land there.': 'Ketuk planet untuk mendarat di sana.',
    'Hi! I’m Blan. I live here.': 'Hai! Aku Blan. Aku tinggal di sini.',
    'Make yourself at home.': 'Anggap saja rumah sendiri.',
    'The good stuff is through that door.': 'Yang seru-seru ada di balik pintu itu.',
    'You poked me. I respect that.': 'Kamu mencolekku. Berani juga.',
    'Ooh, yes. Come in!': 'Ooh, iya. Ayo masuk!',
    'Follow me!': 'Ikuti aku!',
    'Hey! Mind the proportions!': 'Hei! Jaga proporsinya!',
    'Phew. Back to perfect.': 'Fiuh. Sempurna lagi.',
    'Blancanvas Blue': 'Biru Blancanvas',
    'Door Tomato': 'Merah Tomat',
    'Fresh Leaf': 'Hijau Daun',
    'Grape Pop': 'Ungu Anggur',
    'WhatsApp is not set up yet. Use Copy Brief and paste it into any chat.': 'WhatsApp belum tersambung. Pakai Salin Brief, lalu tempel di chat mana saja.',
    'WhatsApp should open with your brief ready to send.': 'WhatsApp akan terbuka dengan brief yang siap dikirim.',
    'Design Count': 'Jumlah Desain',
    'Brands': 'Brand',
    'Next →': 'Berikutnya →',
    '← Previous': '← Sebelumnya',
    'Reset Brief': 'Kosongkan Brief', 'PRESENT': 'SEKARANG', 'to': 'sampai', 'UI Design': 'Desain UI', 'Social Media Design': 'Desain Media Sosial', 'Design Practice': 'Latihan Desain', 'Design Challenge': 'Tantangan Desain', 'Concept Project': 'Proyek Konsep', 'Until': 'Hingga'
  });
  (window.BLAN_PORTFOLIO?.projects || []).forEach((p) => Object.assign(D, p.tr));   // the names and words of the projects (js/projects-data.js)
  // and of the other parts of the site (js/site-data.js). A part with its own section is translated only there: the same words elsewhere keep theirs
  const SITE = window.BLAN_SITE || {}, PLACES = { experience: '#journey', brief: '#services', about: '#behind-canvas' };
  for (const [name, part] of Object.entries(SITE)) if (!PLACES[name]) Object.assign(D, part.tr);
  const HERE = Object.entries(PLACES).map(([name, place]) => [place, SITE[name]?.tr || {}]);
  const own = (key, node) => { const found = HERE.find(([place, tr]) => Object.hasOwn(tr, key) && (typeof node === 'string' ? node === place : node.parentElement?.closest(place))); return found ? found[1][key] : ''; };
  // the loading screen, sent in Indonesian (search-pages.mjs): it is gone before anybody can change the language
  const LOADER = { 'Loading Blancanvas': 'Memuat Blancanvas', 'HELLO, CREATIVITY!': 'HALO, KREATIVITAS!', 'JOIN THE FUN INSIDE.': 'YUK MASUK, SERU LHO!', 'LOADING': 'MEMUAT', 'PRESS START': 'TEKAN START',
    'or wait one moment': 'atau tunggu ya', 'Making': 'Membuat', 'Creative graphic design': 'Desain grafis kreatif', 'fun collected': 'keseruan', 'Please wait': 'Tunggu ya' };
  // what only screen readers and picture search read: aria-label, alt and title
  const LABELS = {
    'Blancanvas, back to the top': 'Blancanvas, kembali ke atas', 'Quick links': 'Tautan cepat', 'Language': 'Bahasa', 'All places': 'Semua bagian', 'Hello, Creativity!': 'Halo, Kreativitas!', 'Say hi to Blan': 'Sapa Blan',
    'Blan, the Blancanvas mascot: round glasses, tan cap, blue pinstripe shirt, ripped jeans and retro sneakers, arms crossed': 'Blan, maskot Blancanvas: kacamata bulat, topi cokelat muda, kemeja biru bergaris, jeans sobek, dan sneakers retro, dengan tangan bersilang',
    'Instagram Story designs from my portfolio': 'Desain Instagram Story dari portofolioku', 'Choose a website': 'Pilih website', 'Previous website': 'Website sebelumnya', 'Next website': 'Website berikutnya', 'Website preview': 'Pratinjau website',
    'Reload the page': 'Muat ulang halaman', 'Full-page screenshot of the website': 'Tangkapan layar seluruh halaman website',
    'Good things start with a blank canvas. Behind every pixel, there’s a person.': 'Karya bagus berawal dari kanvas kosong. Di balik setiap pixel, ada seorang manusia.', 'Poke the canvas': 'Colek kanvasnya',
    'Illustrated character with round glasses and a tan cap, winking as he peeks out from behind a large blank canvas on an easel, holding a paintbrush': 'Ilustrasi karakter berkacamata bulat dan bertopi cokelat muda, mengedipkan mata dari balik kanvas kosong besar sambil memegang kuas',
    'Work experience cards, slide sideways': 'Kartu pengalaman kerja, geser ke samping', 'Skills': 'Keahlian', 'Slide through the experience cards': 'Geser kartu pengalaman', 'Experience cards': 'Kartu pengalaman',
    'Illustrated character with round glasses and a tan cap walking with a hiking backpack and reading a map': 'Ilustrasi karakter berkacamata bulat dan bertopi cokelat muda, berjalan dengan ransel sambil membaca peta',
    'One less': 'Kurangi satu', 'One more': 'Tambah satu', 'Your project brief': 'Brief proyekmu', 'Choose a preferred deadline': 'Pilih tenggat yang diinginkan', 'Previous month': 'Bulan sebelumnya', 'Next month': 'Bulan berikutnya', 'Month': 'Bulan', 'Year': 'Tahun', 'Days': 'Hari',
    'Blan winking while holding a telephone handset': 'Blan mengedipkan mata sambil memegang gagang telepon', 'Show the next channel': 'Tampilkan kanal berikutnya', 'Send us an email': 'Kirim email', 'All channels': 'Semua kanal', 'Everything inside': 'Semua isi website',
    'Up, up and away: back to the top': 'Terbang ke atas: kembali ke awal halaman', 'Ask Blan for a thought': 'Minta pendapat Blan', 'Previous slide': 'Slide sebelumnya', 'Next slide': 'Slide berikutnya', 'Artwork view': 'Tampilan karya', 'Zoom out': 'Perkecil', 'Zoom in': 'Perbesar',
    'Reset to fit': 'Paskan ke layar', 'Artwork. Use the buttons to zoom, scroll to move.': 'Karya. Pakai tombol untuk memperbesar, scroll untuk menggeser.'
  };
  const PHRASES = [
    [/^Chapter (\d+) of (\d+): (.+)$/, (a, b, c) => `Bab ${a} dari ${b}: ${c}`], [/^About my role at (.+)$/, (a) => `Tentang peranku di ${a}`],
    [/^Back to the (.+) card$/, (a) => `Kembali ke kartu ${a}`], [/^Back to (.+)$/, (a) => `Kembali ke ${word(a)}`], [/^Card (\d+) of (\d+)$/, (a, b) => `Kartu ${a} dari ${b}`], [/^(.+) projects$/, (a) => `Proyek ${word(a)}`],
    [/^Remove (.+)$/, (a) => `Hapus ${word(a)}`], [/^Notes for (.+)$/, (a) => `Catatan untuk ${word(a)}`], [/^Open (.+)$/, (a) => `Buka ${a}`], [/^(.+) is not connected yet$/, (a) => `${a} belum tersambung`],
    [/^Carousel, (\d+) slides$/, (a) => `Carousel, ${a} slide`], [/^(.+), (\d+) of (\d+)$/, (a, b, c) => `${word(a)}, ${b} dari ${c}`], [/^The whole (.+) from top to bottom$/, (a) => `Seluruh halaman ${a} dari atas sampai bawah`],
    [/^(.+): designs$/, (a) => `${a}: desain`], [/^(.+): (.+)$/, (a, b) => `${word(a)}: ${word(b)}`],
    [/^(.+), the cover$/, (a) => `${a}, sampul`], [/^(.+), (.+)$/, (a, b) => `${a}, ${word(b)}`]
  ];   // the general ones (they start with anything) come last
  const word = (x) => toId(x) || x;
  const label = (x) => { const key = norm(x); if (LABELS[key] || D[key]) return LABELS[key] || D[key]; for (const [like, say] of PHRASES) { const m = like.exec(key); if (m) { const out = say(...m.slice(1)); return out === key ? '' : out; } } return toId(key); };
  const DAYS = { Mon: 'Sen', Tue: 'Sel', Wed: 'Rab', Thu: 'Kam', Fri: 'Jum', Sat: 'Sab', Sun: 'Min' };
  const PLACEHOLDERS = { 'Notes: size, theme, text…': 'Catatan: ukuran, tema, teks…' };
  const MONTHS = { May: 'Mei', Aug: 'Agu', Oct: 'Okt', Dec: 'Des' };
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  const FULL = { January: 'Januari', February: 'Februari', March: 'Maret', April: 'April', May: 'Mei', June: 'Juni', July: 'Juli', August: 'Agustus', September: 'September', October: 'Oktober', November: 'November', December: 'Desember' };
  const toId = (key) => {
    if (D[key]) return D[key];
    let m = /^(\d+) yrs?(?: (\d+) mos?)?$/.exec(key); if (m) return `${m[1]} thn${m[2] ? ` ${m[2]} bln` : ''}`;
    m = /^(\d+) months?$/.exec(key); if (m) return `${m[1]} bulan`;
    m = /^(.+) package · (\d+) months?$/.exec(key); if (m) return `Paket ${SITE.brief?.tr?.[m[1]] || m[1]} · ${m[2]} bulan`;   // a line of the brief
    m = /^(\d+) mos$/.exec(key); if (m) return `${m[1]} bln`;
    m = /^(\d+) mo$/.exec(key); if (m) return `${m[1]} bln`;
    m = /^(\d+) stories\.$/.exec(key); if (m) return `${m[1]} story.`;
    m = /^(Post|Story) (\d{2})(?: · (slide|frame) (\d+) of (\d+))?$/.exec(key);
    if (m) return `${m[1] === 'Post' ? 'Postingan' : 'Story'} ${m[2]}${m[3] ? ` · ${m[3]} ${m[4]} dari ${m[5]}` : ''}`;
    m = /^Website (\d+) of (\d+): (.+)$/.exec(key); if (m) return `Website ${m[1]} dari ${m[2]}: ${m[3]}`;
    m = /^Slide (\d+) of (\d+)$/.exec(key); if (m) return `Slide ${m[1]} dari ${m[2]}`;
    m = /^Carousel · (\d+) slides$/.exec(key); if (m) return `Carousel · ${m[1]} slide`;
    m = /^(\d{2}) ([A-Z][a-z]{2}) (\d{4})$/.exec(key); if (m && MONTHS[m[2]]) return `${m[1]} ${MONTHS[m[2]]} ${m[3]}`;
    m = /^(\d{1,2}) ([A-Z][a-z]+) (\d{4})$/.exec(key); if (m && FULL[m[2]]) return `${m[1]} ${FULL[m[2]]} ${m[3]}`;   // the deadline of the brief
    m = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) (\d{1,2}:\d{2} [AP]M) (\S+)$/.exec(key); if (m) return `${DAYS[m[1]]} ${m[2]} ${m[3]}`;   // the clock of the contact section
    return '';
  };

  const t = (text, part) => (text && (SITE[part]?.tr?.[norm(text)] || toId(norm(text)))) || text;
  BLAN.lang = typeof location === 'object' && /^\/id(\/|$)/.test(location.pathname) ? 'id' : 'en';
  BLAN.address = { bare, full };
  BLAN.words = { t, toId, own, norm, label, PLACES, PLACEHOLDERS, LOADER };

  /* An Indonesian page is sent with Indonesian words (search-pages.mjs), for readers that run no scripts. The scripts of the page work from the English ones,
     so those are put back first, in the order they were changed; js/i18n.js translates at the end, as after a press on ID. */
  const sent = window.BLANCANVAS_SENT;
  if (!sent) return;
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  walk.currentNode = document.querySelector('script[src="js/loader.js"]') || document.body;
  let i = 0, n;
  while (i < sent.length && (n = walk.nextNode())) if (norm(n.nodeValue) === sent[i][0]) n.nodeValue = n.nodeValue.replace(/\S[\s\S]*\S|\S/, () => sent[i++][1]);
})();
