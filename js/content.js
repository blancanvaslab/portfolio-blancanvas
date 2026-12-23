/* ------------------------------------------------------------------
   Everything you are likely to change lives in this file.
   The portfolio projects themselves (names, words, pictures) are in
   js/projects-data.js, written by the dashboard; every scene is built
   from that list.
   ------------------------------------------------------------------ */
window.BLAN = {
  /* CONTACT: shown in the Contact us section, the menu and the footer.
     "Write to us" and the order slip open a mail draft addressed to `email`.
     Write `whatsapp` with its country code; "Coming Soon" shows it without making it clickable.
     The page never prints the whole number: its last six digits appear as X, while tapping it still
     opens a chat with the full number. (Anyone reading the source code can still find it.) */
  contact: {
    email: 'Blancanvaslab@gmail.com',
    whatsapp: '+62 812-2952-6031',
    address: ['Based in Madiun & Semarang'],
    cities: ['Madiun', 'Semarang'],
    timezone: 'Asia/Jakarta',
    timeLabel: 'WIB',
    socials: [
      { name: 'Instagram', handle: '@aalfianrhmnsyah', url: 'https://www.instagram.com/aalfianrhmnsyah/' },
      { name: 'Behance', handle: 'alfianrhmnsyah', url: 'https://www.behance.net/alfianrhmnsyah' },
      { name: 'LinkedIn', handle: 'in/alfianrhmnsyah', url: 'https://www.linkedin.com/in/alfianrhmnsyah' }
    ]
  },

  /* THE BRIEF BUILDER (the Services page). Pick what you need, set how many, and the brief fills up. There are no prices here on
     purpose: they are agreed privately in chat. `deliverables` is what each one is, `imgs` the pictures that fan out on the card, `icon` and `tint` the little picture on its button.
     The pictures come from art-source/brief/cards.html (node tools/brief-cards.mjs). The first picture starts in front, the second at its right, the third at its left. `look`
     changes the 4:5 cards: 'story' makes all three 9:16, 'mix' gives each one the format named in `shapes`. Feed, Instastory, Website, Monthly and Custom show real projects; `concept: true` marks
     a service whose pictures are made-up examples and shows the "Concept Sample" tag: remove it when real work takes their place.
     Monthly Packages has `packages: true` and uses the three packages below instead of deliverables. */
  brief: {
    services: [
      { id: 'feed', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s1.webp', tint: '#ffe9a8', name: 'Feed Design', detail: 'Single post', line: 'Single post designs for your social media feed.',
        imgs: ['assets/services/brief/feed-1.webp', 'assets/services/brief/feed-2.webp', 'assets/services/brief/feed-3.webp'], deliverables: ['Single post design', 'Soft file'] },
      { id: 'carousel', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s2.webp', tint: '#cfe3ff', name: 'Carousel Design', detail: '4 slides per carousel', line: 'Swipeable carousels that tell a story slide by slide.',
        imgs: ['assets/services/brief/carousel-1.webp', 'assets/services/brief/carousel-2.webp', 'assets/services/brief/carousel-3.webp'], concept: true, deliverables: ['4 slides per carousel', 'Soft file'] },
      { id: 'story', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s3.webp', tint: '#ffd9cf', name: 'Instastory Design', detail: 'Single story', line: 'Vertical story designs made for small screens.',
        imgs: ['assets/services/brief/story-ramadhan.webp', 'assets/services/brief/story-imlek.webp', 'assets/services/brief/story-pasmaran.webp'], look: 'story', deliverables: ['Single story design', 'Soft file'] },
      { id: 'banner', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s4.webp', tint: '#d6f5e3', name: 'Social Media Banner', line: 'Banners and covers for your social media profiles.',
        imgs: ['assets/services/brief/banner-1.webp', 'assets/services/brief/banner-2.webp', 'assets/services/brief/banner-3.webp'], concept: true, deliverables: ['Social media banner design', 'Soft file'] },
      { id: 'poster', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s5.webp', tint: '#fff1b8', name: 'Poster Design', line: 'Event, campaign and art posters.',
        imgs: ['assets/services/brief/poster-1.webp', 'assets/services/brief/poster-2.webp', 'assets/services/brief/poster-3.webp'], concept: true, deliverables: ['Poster design', 'Soft file'] },
      { id: 'card', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s7.webp', tint: '#d9e6ff', name: 'Business Card Design', line: 'Business cards that carry your brand.',
        imgs: ['assets/services/brief/card-1.webp', 'assets/services/brief/card-2.webp', 'assets/services/brief/card-3.webp'], concept: true, deliverables: ['Business card design', 'Soft file'] },
      { id: 'website', icon: 'assets/services/website.webp', tint: '#d6e6ff', name: 'Website Design', line: 'A home for your brand on the web. Thoughtfully designed, easy to explore, and ready to make a lasting first impression.',
        imgs: ['assets/services/brief/web-1.webp', 'assets/services/brief/web-2.webp', 'assets/services/brief/web-3.webp'], deliverables: ['Landing Page', '.com Domain — 1 Year', 'Hosting', 'SSL Protection'] },
      { id: 'monthly', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s8.webp', tint: '#ffe9a8', name: 'Monthly Packages', packages: true, line: 'Regular feed designs every month. Pick a package and how many months.',
        imgs: ['assets/services/brief/monthly-1.webp', 'assets/services/brief/monthly-2.webp', 'assets/services/brief/monthly-3.webp'], deliverables: [] },
      { id: 'custom', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s9.webp', tint: '#e3f5d0', name: 'Custom Design', line: 'Something that is not on the list? Describe it in your brief.',
        imgs: ['assets/services/brief/custom-story.webp', 'assets/catalog/web-cuthief-home.webp', 'assets/services/brief/custom-feed.webp'], look: 'mix', shapes: ['story', 'web', 'feed'], deliverables: ['A design made to your own request'] }
    ],
    packages: [
      { name: 'Basic', line: '6 Feed Designs', includes: ['6 Feed Designs per month', 'Soft file', '2 revisions per week'] },
      { name: 'Standard', line: '12 Feed Designs', includes: ['12 Feed Designs per month', '1 bonus Instagram Story per month', 'Soft file', '2 revisions per week'] },
      { name: 'Premium', line: '18 Feed Designs', includes: ['18 Feed Designs per month', '2 bonus Instagram Stories per month', 'Soft file', '2 revisions per week'] }
    ]
  },

  // Preview picture and one-liner for each stop in the menu.
  menu: {
    canvas: ['https://img.adhityaalba.com/blancanvas/assets-mascot-jeans.webp', 'Hello, creativity!'],
    'behind-canvas': ['https://img.adhityaalba.com/blancanvas/assets-scenes-behind.webp', 'The person behind the canvas'],
    universe: ['https://img.adhityaalba.com/blancanvas/assets-mascot-paint.webp', 'Five worlds in orbit'],
    posters: ['https://img.adhityaalba.com/blancanvas/assets-work-swipe-1.webp', 'Pick a design, meet the story'],
    work: ['https://img.adhityaalba.com/blancanvas/assets-work-concept-feed.webp', 'A deck of designs to flip'],
    mags: ['assets/projects/kedai-rakyat-stories/IGS%2001.webp', 'Instagram Stories in the spotlight'],
    chapters: ['https://img.adhityaalba.com/blancanvas/assets-work-concept-web.webp', 'Websites, one chapter at a time'],
    services: ['https://img.adhityaalba.com/blancanvas/assets-work-pack-all.webp', 'Build your project brief'],
    contact: ['https://img.adhityaalba.com/blancanvas/assets-scenes-call.webp', 'Let’s make something'],
    journey: ['https://img.adhityaalba.com/blancanvas/assets-scenes-traveler.webp', 'Work experience, card by card']
  },

  /* WORK EXPERIENCE ("Where I've Been"), newest first.
     `period` is written MM,YY - MM,YY. For a job you still have, end it with the word present (02,26 - present): the page then
     shows PRESENT and keeps the length up to date. Both the first and the last month count, so 01,26 - 10,26 is 10 months.
     `address` and `skills` are optional: leave an address out and none is shown. The address and the skills appear on the back.
     `art` picks the pose: studio (tablet and stylus), writer (laptop and notebook), social (smartphone), swatch (colour swatches and
     drafts), ui (laptop showing a website), web (laptop), print (posters). */
  experience: {
    jobs: [
      { company: 'Freelance', role: 'Web Designer', period: '12,26 - present', art: 'web',
        address: 'Remote',
        about: 'Designed and developed client websites using AI-assisted workflows, covering design implementation, feature integration, revisions, and deployment.',
        skills: ['Web Design', 'AI-Assisted Workflow', 'Deployment'] },
      { company: 'Trims Creative', role: 'Freelance Graphic Designer', period: '01,26 - 10,26', art: 'studio',
        about: 'Executed strategic social media designs and cross-platform content strategies to elevate visual identity, expand market reach, and preserve core brand guidelines.',
        skills: ['Social Media Design', 'Content Strategy', 'Visual Identity'] },
      { company: 'Freelance', role: 'SEO Content Writer', period: '02,26 - 06,26', art: 'writer',
        about: 'Crafted informative and soft-selling articles and demonstrated high-impact SEO expertise, successfully ranking 4 out of 6 campaigns on the first page of Google Search.',
        skills: ['SEO Writing', 'Content Writing', 'Soft Selling'] },
      { company: 'Circle Phones', role: 'Graphic Designer', period: '08,24 - 11,24', art: 'social',
        address: 'Jl. Kyai Saleh, Mugassari, Semarang Sel, Kota Semarang',
        about: 'Designed high-impact digital marketing assets using Adobe Creative Suite and developed comprehensive content plans to drive offline sales conversions and strengthen brand identity.',
        skills: ['Digital Marketing Design', 'Content Planning', 'Brand Identity'] },
      { company: 'PT Parcelin Creative Indonesia', role: 'Graphic Design Intern', period: '10,23 - 12,23', art: 'swatch',
        address: 'Jl. Soekarno Hatta No.46, Kalicari, Kec. Pedurungan, Kota Semarang',
        about: 'Actively contributed to elevating the company’s professional visual identity through strategic internal design execution.',
        skills: ['Graphic Design', 'Visual Identity', 'Internal Design'] },
      { company: 'Visit Indonesia', role: 'UI Design Intern', period: '10,21 - 01,22', art: 'ui',
        about: 'Comprehensively redesigned the website interface to deliver a modern, fresh look and optimize the user experience.',
        skills: ['UI Design', 'Web Redesign', 'User Experience'] }
    ]
  },

  worlds: {
    /* "A Few Feed Faves": the cards of the home page. They come from the real projects in js/projects-data.js; `ring` lists which of them get a card. */
    posters: {
      label: 'A Few Feed Faves', kind: 'Feed design', color: '#ff4b2b', thumb: 'https://img.adhityaalba.com/blancanvas/assets-work-swipe-1.webp',
      ring: [],
      projects: []   // the real feed projects are added here (below)
    },
    mags: {
      label: 'Story Time!', kind: 'Instagram Story design', color: '#17161a', thumb: 'assets/projects/kedai-rakyat-stories/IGS%2001.webp',
      // the story spotlight on the home page starts with these pictures, in this order (neighbours differ in colour); every other story follows by itself
      order: ['02', '03', '04', '01', '05'].map((n) => `assets/projects/kedai-rakyat-stories/IGS%20${n}.webp`),
      collections: []   // the real story projects are added here (below)
    }
  },


  // Where Blan's head sits in each pose (source pixels), used by the corner guide.
  heads: {
    jeans: { w: 941, x: 220, s: 440 }, wave: { w: 512, x: 76, s: 268 }, wow: { w: 386, x: 51, s: 283 },
    think: { w: 357, x: 14, s: 298 }, jump: { w: 636, x: 191, s: 265 }, paint: { w: 872, x: 131, s: 290 },
    sit: { w: 574, x: 89, s: 400 }
  },

  /* THE DESIGN DECK (page two). The four cards and their buttons. The numbers on the tickets (design count, projects) are worked out from the
     projects of the catalog (BLAN.catalog.projects, below), so nothing here is typed in by hand and they follow every project you add. */
  deck: [
    { tint: '#ffc414', category: 'feed', badge: 'Most Loved', from: 'Social Media', fromSub: 'blan artboard', to: 'Feed Design', toSub: 'blan finishing',
      note: 'A little creativity in every scroll.', button: 'View Details' },
    { tint: '#ff4b2b', category: 'story', badge: 'Quick Hit', from: 'Social Media', fromSub: 'blan artboard', to: 'Instastory Design', toSub: 'blan story mode',
      note: 'Small screens, big impressions.', button: 'View Details' },
    { tint: '#2fbf7a', category: 'web', badge: 'Pixel Perfect', from: 'Websites', fromSub: 'blan artboard', to: 'Web Design', toSub: 'blan browser time',
      note: 'Digital spaces with a little more personality.', button: 'View Details' },
    { tint: '#ff77b7', category: 'all', badge: 'Full Set', from: 'Everything', fromSub: 'blan artboard', to: 'All Work', toSub: 'blan studio',
      note: 'A little bit of everything I’ve created.', button: 'View Details' }
  ],

  guide: {
    universe: { img: 'wow', lines: ['Fling the planets. They love it.', 'Tap a planet to land there.'] },
    posters: { img: 'jeans', lines: ['Pick a card. It unfolds into a whole story.', 'Six feeds, six moods. Tap one.'] },
    work: { img: 'jump', lines: ['Grab a ticket. Every design has a vibe.', 'Shuffle! Nobody likes a fixed order.'] },
    mags: { img: 'sit', lines: ['Round and round they go. Enjoy the view.', 'No 24-hour limit in here.'] },
    chapters: { img: 'think', lines: ['Keep scrolling. Every scroll is a new chapter.', 'Hit Explore Website to step inside one.'],
      phone: ['Tap the arrows for the next website.', 'Hit Explore Website to step inside one.'] },
    'behind-canvas': { img: 'paint', lines: ['This is the human behind the pixels.', 'Like what you see? Let’s collaborate.'] },
    journey: { img: 'jeans', lines: ['Slide along. Tap a card to flip it.', 'Every stop taught me something new.'] },
    services: { img: 'think', lines: ['Pick what you need. I’ll do the math.', 'Add a service and your brief fills itself in.'] },
    contact: { img: 'wave', lines: ['Got an idea? Slide to send it my way.', 'Pick the channel you like best.'] }
  },

  /* WEB CHAPTERS: one website per chapter. The four chapters are real sites.
     The chapters come from js/projects-data.js: a Web Design project with a `chapter` has one, and the progress numbers and the scroll length follow.
     Each chapter takes:
       title, kind, year, desc   the words in the chapter (year is optional)
       url                       the page shown in the preview (a path in this site, or a full https:// address)
       host                      what the address bar shows (optional; otherwise it is taken from url)
       mode                      'live' = the page is embedded in an iframe (default)
                                 'shot' = a tall screenshot you can scroll, for sites that refuse to be embedded
       shot                      the tall screenshot used when mode is 'shot' (any width, the page top to bottom)
       thumb                     the picture shown in the chapter itself; it scrolls with the visitor
       live                      a full address; adds an "Open live site" button to the preview (given by default for a full url)
       bg, accent, ink           the chapter's colours: background, accent (offsets, outlines) and text
       deco                      the chapter's little decorations: 'thief', 'pig', 'ninja', 'bath' (or 'bloom', 'kopi', 'orbit', 'clay')
       sample                    true shows a "Sample" tag; delete it for a real project
     The pictures in assets/chapters/ are made by `node tools/shot-sites.mjs`. Run it again when a site changes. */
  chapters: {
    projects: [   // the Web Design projects that have a `chapter` are added here (below)
    ]
  }
};

/* THE CATALOG: the four portfolio pages (/feed-works, /story-works, /web-works, /all-works).
   One list of projects feeds all of them: the folders, the counters, the file counts and "Everything" (which is simply every project, so nothing is
   repeated). A project is { id, slug, category, title, description, cover, year, files[] }; each file is { id, title, asset, thumb, alt, width, height, format }.
     asset   the large picture shown in the detail view (a CDN address, or a local file)
     thumb   a small copy used by the folders and the gallery (made into assets/catalog/)
     cover   optional: the file that fronts the folder (the first file by default)
   Add a file to `files` and the folder, its count and the gallery follow. `sample: true` shows a "Concept sample" tag: remove it for real work.
   The counters and file counts are always worked out from this list, never typed in. `year` is left empty until it is known.
   Detail views also read: `sector` (Industry), `notes` (The spark / The mess / The magic), `tools` (names of the software or tools used; the part is
   left out while the list is empty) and `remarks` (optional free text shown as Notes). A file may carry its own headline, sector, description, notes, tools and remarks. */
(() => {
  const CDN = 'https://img.adhityaalba.com/blancanvas/';
  const cdn = (name) => `${CDN}assets-${name}.webp`;   // 'work-swipe-1' is the file assets/work/swipe-1.webp on the CDN
  const DATA = (window.BLAN_PORTFOLIO || { projects: [] }).projects;   // js/projects-data.js

  BLAN.catalog = {
    home: '/work',
    pages: {
      // `path` is the address of the page (and of its projects: <path>/<slug>). Adding `look: 'slab'` would draw it as the card-slab archive instead (js/archive.js, css/archive.css)
      feed: { slug: 'feed', path: '/feed-works', label: 'Feed Design', group: 'Social Media', headline: 'A Feed of Ideas.', body: 'From the first spark to the final post. A collection of ideas, brought into view.', inside: 'Inside the Feed', color: '#ffc414', ink: '#15131a', cols: 3, menu: [cdn('work-folder-feed'), 'A feed of ideas'] },
      instastory: { slug: 'instastory', path: '/story-works', label: 'Instastory Design', group: 'Social Media', headline: 'Stories Worth a Second Tap.', body: 'Explore my Instagram Story designs, from the opening frame to the final call to action.', color: '#ff4b2b', ink: '#fff', cols: 3, menu: [cdn('work-folder-story'), 'Short stories, big energy'] },
      web: { slug: 'web', path: '/web-works', label: 'Web Design', group: 'Websites', headline: 'Build beyond the screen', body: 'More than just websites. A little world of ideas, brought to life through design.', color: '#2fbf7a', ink: '#15131a', cols: 2, menu: [cdn('work-folder-web'), 'A window into my work'] },
      all: { slug: 'all', path: '/all-works', label: 'All Work', group: 'Everything', headline: 'Not so blank anymore.', body: 'Every format, one archive. A little of everything I have been making, collected in one place.', color: '#ff77b7', ink: '#15131a', cols: 3, menu: [cdn('work-folder-all'), 'Every format, one archive'] }
    },
    // the three kinds of project and where each one lives
    categories: { feed: 'feed', story: 'instastory', web: 'web' },
    projects: [
      /* every project comes from js/projects-data.js: the feeds, then the websites, then the stories (below) */
    ]
  };
  /* ================= THE PROJECTS =================
     One entry per project in js/projects-data.js, normally written by the dashboard (admin/README.md explains every field).
       folder     the folder inside assets/projects/ that holds the pictures
       cover      the picture that fronts the project. When it is one of the posts it stays in its place in the gallery and is shown once; another file
                  opens the detail view, in front of the posts
       posts      every picture of the gallery, in the order it is shown. Neighbours with the same number are one carousel or story sequence
                  ("FEED 03 - 1", "FEED 03 - 2"; see js/feed-files.js)
       sizes      optional: the real width and height of a picture, by file name
       sector     Industry       type   the small stamp: practice, challenge or concept (none when empty)
       live       optional: the client's own upload of the work (https); the detail view then has a "See it live" button
       description (one paragraph, under the title); spark, mess, magic; tools; remarks (Notes). A part left empty is not shown at all (no heading, no gap).
       details    optional: the words of one picture, by file name; whatever is left out there is the project's
       showcase   a feed with a card in "A Few Feed Faves" (four at most)
       tr         the Indonesian version of a text, by its English text (js/i18n.js) */
  const TYPES = { practice: 'Design Practice', challenge: 'Design Challenge', concept: 'Concept Project' };
  const told = (d) => [['The spark', d.spark], ['The mess', d.mess], ['The magic', d.magic]].filter(([, words]) => words);
  const gallery = (r, kind) => {
    // `urls` is only used by the dashboard's preview, for pictures that are not on the site yet
    const at = (name) => r.urls?.[name] || encodeURI(r.folder + name);
    const size = (name) => (r.sizes?.[name] ? { width: r.sizes[name][0], height: r.sizes[name][1] } : null);
    const posts = BlanFeedFiles.arrange(r.posts, kind.words).map((f) => ({ id: `${kind.id}-${String(f.index + 1).padStart(2, '0')}`, title: f.label, asset: at(f.name), thumb: at(f.name), tw: kind.tw,
      ...(kind.every || {}), ...size(f.name), alt: `${r.title}, ${f.label}`, format: f.slides > 1 ? kind.group : kind.single, file: f.name }));
    // a picture with words of its own (r.details, by file name): its name, `description`, spark / mess / magic, `tools` and `remarks`
    Object.entries(r.details || {}).forEach(([name, d]) => {
      const f = posts.find((x) => x.file.toLowerCase() === name.toLowerCase());
      if (!f) return;
      Object.assign(f, { headline: d.headline, notes: told(d) });
      if (d.description) f.description = d.description;
      if (d.tools) f.tools = d.tools;
      if (d.remarks) f.remarks = d.remarks;
    });
    // the cover may be one of the posts, in any capitals: then it is not added a second time
    const same = posts.find((f) => f.file.toLowerCase() === r.cover.toLowerCase());
    const files = posts.slice();
    let front = same;
    if (same) Object.assign(same, kind.cover, size(same.file));
    else { front = { id: 'cover', title: 'Cover', asset: at(r.cover), thumb: at(r.cover), tw: kind.tw, ...kind.cover, ...size(r.cover), alt: `${r.title}, the cover`, format: kind.front, file: r.cover }; files.unshift(front); }
    const project = { id: r.id, slug: r.slug, category: r.category, real: true, sector: r.sector, title: r.title, year: null, tools: r.tools || [], remarks: r.remarks, stamp: TYPES[r.type],
      description: r.description || '', live: r.live || '', cover: front.id, notes: told(r), files };
    return { project, front, at };
  };
  const FEED = { id: 'post', tw: 1080, cover: { width: 1080, height: 1350 }, single: 'Feed post', group: 'Feed post · carousel', front: 'Cover · 4:5' };
  const STORY = { id: 'story', tw: 720, words: { post: 'Story', slide: 'frame' }, every: { width: 1125, height: 2000 }, cover: { width: 1125, height: 2000 },
    single: 'Instagram Story · 9:16', group: 'Instagram Story · sequence', front: 'Cover · 9:16' };

  DATA.filter((p) => p.category === 'feed').forEach((r) => {
    const { project } = gallery(r, FEED);
    BLAN.catalog.projects.push(project);
    // the home page's "A Few Feed Faves": a card with the cover
    const world = BLAN.worlds.posters, picture = r.urls?.[r.cover] || r.folder + r.cover;
    world.projects.push({ id: r.id, title: r.title, sector: r.sector, card: picture, img: picture, w: 1080, h: 1350 });
    if (r.showcase) world.ring = [...world.ring, world.projects.length - 1].slice(0, 4);
  });
  DATA.filter((p) => p.category === 'web').forEach(({ chapter, tr, type, ...r }) => {
    BLAN.catalog.projects.push({ year: null, tools: [], ...r, stamp: TYPES[type] });
    if (chapter) BLAN.chapters.projects.push({ title: r.title, ...chapter });
  });
  DATA.filter((p) => p.category === 'story').forEach((r) => {
    const { project, front } = gallery(r, STORY);
    BLAN.catalog.projects.push(project);
    // the story spotlight on the home page: the cover picture first; the other stories follow (the cover is not shown twice)
    const picture = (f) => ({ img: f.asset, asset: f.asset, alt: f.alt, title: f.headline || f.title });
    BLAN.worlds.mags.collections.push({ id: r.id, real: true, brand: r.title, project: '', industry: r.sector, color: r.color, ink: r.ink, accent: r.accent,
      cover: picture(front), stories: project.files.filter((f) => f !== front).map(picture) });
  });
})();
