/* Language switch (ID | EN). English is the default on every load; the choice lasts only while the page stays open and is not stored.
   Text is swapped in place, on the nodes already on the page, so nothing reloads: the scroll position, the brief and every form field stay as they are.
   The dictionary maps the exact English text of a node to Indonesian. Names, brands and anything not listed stay as written. */
(function () {
  'use strict';
  const D = {
    'Skip to the work': 'Lewati ke karya', 'About': 'Tentang', 'Back': 'Kembali', 'Work': 'Karya', 'Story': 'Cerita', 'Services': 'Layanan', 'Contact': 'Kontak', 'Close': 'Tutup',
    'Pick an artboard': 'Pilih artboard', 'Home': 'Beranda', 'Hello, creativity!': 'Halo, kreativitas!',
    'A deck of designs to flip': 'Tumpukan desain, tinggal balik', 'A feed of ideas': 'Feed penuh ide', 'Short stories, big energy': 'Cerita singkat, energi besar',
    'A window into my work': 'Jendela menuju karyaku', 'All Work': 'Semua Karya', 'Every format, one archive': 'Semua format, satu arsip',
    'Pick a design, meet the story': 'Pilih desain, temui ceritanya', 'Instagram Stories in a book': 'Instagram Story dalam satu buku',
    'Websites, one chapter at a time': 'Website, satu bab setiap kali', 'Behind the Canvas': 'Di Balik Kanvas', 'The person behind the canvas': 'Sosok di balik kanvas',
    'Where I’ve Been': 'Jejak Langkahku', 'Work experience, card by card': 'Pengalaman kerja, kartu demi kartu', 'Build your project brief': 'Susun brief proyekmu',
    'Contact us': 'Hubungi kami', 'Let’s make something': 'Yuk, bikin sesuatu',
    'Blan is editing': 'Blan sedang mengedit', 'Psst. Wanna peek inside?': 'Psst. Mau intip ke dalam?',
    'Welcome to blancanvas. A little space for design, creativity, and everything in between.': 'Selamat datang di blancanvas. Ruang kecil untuk desain, kreativitas, dan segala hal di antaranya.',
    'Explore My Work': 'Jelajahi Karyaku', '· tap to remix': '· ketuk untuk remix', 'Can you make the logo bigger?': 'Bisa logonya dibesarin?', 'every client, ever': 'setiap klien, sepanjang masa',
    'Different designs, different vibes.': 'Desain berbeda, nuansa berbeda.', 'Grab a ticket and explore': 'Ambil tiket dan jelajahi', 'Shuffle the tickets': 'Acak tiketnya',
    'Most Loved': 'Paling Disukai', 'Social Media': 'Media Sosial', 'A little creativity in every scroll.': 'Sedikit kreativitas di setiap scroll.',
    'Design count': 'Jumlah desain', 'Projects': 'Proyek', 'View Details': 'Lihat Detail', 'Quick Hit': 'Singkat & Kena', 'Small screens, big impressions.': 'Layar kecil, kesan besar.',
    'Digital spaces with a little more personality.': 'Ruang digital dengan kepribadian lebih.', 'Full Set': 'Satu Set Penuh', 'Everything': 'Semuanya',
    'A little bit of everything I’ve created.': 'Sedikit dari semua yang pernah kubuat.', 'Fresh feeds, served with personality.': 'Feed segar, disajikan dengan kepribadian.',
    'Pick a design. Meet the story.': 'Pilih desain. Temui ceritanya.', 'Feed design · Concept sample': 'Desain feed · Contoh konsep',
    'Sample feed: a cosy coffee brand where twelve posts still feel like one voice.': 'Contoh feed: brand kopi yang nyaman, dua belas postingan terasa satu suara.',
    'Open the story': 'Buka ceritanya',
    'Concept sample: a live-music night that has to feel like velvet before anyone hears a note.': 'Contoh konsep: malam musik live yang harus terasa selembut beludru sebelum satu nada pun terdengar.',
    'Sample feed: a streetwear drop that reads as a poster wall.': 'Contoh feed: rilis streetwear yang terbaca seperti dinding poster.',
    'Concept sample: a neighbourhood bakery that sells the first batch of the morning.': 'Contoh konsep: toko roti lingkungan yang menjual adonan pertama pagi hari.',
    'Sample feed: a skincare brand that feels like a slow breath.': 'Contoh feed: brand skincare yang terasa seperti napas pelan.',
    'Sample feed: a travel brand that wants you to pack tonight.': 'Contoh feed: brand travel yang bikin kamu ingin packing malam ini.',
    'Designed to Disappear.': 'Dirancang untuk Menghilang.', 'Instagram Stories get 24 hours. Here, you can take your time with every frame.': 'Instagram Story hanya punya 24 jam. Di sini, kamu bisa menikmati setiap frame tanpa terburu-buru.', 'story time with': 'waktu cerita bersama',
    'Electric launch · Automotive': 'Peluncuran listrik · Otomotif', 'Sample stories, made as placeholders. Not real client work.': 'Contoh story, dibuat sebagai placeholder. Bukan karya klien sungguhan.',
    'fin.': 'tamat.', 'That’s every story in this book. Turn back, or pick another one above.': 'Itu semua cerita di buku ini. Kembali, atau pilih yang lain di atas.',
    'Automotive': 'Otomotif', 'Electric launch': 'Peluncuran listrik', '4 stories': '4 cerita', 'Sample': 'Contoh', 'that was': 'itu tadi',
    'Tap the middle of a story to see it big.': 'Ketuk bagian tengah story untuk melihatnya besar.', 'Character website': 'Website karakter',
    'Too cute to suspect: a pocket-sized pirate, a heist-style intro, a comic-panel origin story and a perfectly normal day told by the clock.': 'Terlalu imut untuk dicurigai: bajak laut seukuran saku, intro ala pencurian, kisah asal-usul dalam panel komik, dan hari yang sangat normal diceritakan lewat jam.',
    'Fresh cut, pink attitude. A chill pig with a legendary bowl cut: a barber-chair intro, a three-chapter haircut story and a day on a clock.': 'Potongan segar, gaya pink. Babi santai dengan potongan mangkuk legendaris: intro kursi barber, cerita potong rambut tiga bab, dan satu hari di atas jam.',
    'The slowest ninja alive, somehow always first. A loader at ninja pace, a forest speed ranking and a whole day in one slow turn.': 'Ninja paling lambat di dunia, entah kenapa selalu pertama. Loader ala ninja, peringkat kecepatan hutan, dan sehari penuh dalam satu putaran lambat.',
    'Explore Website': 'Jelajahi Website', 'Different ideas, different websites.': 'Ide berbeda, website berbeda.', 'Open live site': 'Buka situs asli',
    'Back to Showcase': 'Kembali ke Showcase', 'Next Section ↓': 'Bagian Berikutnya ↓',
    'Good things start with a blank canvas': 'Hal baik dimulai dari kanvas kosong', 'Behind every pixel, there’s a person': 'Di balik setiap pixel, ada seorang manusia',
    'Just a little note about me, sharing what I think you should know. The rest is private. 😄': 'Sedikit catatan tentang aku, yang menurutku perlu kamu tahu. Sisanya privat. 😄',
    'Passionate about': 'Passionate di bidang', 'and': 'dan',
    ', and open to connecting with professionals for collaboration and project opportunities.': ', dan terbuka untuk terhubung dengan para profesional untuk kolaborasi dan peluang proyek.',
    'Name': 'Nama', 'Role': 'Peran', 'Graphic & Web Designer': 'Desainer Grafis & Web', 'Let’s collaborate': 'Ayo berkolaborasi',
    'The places, people, and projects that shaped my creative journey': 'Tempat, orang, dan proyek yang membentuk perjalanan kreatifku',
    'slide to the left, tap a card to flip it': 'geser ke kiri, ketuk kartu untuk membaliknya',
    'Web Designer': 'Desainer Web',
    'Designed and developed client websites using AI-assisted workflows, covering design implementation, feature integration, revisions, and deployment.': 'Merancang dan mengembangkan website klien dengan alur kerja berbantuan AI, mencakup implementasi desain, integrasi fitur, revisi, dan deployment.',
    'AI-Assisted Workflow': 'Alur Kerja Berbantuan AI',
    'Build beyond the screen': 'Berkarya melampaui layar',
    'More than just websites. A little world of ideas, brought to life through design.': 'Lebih dari sekadar website. Dunia kecil penuh ide, dihidupkan lewat desain.',
    'Slept through the alarm, showed up anyway: a very tired chicken in a torn hoodie, a split-screen morning of big plans, a daily routine and the Rekt Squad group chat.': 'Kesiangan, tapi tetap datang: ayam yang sangat lelah dengan hoodie robek, pagi penuh rencana besar di layar terbelah, rutinitas harian, dan grup chat Rekt Squad.',
    'A little coin at the bottom of an old wishing well, already plotting the comeback climb. A story website with a deep-well intro, tumbling coins and a playful hero.': 'Koin kecil di dasar sumur harapan tua, sudah menyusun rencana untuk naik lagi. Website bercerita dengan intro sumur yang dalam, koin berjatuhan, dan hero yang ceria.',
    'A Few Feed Faves': 'Beberapa Feed Favorit', 'Instagram grids with a little personality in every post.': 'Grid Instagram dengan sedikit kepribadian di setiap postingan.', 'Pick a grid. Peek inside.': 'Pilih grid. Intip isinya.',
    'Freelance Graphic Designer': 'Desainer Grafis Freelance', 'About This Role': 'Tentang Peran Ini',
    'Executed strategic social media designs and cross-platform content strategies to elevate visual identity, expand market reach, and preserve core brand guidelines.': 'Mengeksekusi desain media sosial dan strategi konten lintas platform untuk mengangkat identitas visual, memperluas jangkauan pasar, dan menjaga pedoman inti brand.',
    'Content Strategy': 'Strategi Konten', 'Visual Identity': 'Identitas Visual', 'SEO Content Writer': 'Penulis Konten SEO',
    'Crafted informative and soft-selling articles and demonstrated high-impact SEO expertise, successfully ranking 4 out of 6 campaigns on the first page of Google Search.': 'Menulis artikel informatif dan soft-selling dengan keahlian SEO yang berdampak, berhasil membawa 4 dari 6 kampanye ke halaman pertama Google Search.',
    'SEO Writing': 'Penulisan SEO', 'Content Writing': 'Penulisan Konten', 'Graphic Designer': 'Desainer Grafis',
    'Designed high-impact digital marketing assets using Adobe Creative Suite and developed comprehensive content plans to drive offline sales conversions and strengthen brand identity.': 'Merancang aset digital marketing dengan Adobe Creative Suite dan rencana konten lengkap untuk mendorong penjualan offline serta memperkuat identitas brand.',
    'Digital Marketing Design': 'Desain Pemasaran Digital', 'Content Planning': 'Perencanaan Konten', 'Brand Identity': 'Identitas Brand', 'Graphic Design Intern': 'Magang Desain Grafis',
    'Actively contributed to elevating the company’s professional visual identity through strategic internal design execution.': 'Berkontribusi aktif mengangkat identitas visual profesional perusahaan lewat eksekusi desain internal yang strategis.',
    'Graphic Design': 'Desain Grafis', 'Internal Design': 'Desain Internal', 'UI Design Intern': 'Magang Desain UI',
    'Comprehensively redesigned the website interface to deliver a modern, fresh look and optimize the user experience.': 'Mendesain ulang antarmuka website secara menyeluruh untuk tampilan modern dan segar serta pengalaman pengguna yang optimal.',
    'Web Redesign': 'Desain Ulang Web', 'User Experience': 'Pengalaman Pengguna', 'next stop?': 'pemberhentian berikutnya?',
    'Build Your': 'Susun', 'Brief.': 'Brief-mu.', 'Pick what you need, build your brief, and': 'Pilih yang kamu butuhkan, susun brief-mu, dan', 'let’s make it happen.': 'yuk wujudkan.',
    'Build a Brief': 'Susun Brief', 'All Services': 'Semua Layanan', 'Choose a service': 'Pilih layanan', 'Package': 'Paket',
    'Single post designs for your social media feed.': 'Desain satu postingan untuk feed media sosialmu.',
    'Swipeable carousels that tell a story slide by slide.': 'Carousel yang bisa digeser dan bercerita slide demi slide.',
    'Vertical story designs made for small screens.': 'Desain story vertikal untuk layar kecil.',
    'Banners and covers for your social media profiles.': 'Banner dan cover untuk profil media sosialmu.',
    'Event, campaign and art posters.': 'Poster acara, kampanye, dan seni.', 'Business cards that carry your brand.': 'Kartu nama yang membawa brand-mu.',
    'A home for your brand on the web. Thoughtfully designed, easy to explore, and ready to make a lasting first impression.': 'Rumah untuk brand-mu di web. Dirancang matang, mudah dijelajahi, dan siap memberi kesan pertama yang melekat.',
    'Regular feed designs every month. Pick a package and how many months.': 'Desain feed rutin setiap bulan. Pilih paket dan jumlah bulannya.',
    'Something that is not on the list? Describe it in your brief.': 'Ada yang tidak ada di daftar? Jelaskan di brief-mu.',
    '6 Feed Designs': '6 Desain Feed', '12 Feed Designs': '12 Desain Feed', '18 Feed Designs': '18 Desain Feed',
    'Single post design': 'Desain satu postingan', 'Soft file': 'File digital', '4 slides per carousel': '4 slide per carousel', 'Single story design': 'Desain satu story',
    'Social media banner design': 'Desain banner media sosial', 'Poster design': 'Desain poster', 'Business card design': 'Desain kartu nama',
    '.com Domain — 1 Year': 'Domain .com — 1 Tahun', 'SSL Protection': 'Proteksi SSL', 'A design made to your own request': 'Desain sesuai permintaanmu sendiri',
    'Quantity': 'Jumlah', 'Add to Brief': 'Tambah ke Brief', 'All services. Press a button to add one to your brief.': 'Semua layanan. Tekan tombol untuk menambahkannya ke brief.',
    'Service': 'Layanan', 'What you get': 'Yang kamu dapat', 'Add': 'Tambah',
    'your project brief ·': 'brief proyekmu ·', 'Your brief is blank. Add a service to get started!': 'Briefmu masih kosong. Tambahkan layanan untuk memulai!',
    /* the WhatsApp brief (js/pricing.js message) */
    'Hi Blancanvas!': 'Halo Blancanvas!', 'I would like to start a project. Here is my brief:': 'Saya ingin memulai sebuah proyek. Berikut brief saya:',
    'Brand / Business': 'Brand / Bisnis', 'Preferred deadline': 'Tenggat yang diinginkan', 'Selected services': 'Layanan yang dipilih', 'Pack Include': 'Isi Paket',
    'Notes': 'Catatan', 'Additional requirements': 'Kebutuhan tambahan', 'Looking forward to hearing from you. Thank you!': 'Saya tunggu kabar baiknya. Terima kasih!',
    'month': 'bulan', 'months': 'bulan',
    'Brand / Business Name': 'Nama Brand / Bisnis', 'optional': 'opsional', 'Preferred Deadline': 'Tenggat yang Diinginkan', 'Pick a date': 'Pilih tanggal',
    'Additional Requirements': 'Kebutuhan Tambahan', 'Selected Services': 'Layanan Terpilih', 'Send via WhatsApp': 'Kirim lewat WhatsApp', 'Copy Brief': 'Salin Brief',
    'Every project is unique. Pricing is discussed privately.': 'Setiap proyek unik. Harga dibahas secara pribadi.',
    'May': 'Mei', 'Aug': 'Agu', 'Oct': 'Okt', 'Dec': 'Des', 'MO': 'SN', 'TU': 'SL', 'WE': 'RB', 'TH': 'KM', 'FR': 'JM', 'SA': 'SB', 'SU': 'MG',
    'Confirm': 'Konfirmasi', 'Cancel': 'Batal', 'Clear': 'Hapus',
    'Let’s': 'Yuk', 'Make': 'Bikin', 'Something': 'Sesuatu', 'Got an idea?': 'Punya ide?', 'Let’s bring it to life': 'Ayo wujudkan',
    'Blan is on standby': 'Blan siap sedia', 'YOU': 'KAMU', 'Your idea': 'Ideamu', 'FROM': 'DARI', 'TO': 'KE', 'Anywhere': 'Di mana saja', 'Blancanvas': 'Blancanvas', 'Studio in': 'Studio di', 'Studio time ·': 'Jam studio ·', 'Destination time ·': 'Jam tujuan ·',
    'On the line': 'Tersambung', 'Copy address': 'Salin alamat', 'Slide to send': 'Geser untuk kirim',
    'Just a human having fun with': 'Cuma manusia yang lagi asyik main', 'pixels': 'pixel', 'What’s Inside?': 'Apa Isinya?',
    'Build with AI, powered by effort,': 'Dibangun dengan AI, ditenagai usaha,', 'Nothing’s free': 'Gak ada yang gratis', ', dude!': ', bro!',
    'Up, Up & Away!': 'Terbang ke Atas!', 'Sample design': 'Contoh desain', 'Previous': 'Sebelumnya', 'Next': 'Berikutnya', 'Concept Sample': 'Contoh Konsep', 'Concept sample': 'Contoh konsep',
    'Inside the feed': 'Di dalam feed', 'View larger': 'Lihat lebih besar', 'Back to story': 'Kembali ke story', 'Fit': 'Pas',
    'Hello,': 'Halo,', 'Creativity!': 'Kreativitas!',
    'Pick a card. It unfolds into a whole story.': 'Pilih kartu. Isinya terbuka jadi satu cerita utuh.',
    'Six feeds, six moods. Tap one.': 'Enam feed, enam suasana. Ketuk salah satu.',
    'Grab a ticket. Every design has a vibe.': 'Ambil tiket. Setiap desain punya vibe-nya.',
    'Shuffle! Nobody likes a fixed order.': 'Acak! Nggak ada yang suka urutan kaku.',
    'Turn the page. Tap a story to see it big.': 'Balik halamannya. Ketuk story untuk melihatnya besar.',
    'Five brands, twenty stories, zero cropping.': 'Lima brand, dua puluh story, tanpa dipotong.',
    'Keep scrolling. Every scroll is a new chapter.': 'Terus scroll. Tiap scroll, satu bab baru.',
    'Hit Explore Website to step inside one.': 'Tekan Jelajahi Website untuk masuk ke dalamnya.', 'Tap the arrows for the next website.': 'Ketuk panah untuk website berikutnya.',
    'This is the human behind the pixels.': 'Ini manusia di balik pixel-pixelnya.',
    'Like what you see? Let’s collaborate.': 'Suka yang kamu lihat? Yuk berkolaborasi.',
    'Slide along. Tap a card to flip it.': 'Geser terus. Ketuk kartu untuk membaliknya.',
    'Every stop taught me something new.': 'Setiap pemberhentian mengajariku hal baru.',
    'Pick what you need. I’ll do the math.': 'Pilih yang kamu butuh. Sisanya biar aku yang hitung.',
    'Add a service and your brief fills itself in.': 'Tambah layanan, brief-mu terisi sendiri.',
    'Got an idea? Slide to send it my way.': 'Punya ide? Geser untuk mengirimnya ke aku.',
    'Pick the channel you like best.': 'Pilih kanal yang paling nyaman buatmu.',
    'Make it pop!': 'Bikin lebih nendang!', 'also every client': 'klien lain juga', 'Pop. Got it. Totally clear.': 'Nendang. Oke. Jelas banget.',
    'Love it. Just one tiny change…': 'Suka banget. Cuma ganti sedikit aja…', 'famous last words': 'kata-kata terakhir yang terkenal', 'Tiny. Sure. Of course.': 'Sedikit. Iya. Tentu saja.',
    'I’ll know it when I see it.': 'Nanti juga ketahuan kalau sudah kelihatan.', 'a client, Friday, 5pm': 'klien, Jumat, jam 5 sore', 'Deep breaths, Blan.': 'Tarik napas, Blan.',
    'Yes. I’ve heard that one.': 'Iya. Sudah sering dengar yang itu.',
    'Add a service first.': 'Tambahkan layanan dulu.', 'Brief copied. Paste it into any chat.': 'Brief tersalin. Tempel di chat mana saja.', 'Copied!': 'Tersalin!'
  };
  // the texts of the Design Deck tickets, the hero note, the detail views and the portfolio pages (added to the dictionary above)
  Object.assign(D, {
    'The Design Deck': 'Dek Desain', 'Feed Design': 'Desain Feed', 'Instastory Design': 'Desain Instastory', 'Web Design': 'Desain Web', 'Story Time!': 'Waktunya Cerita!',
    'Web Chapters': 'Bab Web', 'Build Your Brief': 'Susun Brief-mu', 'Work Archive': 'Arsip Karya',
    'Websites': 'Situs Web', 'Pixel Perfect': 'Pixel Sempurna', 'blan artboard': 'artboard Blan', 'blan finishing': 'sentuhan akhir Blan', 'blan story mode': 'mode cerita Blan',
    'blan browser time': 'waktu browser Blan', 'blan studio': 'studio Blan',
    // the sticky note of the hero, and what Blan says back
    'The canvas was blank for about five minutes.': 'Kanvasnya kosong sekitar lima menit.', 'Blan, allegedly': 'Blan, katanya', 'Then I found the colour swatches.': 'Lalu aku menemukan palet warnanya.',
    'I shuffled the deck. Now I want to open everything.': 'Aku mengocok dek-nya. Sekarang aku ingin membuka semuanya.', 'Blan, easily distracted': 'Blan, gampang teralihkan', 'Go on. Pick a ticket.': 'Ayo. Pilih satu tiket.',
    'I said one more scroll. That was three grids ago.': 'Katanya scroll sekali lagi. Itu sudah tiga grid yang lalu.', 'Blan, still scrolling': 'Blan, masih scroll', 'Pick a grid. You’re already here.': 'Pilih satu grid. Kamu sudah di sini.',
    'This one’s a page-turner. Literally.': 'Yang ini bikin betah membalik halaman. Secara harfiah.', 'Blan, in story mode': 'Blan, mode cerita', 'Go ahead. Flip a page.': 'Silakan. Balik satu halaman.',
    // the detail views
    'The spark': 'Percikan', 'The mess': 'Kekacauan', 'The magic': 'Keajaiban', 'Tools': 'Alat', 'Notes': 'Catatan', 'Inside the feed': 'Di dalam feed', 'Inside the stories': 'Di dalam cerita',
    'Cover': 'Sampul', 'Loading': 'Memuat', 'Visit live site': 'Kunjungi situs',
    'Food and Beverage': 'Makanan dan Minuman', 'FOOD AND BEVERAGE': 'MAKANAN DAN MINUMAN', 'Automotive & Rubber': 'Otomotif & Karet', 'Coffee and Beverage': 'Kopi dan Minuman',
    'Automotive': 'Otomotif', 'Food & Beverage': 'Makanan & Minuman', 'Commercial': 'Komersial',
    // the portfolio pages
    'A Feed of Ideas.': 'Feed Penuh Ide.', 'From the first spark to the final post. A collection of ideas, brought into view.': 'Dari percikan pertama sampai postingan terakhir. Kumpulan ide, dihadirkan ke hadapanmu.',
    'Stories Worth a Second Tap.': 'Story yang Layak Diketuk Dua Kali.', 'Explore my Instagram Story designs, from the opening frame to the final call to action.': 'Jelajahi desain Instagram Story-ku, dari frame pembuka sampai ajakan bertindak terakhir.',
    'Not so blank anymore.': 'Sudah tidak sekosong dulu.', 'Every format, one archive. A little of everything I have been making, collected in one place.': 'Semua format, satu arsip. Sedikit dari semua yang kubuat, terkumpul di satu tempat.',
    'Basic:': 'Dasar:', 'Standard:': 'Standar:', 'Premium:': 'Premium:', 'Reset Brief': 'Atur ulang brief', 'PRESENT': 'SEKARANG', 'Until': 'Hingga'
  });
  Object.assign(D, window.BLAN_I18N_ID || {});   // the names and words of the real projects (js/i18n-projects.js)
  const DAYS = { Mon: 'Sen', Tue: 'Sel', Wed: 'Rab', Thu: 'Kam', Fri: 'Jum', Sat: 'Sab', Sun: 'Min' };
  const PLACEHOLDERS = { 'Notes: size, theme, text…': 'Catatan: ukuran, tema, teks…' };
  const MONTHS = { May: 'Mei', Aug: 'Agu', Oct: 'Okt', Dec: 'Des' };
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  const toId = (key) => {
    if (D[key]) return D[key];
    let m = /^(\d+) mos$/.exec(key); if (m) return `${m[1]} bln`;
    m = /^(\d+) mo$/.exec(key); if (m) return `${m[1]} bln`;
    m = /^(\d+) stories\.$/.exec(key); if (m) return `${m[1]} story.`;
    m = /^(Post|Story) (\d{2})(?: · (slide|frame) (\d+) of (\d+))?$/.exec(key);
    if (m) return `${m[1] === 'Post' ? 'Postingan' : 'Cerita'} ${m[2]}${m[3] ? ` · ${m[3]} ${m[4]} dari ${m[5]}` : ''}`;
    m = /^(\d{2}) ([A-Z][a-z]{2}) (\d{4})$/.exec(key); if (m && MONTHS[m[2]]) return `${m[1]} ${MONTHS[m[2]]} ${m[3]}`;
    m = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) (\d{1,2}:\d{2} [AP]M) WIB$/.exec(key); if (m) return `${DAYS[m[1]]} ${m[2]} WIB`;
    return '';
  };

  const root = document.documentElement;
  let lang = 'en';
  try { localStorage.removeItem('blan-lang'); } catch (e) { /* ignore: a language saved by an older version is dropped so every visit starts in English */ }
  const original = new WeakMap();   // text node -> its English text, while it is shown in Indonesian
  const wrote = new WeakMap();      // text node -> the Indonesian text we put there

  function translate(node) {
    const raw = node.nodeValue;
    if (wrote.get(node) === raw) return;            // our own write
    const key = norm(raw);
    if (!key || !/[A-Za-z]/.test(key)) return;
    const id = toId(key);
    if (!id) return;
    const lead = /^\s*/.exec(raw)[0], tail = /\s*$/.exec(raw)[0];
    original.set(node, raw);
    const out = lead + id + tail;
    wrote.set(node, out);
    node.nodeValue = out;
  }
  const skip = (n) => { const p = n.parentElement; return !p || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(p.tagName); };
  function walk(from, fn) {
    const w = document.createTreeWalker(from, NodeFilter.SHOW_TEXT);
    const nodes = []; let n;
    while ((n = w.nextNode())) if (!skip(n)) nodes.push(n);
    nodes.forEach(fn);
  }
  function restore(node) {
    if (original.has(node) && wrote.get(node) === node.nodeValue) node.nodeValue = original.get(node);
    original.delete(node); wrote.delete(node);
  }

  const phOriginal = new WeakMap();
  const holders = (from) => (from.nodeType === 1 ? [...(from.matches('[placeholder]') ? [from] : []), ...from.querySelectorAll('[placeholder]')] : []);
  const phSet = (e) => {
    const v = e.getAttribute('placeholder');
    if (lang === 'id' && PLACEHOLDERS[v]) { phOriginal.set(e, v); e.setAttribute('placeholder', PLACEHOLDERS[v]); }
    else if (lang !== 'id' && phOriginal.has(e)) { e.setAttribute('placeholder', phOriginal.get(e)); phOriginal.delete(e); }
  };
  const observer = new MutationObserver((list) => {
    if (lang !== 'id') return;
    for (const m of list) {
      if (m.type === 'characterData') { if (!skip(m.target)) translate(m.target); }
      else m.addedNodes.forEach((a) => { if (a.nodeType === 3) { if (!skip(a)) translate(a); } else if (a.nodeType === 1) { walk(a, translate); holders(a).forEach(phSet); } });
    }
  });
  observer.observe(document.body, { childList: true, characterData: true, subtree: true });

  function paint() {
    root.lang = lang;
    document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    document.querySelectorAll('.lang-switch').forEach((w) => { w.dataset.active = lang; });
  }
  function set(next) {
    if (next === lang) return;
    lang = next;
    observer.takeRecords();
    walk(document.body, lang === 'id' ? translate : restore);
    holders(document.body).forEach(phSet);
    paint();
    dispatchEvent(new Event('blancanvas:lang'));
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-lang]');
    if (b) set(b.dataset.lang);
  });
  if (lang === 'id') { walk(document.body, translate); holders(document.body).forEach(phSet); }
  paint();
  window.Blancanvas = window.Blancanvas || {};
  window.Blancanvas.lang = { get: () => lang, set, t: (text) => (lang === 'id' ? toId(norm(text)) || text : text) };
  if (lang === 'id') dispatchEvent(new Event('blancanvas:lang'));   // scripts that built their own text (the headline letters) follow a saved choice too
})();
