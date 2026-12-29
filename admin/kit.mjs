/* THE KIT: what belongs to this client and not to the dashboard itself. For another client, change this file and leave the code alone.
     THEME      the fonts and colours of the dashboard (admin.css uses only the names)
     INDEXING   what the Indexing page works with (admin/server/indexing/): the address of the site, its property in Search Console exactly as it is called
                there, the IndexNow key (public by design: it is also the name of a file in the root of the site), the page of each category, where the Indonesian version is, the part of a
                page that is its own (without the frame every page shares) and the end of every page title
     SECTIONS   the parts of the site, besides the projects, that the owner can edit. Each one is a key of js/site-data.js; the form, the checks,
                the preview and the publishing steps all follow this list.
                  label, about   how the dashboard names it       at   the part of the home page its preview opens (an id in index.html)
                  fields         words (English with its Indonesian version; every sentence a visitor reads; `marks`: words
                                 between two asterisks are highlighted), text (names, the same in both languages), email, phone (with country code), url (https), choice (options; `with` fills in other values of the
                                 same part; `img` shows the options as pictures, `svg` as icons), period (MM,YY - MM,YY or MM,YY - present), tags (short words with their
                                 Indonesian version, separated by commas), flag (on or off; `def`: the value when
                                 nothing is stored, and that value is never written to the file; `toggle` draws it as a switch in a box of its own), pictures (`count` uploads, kept in
                                 `folder`; the same size limit as the projects), list (the `fields` of one item; `item` names it; `fold` lists the fields that
                                 name an item when it is folded). `must`, `max` and `hint` are optional. */
import '../js/brief-icons.js';

export const THEME = {
  fonts: 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Outfit:wght@400;500;600;700&display=swap',
  vars: {
    paper: '#fffefb', ink: '#15131a', soft: '#625f69', line: '#dddad3', wash: '#f5f3ed', sun: '#ffc414', cobalt: '#2845f0', leaf: '#0d7a45', red: '#c22412',
    // the label of each project type: ground and words. Green, yellow and red are left to the statuses (published, changed, deleted)
    'kind-feed': '#eadcff', 'kind-feed-ink': '#5b1fa6', 'kind-story': '#ffdcec', 'kind-story-ink': '#a00f5c', 'kind-web': '#dfe6ff', 'kind-web-ink': '#2038d0',
    head: '"Bricolage Grotesque", "Avenir Next", sans-serif', text: '"Outfit", "Avenir Next", sans-serif'
  }
};

export const INDEXING = {
  site: 'https://www.blancanvas.id', property: 'https://www.blancanvas.id/', indexNow: '1b4161af13dd5c647be859087cbbd8ef',
  pages: { feed: '/feed-works', story: '/story-works', web: '/web-works', all: '/all-works' }, id: '/id',   // `id`: in front of the address of the Indonesian version of a page; '' for a site in one language
  own: /<div class="cat-view">([\s\S]*?)<ul>/, suffix: ' · Blancanvas'
};

const pose = (value, label) => ({ value, label, img: `/assets/roles/${value}.webp` });   // the same pictures as js/journey.js; a new pose is a file there and a line below

const service = (value, label) => ({ value, label, svg: BLAN_BRIEF_ICONS[value] });   // the icons on the buttons of the site

export const SECTIONS = {
  contact: {
    label: 'Kontak', about: 'Email, WhatsApp, media sosial, dan kota studio.', at: 'contact',
    fields: {
      email: { type: 'email', label: 'Email', must: true, max: 120 },
      whatsapp: { type: 'phone', label: 'Nomor WhatsApp', must: true, hint: 'Pakai kode negara, contoh: +62 812-3456-7890. Enam angka terakhir disamarkan di website. Brief dari Build Your Brief juga dikirim ke nomor ini.' },
      socials: { type: 'list', label: 'Media sosial', item: 'Akun', min: 1, max: 8, hint: 'Urutan di website: Email, akun pertama, WhatsApp, lalu akun berikutnya. Akun bernama LinkedIn juga tampil di Behind The Canvas.',
        fields: {
          name: { type: 'text', label: 'Nama', must: true, max: 30, hint: 'Contoh: Instagram' },
          handle: { type: 'text', label: 'Username', must: true, max: 60, hint: 'Tulisan yang tampil di website.' },
          url: { type: 'url', label: 'Link', must: true }
        } },
      location: { type: 'words', label: 'Kota studio', must: true, max: 60, hint: 'Tampil di layar loading.' },
      timezone: { type: 'choice', label: 'Zona waktu', hint: 'Untuk jam di bagian Kontak.',
        options: [
          { value: 'Asia/Jakarta', label: 'WIB (Jakarta)', with: { timeLabel: 'WIB' } },
          { value: 'Asia/Makassar', label: 'WITA (Makassar)', with: { timeLabel: 'WITA' } },
          { value: 'Asia/Jayapura', label: 'WIT (Jayapura)', with: { timeLabel: 'WIT' } }
        ] }
    }
  },
  experience: {
    label: 'Where I’ve Been', about: 'Kartu pengalaman kerja.', at: 'journey',
    fields: {
      jobs: { type: 'list', label: 'Pekerjaan', item: 'Pekerjaan', min: 1, max: 20, fold: ['role', 'company', 'period'], hint: 'Urutan di sini sama dengan urutan kartu di website, dari kiri ke kanan.',
        fields: {
          company: { type: 'words', label: 'Perusahaan', must: true, max: 80 },
          role: { type: 'words', label: 'Posisi', must: true, max: 80 },
          period: { type: 'period', label: 'Periode', hint: 'Bulan,tahun. Contoh: 08,24 - 11,24. Masih bekerja: 12,26 - present. Lamanya dihitung sendiri.' },
          art: { type: 'choice', label: 'Pose', options: [pose('studio', 'Tablet dan stylus'), pose('writer', 'Laptop dan buku catatan'), pose('social', 'Smartphone'), pose('swatch', 'Contoh warna'), pose('ui', 'Laptop, layar website'), pose('web', 'Laptop'), pose('print', 'Poster'), pose('notebook', 'Buku catatan'), pose('camera', 'Kamera'), pose('phone', 'Merekam dengan HP'), pose('clapper', 'Papan clapper')] },
          about: { type: 'words', label: 'Tentang peran ini', must: true, max: 400, area: true },
          skills: { type: 'tags', label: 'Skill', max: 6, each: 40, hint: 'Pisahkan dengan koma, paling banyak 6. Boleh kosong.' },
          address: { type: 'words', label: 'Alamat', max: 120, hint: 'Boleh kosong.' }
        } }
    }
  },
  brief: {
    label: 'Build Your Brief', about: 'Daftar jasa, contoh gambarnya, dan paket bulanan.', at: 'services',
    fields: {
      shown: { type: 'flag', def: true, toggle: true, label: 'Tampilkan di website', hint: 'Kalau dimatikan, bagian ini hilang dari website, termasuk link Services di atas, di menu, dan di footer. Isinya tetap tersimpan dan bisa dinyalakan lagi kapan saja.' },   // js/core.js takes the section out of the page
      services: { type: 'list', label: 'Jasa', item: 'Jasa', min: 1, max: 20, fold: ['name', 'line'], hint: 'Urutan di sini sama dengan urutan tombol di website.',
        fields: {
          name: { type: 'words', label: 'Nama jasa', must: true, max: 60 },
          line: { type: 'words', label: 'Kalimat singkat', must: true, max: 200, area: true },
          icon: { type: 'choice', label: 'Ikon', options: [service('feed', 'Feed'), service('carousel', 'Carousel'), service('story', 'Story'), service('banner', 'Banner'), service('poster', 'Poster'), service('card', 'Kartu nama'), service('website', 'Website'), service('monthly', 'Kalender'), service('custom', 'Pensil')] },
          deliverables: { type: 'tags', label: 'Yang didapat', max: 10, each: 80, hint: 'Pisahkan dengan koma. Tidak dipakai kalau jasa ini memakai pilihan paket.' },
          packages: { type: 'flag', label: 'Pakai pilihan paket bulanan (diatur di bagian Paket bulanan)' },
          imgs: { type: 'pictures', label: 'Contoh gambar', count: 3, folder: 'assets/services/brief/', slots: ['Depan', 'Kanan', 'Kiri'], hint: 'Di atas 1 MB dikompres otomatis.' },
          look: { type: 'choice', label: 'Bentuk gambar', options: [{ value: 'feed', label: 'Feed 4:5' }, { value: 'story', label: 'Story 9:16' }, { value: 'mix', label: 'Ikuti bentuk tiap gambar' }], hint: 'Bagian gambar di luar bentuk ini terpotong.' },
          concept: { type: 'flag', label: 'Tampilkan label "Concept Sample" (gambarnya contoh, bukan karya klien)' }
        } },
      packages: { type: 'list', label: 'Paket bulanan', item: 'Paket', min: 1, max: 6, fold: ['name', 'line'],
        fields: {
          name: { type: 'words', label: 'Nama paket', must: true, max: 40 },
          line: { type: 'words', label: 'Kalimat singkat', must: true, max: 80 },
          includes: { type: 'tags', label: 'Isi paket', max: 10, each: 80, hint: 'Pisahkan dengan koma.' }
        } }
    }
  },
  about: {
    label: 'Behind The Canvas', about: 'Catatan, paragraf profil, nama, dan role.', at: 'behind-canvas',
    fields: {
      note: { type: 'words', label: 'Catatan', must: true, max: 160, area: true, hint: 'Tulisan tangan di bawah judul.' },
      body: { type: 'words', label: 'Paragraf profil', must: true, max: 400, area: true, marks: true },
      name: { type: 'words', label: 'Name', must: true, max: 60 },
      role: { type: 'words', label: 'Role', must: true, max: 60 }
    }
  }
};
