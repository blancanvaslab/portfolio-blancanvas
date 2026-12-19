/* ------------------------------------------------------------------
   Everything you are likely to change lives in this file.
   The projects below are CONCEPT SAMPLES. Swap `img` and the text
   for real work; every scene rebuilds itself from this data.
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
     Monthly Packages has `packages: true` and uses the three packages below instead of deliverables. */
  brief: {
    services: [
      { id: 'feed', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s1.webp', tint: '#ffe9a8', name: 'Feed Design', detail: 'Single post', line: 'Single post designs for your social media feed.',
        imgs: ['https://img.adhityaalba.com/blancanvas/assets-work-pack-feed.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-concept-feed.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-deck-feed.webp'], deliverables: ['Single post design', 'Soft file'] },
      { id: 'carousel', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s2.webp', tint: '#cfe3ff', name: 'Carousel Design', detail: '4 slides per carousel', line: 'Swipeable carousels that tell a story slide by slide.',
        imgs: ['https://img.adhityaalba.com/blancanvas/assets-work-pack-feed.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-pack-story.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-concept-all.webp'], deliverables: ['4 slides per carousel', 'Soft file'] },
      { id: 'story', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s3.webp', tint: '#ffd9cf', name: 'Instastory Design', detail: 'Single story', line: 'Vertical story designs made for small screens.',
        imgs: ['https://img.adhityaalba.com/blancanvas/assets-work-pack-story.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-concept-story.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-deck-story.webp'], deliverables: ['Single story design', 'Soft file'] },
      { id: 'banner', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s4.webp', tint: '#d6f5e3', name: 'Social Media Banner', line: 'Banners and covers for your social media profiles.',
        imgs: ['https://img.adhityaalba.com/blancanvas/assets-work-pack-web.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-concept-web.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-deck-web.webp'], deliverables: ['Social media banner design', 'Soft file'] },
      { id: 'poster', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s5.webp', tint: '#fff1b8', name: 'Poster Design', line: 'Event, campaign and art posters.',
        imgs: ['https://img.adhityaalba.com/blancanvas/assets-work-poster-jazz.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-poster-robot.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-poster-rain.webp'], deliverables: ['Poster design', 'Soft file'] },
      { id: 'card', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s7.webp', tint: '#d9e6ff', name: 'Business Card Design', line: 'Business cards that carry your brand.',
        imgs: ['https://img.adhityaalba.com/blancanvas/assets-work-id-orbit.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-id-kopi.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-pack-all.webp'], deliverables: ['Business card design', 'Soft file'] },
      { id: 'website', icon: 'assets/services/website.webp', tint: '#d6e6ff', name: 'Website Design', line: 'A home for your brand on the web. Thoughtfully designed, easy to explore, and ready to make a lasting first impression.',
        imgs: ['https://img.adhityaalba.com/blancanvas/assets-work-pack-web.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-concept-web.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-deck-web.webp'], deliverables: ['Landing Page', '.com Domain — 1 Year', 'Hosting', 'SSL Protection'] },
      { id: 'monthly', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s8.webp', tint: '#ffe9a8', name: 'Monthly Packages', packages: true, line: 'Regular feed designs every month. Pick a package and how many months.',
        imgs: ['https://img.adhityaalba.com/blancanvas/assets-work-pack-all.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-deck-all.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-concept-all.webp'], deliverables: [] },
      { id: 'custom', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s9.webp', tint: '#e3f5d0', name: 'Custom Design', line: 'Something that is not on the list? Describe it in your brief.',
        imgs: ['https://img.adhityaalba.com/blancanvas/assets-work-concept-all.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-pack-all.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-deck-all.webp'], deliverables: ['A design made to your own request'] }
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
    blan: ['https://img.adhityaalba.com/blancanvas/assets-scenes-behind.webp', 'The person behind the canvas'],
    universe: ['https://img.adhityaalba.com/blancanvas/assets-mascot-paint.webp', 'Five worlds in orbit'],
    posters: ['https://img.adhityaalba.com/blancanvas/assets-work-swipe-1.webp', 'Pick a design, meet the story'],
    designdeck: ['https://img.adhityaalba.com/blancanvas/assets-work-concept-feed.webp', 'A deck of designs to flip'],
    mags: ['https://img.adhityaalba.com/blancanvas/assets-stories-velo-1.webp', 'Instagram Stories in a book'],
    chapters: ['https://img.adhityaalba.com/blancanvas/assets-work-concept-web.webp', 'Websites, one chapter at a time'],
    pricing: ['https://img.adhityaalba.com/blancanvas/assets-work-pack-all.webp', 'Build your project brief'],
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
    /* SWIPE SOCIETY (three cards side by side; click an artwork to unfold its story). `ring` lists which projects get a card (the four of "A Few Feed Faves"; `card` is the frameless 4:5 picture each one shows) and is the order the story modal's Previous / Next follows.
       The other fields below (cols, rows, show, colors, handle, tint) are left from the earlier deck and are not used by the cards. These four feed grids are PLACEHOLDERS made for the preview: swap each `img` for a real
       feed design from your portfolio (portrait pictures with a 2:3 shape fit the cards best) and rewrite the words beside it. */
    posters: {
      label: 'A Few Feed Faves', kind: 'Feed design', color: '#ff4b2b', thumb: 'https://img.adhityaalba.com/blancanvas/assets-work-swipe-1.webp',
      ring: [0, 1, 2, 4],
      projects: [
        { title: 'Slow Mornings', sample: true, card: 'assets/feed/fave-slow-mornings.webp', colors: ['#c8602a', '#e8d8bf', '#3a2316'], handle: 'slow.mornings', tint: '#ffb067', cols: [[38,274],[282,518],[526,762]], rows: [[62,324],[332,594],[602,864],[872,1136]], w: 800, h: 1192, img: 'https://img.adhityaalba.com/blancanvas/assets-work-swipe-1.webp', mood: 'warm, cosy, creamy',
          alt: 'Instagram feed grid for a coffee brand: latte art, coffee beans, a menu card and warm quote posts',
          spark: 'Sample feed: a cosy coffee brand where twelve posts still feel like one voice.',
          mess: 'Photos, quotes and menu cards fought for space until a simple rhythm settled it.',
          magic: 'A warm palette and one type style tie every tile together.' },
        { title: 'Jazz After Dark', w: 1080, card: 'assets/feed/sample-jazz.webp', h: 1350, sample: true, img: 'assets/feed/sample-jazz.webp', mood: 'gold on midnight, art deco',
          alt: 'Portrait concert poster in navy and gold art deco style: a saxophone, the headline Jazz After Dark and a date line',
          spark: 'Concept sample: a live-music night that has to feel like velvet before anyone hears a note.',
          mess: 'Gold ornament everywhere made the poster loud; a clear frame and one hero shape calmed it.',
          magic: 'Two colours and a strict border keep the headline readable on a small screen.' },
        { title: 'Street Future', sample: true, card: 'assets/feed/fave-street-future.webp', colors: ['#c6ff2e', '#0b0b0b', '#f1f1f1'], handle: 'street.future', tint: '#c6ff2e', cols: [[26,270],[278,522],[530,774]], rows: [[58,322],[332,592],[598,864],[872,1134]], w: 800, h: 1192, img: 'https://img.adhityaalba.com/blancanvas/assets-work-swipe-2.webp', mood: 'loud, black and lime',
          alt: 'Instagram feed grid for a streetwear brand in black and lime with sneakers, graffiti and a drop date',
          spark: 'Sample feed: a streetwear drop that reads as a poster wall.',
          mess: 'Big type and busy collage kept stealing the show from the sneakers.',
          magic: 'Black, lime and white only, so the grid hits hard from far away.' },
        { title: 'Fresh at 6AM', w: 1080, h: 1080, sample: true, img: 'assets/feed/sample-bakery.webp', mood: 'warm, hand-drawn, friendly',
          alt: 'Square feed post for a bakery: a hand-drawn croissant under the headline Fresh at 6AM on cream paper',
          spark: 'Concept sample: a neighbourhood bakery that sells the first batch of the morning.',
          mess: 'A whole counter of pastries crowded the square; one big croissant did the talking.',
          magic: 'One hand-drawn shape and a short headline read at thumb speed.' },
        { title: 'Glow From Within', sample: true, card: 'assets/feed/fave-glow-from-within.webp', colors: ['#f2b999', '#a9b89a', '#f3e9d2'], handle: 'glow.within', tint: '#ffc9b0', cols: [[0,258],[271,529],[542,800]], rows: [[32,302],[316,588],[602,876],[890,1164]], w: 800, h: 1192, img: 'https://img.adhityaalba.com/blancanvas/assets-work-swipe-3.webp', mood: 'soft, calm, pastel',
          alt: 'Instagram feed grid for a skincare brand in sage, peach and cream with product photos and gentle quotes',
          spark: 'Sample feed: a skincare brand that feels like a slow breath.',
          mess: 'Too many products made it clinical; quiet quote tiles gave it room to rest.',
          magic: 'Pastel blocks alternate with photos so the eye always has a place to land.' },
        { title: 'Roam Far', sample: true, show: 5, colors: ['#ffd23f', '#2441e0', '#e8452c'], handle: 'roam.far', tint: '#ffd23f', cols: [[26,264],[284,520],[540,776]], rows: [[48,298],[328,580],[612,862],[900,1138]], w: 800, h: 1192, img: 'https://img.adhityaalba.com/blancanvas/assets-work-swipe-4.webp', mood: 'bright, playful, bold',
          alt: 'Instagram feed grid for a travel brand in blue, yellow and red with destination photos and illustrated maps',
          spark: 'Sample feed: a travel brand that wants you to pack tonight.',
          mess: 'Postcards, maps and tips all shouted at once until colour blocks took turns.',
          magic: 'Primary colours and chunky type make every tile read in half a second.' }
      ]
    },
    mags: {
      label: 'Story Time!', kind: 'Instagram Story design', color: '#17161a', thumb: 'https://img.adhityaalba.com/blancanvas/assets-stories-velo-1.webp',
      collections: [
        { brand: 'Velo Motors', project: 'Electric launch', industry: 'Automotive', color: '#1d4bff', ink: '#ffffff', accent: '#c6ff3d', sample: true,
          stories: [
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-velo-1.webp', alt: 'Story: a sleek electric coupe on a blue gradient with the headline Silent. Fast. Yours.' },
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-velo-2.webp', alt: 'Story: spec sheet with 0 to 100 in 3.2 seconds and 520 km range' },
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-velo-3.webp', alt: 'Story: a car with four colour swatches and the headline Pick your colour' },
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-velo-4.webp', alt: 'Story: car front view with a Book a test drive button' } ] },
        { brand: 'Nari Studio', project: 'Fall drop 01', industry: 'Fashion', color: '#c8714a', ink: '#fff6ea', accent: '#15131a', sample: true,
          stories: [
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-nari-1.webp', alt: 'Story: fashion illustration of a figure in a long coat with the headline Fall Drop 01' },
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-nari-2.webp', alt: 'Story: a lookbook of three illustrated outfits' },
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-nari-3.webp', alt: 'Story: bold 30% off sale typography on terracotta' },
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-nari-4.webp', alt: 'Story: the quote Wear your mood beside a line drawing of a dress' } ] },
        { brand: 'Yuzu Fizz', project: 'Summer flavours', industry: 'Food & Beverage', color: '#ffc414', ink: '#15131a', accent: '#ff6a2b', sample: true,
          stories: [
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-yuzu-1.webp', alt: 'Story: a soda can bursting with citrus and the headline Fizz Time' },
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-yuzu-2.webp', alt: 'Story: a flavour menu with yuzu, lychee and peach' },
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-yuzu-3.webp', alt: 'Story: a poll asking which can, A or B' },
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-yuzu-4.webp', alt: 'Story: Buy 2 get 1 free promo with three cans' } ] },
        { brand: 'Pixel Pulse', project: 'Season 2 launch', industry: 'Gaming', color: '#2a1458', ink: '#ffffff', accent: '#32e6ff', sample: true,
          stories: [
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-pixel-1.webp', alt: 'Story: a pixel hero leaping over neon platforms with the headline Press Start' },
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-pixel-2.webp', alt: 'Story: a Cup Night tournament bracket of eight teams' },
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-pixel-3.webp', alt: 'Story: a character select screen with four pixel heroes' },
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-pixel-4.webp', alt: 'Story: Version 2.0 patch notes with a pixel hero and sword' } ] },
        { brand: 'Nimbus Mobile', project: '11.11 mega sale', industry: 'Commercial', color: '#6cc4f4', ink: '#0d2b45', accent: '#ff5a4d', sample: true,
          stories: [
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-nimbus-1.webp', alt: 'Story: a smartphone floating among clouds with the headline New phone, new you' },
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-nimbus-2.webp', alt: 'Story: three phone features, camera, battery and 5G' },
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-nimbus-3.webp', alt: 'Story: 11.11 mega sale with a countdown strip' },
            { img: 'https://img.adhityaalba.com/blancanvas/assets-stories-nimbus-4.webp', alt: 'Story: two hands passing a phone with a Swipe up button' } ] }
      ]
    }
  },


  // Where Blan's head sits in each pose (source pixels), used by the corner guide.
  heads: {
    jeans: { w: 941, x: 220, s: 440 }, wave: { w: 512, x: 76, s: 268 }, wow: { w: 386, x: 51, s: 283 },
    think: { w: 357, x: 14, s: 298 }, jump: { w: 636, x: 191, s: 265 }, paint: { w: 872, x: 131, s: 290 },
    sit: { w: 574, x: 89, s: 400 }
  },

  /* THE DESIGN DECK (page two). The four cards and their buttons. The numbers on the back are worked out
     from `portfolio.designs` below, so nothing here is typed in by hand. */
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

  /* PUBLISHED DESIGNS. Add one line per finished design and the Design Deck counts update by themselves:
       { id: 'feed-001', category: 'feed', project: 'Project name', brand: 'Brand name' }
     category is 'feed', 'story', 'web' or anything else (other work only counts in All Work). Leave
     project or brand out when unknown and the deck shows N/A. Repeats are only counted once. It starts
     empty on purpose: no figures are made up. */
  portfolio: {
    designs: []
  },

  guide: {
    universe: { img: 'wow', lines: ['Fling the planets. They love it.', 'Tap a planet to land there.'] },
    posters: { img: 'jeans', lines: ['Pick a card. It unfolds into a whole story.', 'Six feeds, six moods. Tap one.'] },
    designdeck: { img: 'jump', lines: ['Grab a ticket. Every design has a vibe.', 'Shuffle! Nobody likes a fixed order.'] },
    mags: { img: 'sit', lines: ['Turn the page. Tap a story to see it big.', 'Five brands, twenty stories, zero cropping.'] },
    chapters: { img: 'think', lines: ['Keep scrolling. Every scroll is a new chapter.', 'Hit Explore Website to step inside one.'],
      phone: ['Tap the arrows for the next website.', 'Hit Explore Website to step inside one.'] },
    blan: { img: 'paint', lines: ['This is the human behind the pixels.', 'Like what you see? Let’s collaborate.'] },
    journey: { img: 'jeans', lines: ['Slide along. Tap a card to flip it.', 'Every stop taught me something new.'] },
    pricing: { img: 'think', lines: ['Pick what you need. I’ll do the math.', 'Add a service and your brief fills itself in.'] },
    contact: { img: 'wave', lines: ['Got an idea? Slide to send it my way.', 'Pick the channel you like best.'] }
  },

  /* WEB CHAPTERS: one website per chapter. The four chapters are real sites.
     Add, remove or reorder items freely: the chapters, the progress numbers and the scroll length all follow this list.
     Each project takes:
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
    projects: [
      { title: 'Cuthief', kind: 'Character website', deco: 'thief', bg: '#f5ecdc', accent: '#d92d20', ink: '#1d1b2e',
        desc: 'Too cute to suspect: a pocket-sized pirate, a heist-style intro, a comic-panel origin story and a perfectly normal day told by the clock.',
        url: 'https://cuthief.xyz/', mode: 'live',
        thumb: 'assets/chapters/cuthief.webp', shot: 'assets/chapters/cuthief.webp' },
      { title: 'Pigogo', kind: 'Character website', deco: 'pig', bg: '#ffc7d6', accent: '#ff5c8a', ink: '#3a1d2a',
        desc: 'Fresh cut, pink attitude. A chill pig with a legendary bowl cut: a barber-chair intro, a three-chapter haircut story and a day on a clock.',
        url: 'https://pigogo.xyz/', mode: 'live',
        thumb: 'assets/chapters/pigogo.webp', shot: 'assets/chapters/pigogo.webp' },
      { title: 'Slownobi', kind: 'Character website', deco: 'ninja', bg: '#f1e7d1', accent: '#b53a2b', ink: '#201c18',
        desc: 'The slowest ninja alive, somehow always first. A loader at ninja pace, a forest speed ranking and a whole day in one slow turn.',
        url: 'https://slownobi.xyz/', mode: 'live',
        thumb: 'assets/chapters/slownobi.webp', shot: 'assets/chapters/slownobi.webp' }
    ]
  }
};

/* THE CATALOG: the four portfolio pages (/feed-design, /work/instastory, /work/web, /work/all).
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
  const feed = (id, title, asset, thumb, width, height, alt, format) => ({ id, title, asset, thumb, tw: 560, alt, width, height, format });
  const story = (brand, n, title, alt) => ({ id: `story-${n}`, title, asset: cdn(`stories-${brand}-${n}`), thumb: `assets/catalog/story-${brand}-${n}.webp`, tw: 480, alt, width: 720, height: 1280, format: 'Instagram Story · 9:16' });
  const stories = (brand, titles, alts) => titles.map((t, i) => story(brand, i + 1, t, alts[i]));
  const web = (slug, title) => ([
    { id: 'homepage', title: 'Homepage', asset: `assets/catalog/web-${slug}-home.webp`, thumb: `assets/catalog/web-${slug}-home-t.webp`, tw: 760, alt: `The top of the ${title} homepage in a desktop browser`, width: 1280, height: 800, format: 'Website · desktop · 16:10' },
    { id: 'full-page', title: 'Full page', asset: 'assets/chapters/' + slug + '.webp', thumb: `assets/catalog/web-${slug}-full-t.webp`, tw: 640, alt: `The whole ${title} website from top to bottom`, width: 1280, height: 4800, format: 'Website · full page' }
  ]);

  // a site shown by its homepage picture only (the popup opens the live website itself)
  const homeOnly = (slug, title) => web(slug, title).slice(0, 1);

  BLAN.catalog = {
    home: '/work',
    pages: {
      // `path` gives a page its own address. Adding `look: 'slab'` would draw it as the card-slab archive instead (js/archive.js, css/archive.css)
      feed: { slug: 'feed', path: '/feed-design', label: 'Feed Design', group: 'Social Media', headline: 'A Feed of Ideas.', body: 'From the first spark to the final post. A collection of ideas, brought into view.', inside: 'Inside the Feed', color: '#ffc414', ink: '#15131a', cols: 3, menu: [cdn('work-folder-feed'), 'A feed of ideas'] },
      instastory: { slug: 'instastory', label: 'Instastory Design', group: 'Social Media', headline: 'Short stories. Big energy.', body: 'Made for a moment. Remembered a little longer. Explore each story collection, frame by frame.', color: '#ff4b2b', ink: '#fff', cols: 3, menu: [cdn('work-folder-story'), 'Short stories, big energy'] },
      web: { slug: 'web', label: 'Web Design', group: 'Websites', headline: 'Build beyond the screen', body: 'More than just websites. A little world of ideas, brought to life through design.', color: '#2fbf7a', ink: '#15131a', cols: 2, menu: [cdn('work-folder-web'), 'A window into my work'] },
      all: { slug: 'all', label: 'All Work', group: 'Everything', headline: 'Not so blank anymore.', body: 'Every format, one archive. A little of everything I have been making, collected in one place.', color: '#ff77b7', ink: '#15131a', cols: 3, menu: [cdn('work-folder-all'), 'Every format, one archive'] }
    },
    // the three kinds of project and where each one lives
    categories: { feed: 'feed', story: 'instastory', web: 'web' },
    projects: [
      /* ---- feed ---- */
      { id: 'feed-slow-mornings', slug: 'slow-mornings', category: 'feed', sector: 'Coffee & culture', title: 'Slow Mornings', year: null, tools: [], sample: true,
        description: 'A cosy coffee brand where twelve posts still feel like one voice. Photos, quotes and menu cards fought for space until a simple rhythm settled it.',
        files: [feed('overview', 'Feed Overview', cdn('work-swipe-1'), 'assets/catalog/slow-mornings-1.webp', 800, 1192, 'Instagram feed grid for a coffee brand: latte art, coffee beans, a menu card and warm quote posts', 'Feed grid · 2:3'),
          // TEMPORARY: a second design (another picture, its own words) so a project with several designs can be previewed. Remove this entry.
          Object.assign(feed('overview-2', 'Weekend Menu', cdn('work-swipe-2'), 'assets/catalog/street-future-1.webp', 800, 1192, 'A second feed grid used as a stand-in design', 'Feed grid · 2:3'), {
            headline: 'Weekend Menu', sector: 'Food & weekends',
            description: 'Stand-in design: a weekend menu series.',
            notes: [['The spark', 'Stand-in design: weekends needed their own mood, louder than weekdays.'], ['The mess', 'Menu items, prices and photos all wanted the first row.'], ['The magic', 'One bold colour block per row sorted the order at a glance.']] })] },
      { id: 'feed-jazz-after-dark', slug: 'jazz-after-dark', category: 'feed', sector: 'Music & culture', title: 'Jazz After Dark', year: null, tools: [], sample: true,
        description: 'A live-music night that has to feel like velvet before anyone hears a note. A clear frame and one hero shape calmed the gold ornament.',
        files: [feed('post', 'Concert Post', 'assets/feed/sample-jazz.webp', 'assets/catalog/jazz-after-dark-1.webp', 1080, 1350, 'Portrait concert poster in navy and gold art deco style: a saxophone, the headline Jazz After Dark and a date line', 'Feed post · 4:5')] },
      { id: 'feed-street-future', slug: 'street-future', category: 'feed', sector: 'Fashion & streetwear', title: 'Street Future', year: null, tools: [], sample: true,
        description: 'A streetwear drop that reads as a poster wall. Black, lime and white only, so the grid hits hard from far away.',
        files: [feed('overview', 'Feed Overview', cdn('work-swipe-2'), 'assets/catalog/street-future-1.webp', 800, 1192, 'Instagram feed grid for a streetwear brand in black and lime with sneakers, graffiti and a drop date', 'Feed grid · 2:3')] },
      { id: 'feed-fresh-at-6am', slug: 'fresh-at-6am', category: 'feed', sector: 'Food & beverage', title: 'Fresh at 6AM', year: null, tools: [], sample: true,
        description: 'A neighbourhood bakery that sells the first batch of the morning. One hand-drawn shape and a short headline read at thumb speed.',
        files: [Object.assign(feed('post', 'Bakery Post', 'assets/feed/sample-bakery.webp', 'assets/catalog/fresh-at-6am-1.webp', 1080, 1080, 'Square feed post for a bakery: a hand-drawn croissant under the headline Fresh at 6AM on cream paper', 'Feed post · 1:1'), { bg: '#fcf6e6' })] },
      { id: 'feed-glow-from-within', slug: 'glow-from-within', category: 'feed', sector: 'Beauty & wellness', title: 'Glow From Within', year: null, tools: [], sample: true,
        description: 'A skincare brand that feels like a slow breath. Pastel blocks alternate with photos so the eye always has a place to land.',
        files: [feed('overview', 'Feed Overview', cdn('work-swipe-3'), 'assets/catalog/glow-from-within-1.webp', 800, 1192, 'Instagram feed grid for a skincare brand in sage, peach and cream with product photos and gentle quotes', 'Feed grid · 2:3')] },
      { id: 'feed-roam-far', slug: 'roam-far', category: 'feed', sector: 'Travel & adventure', title: 'Roam Far', year: null, tools: [], sample: true,
        description: 'A travel brand that wants you to pack tonight. Primary colours and chunky type make every tile read in half a second.',
        files: [feed('overview', 'Feed Overview', cdn('work-swipe-4'), 'assets/catalog/roam-far-1.webp', 800, 1192, 'Instagram feed grid for a travel brand in blue, yellow and red with destination photos and illustrated maps', 'Feed grid · 2:3')] },

      /* ---- instastory ---- */
      { id: 'story-velo-motors', slug: 'velo-motors', category: 'story', title: 'Velo Motors', year: null, tools: [], sample: true,
        description: 'Electric launch: four stories for an automotive brand, from the hero shot to a test-drive button.',
        files: stories('velo', ['Silent. Fast. Yours.', 'The numbers', 'Pick your colour', 'Book a test drive'], [
          'Story: a sleek electric coupe on a blue gradient with the headline Silent. Fast. Yours.', 'Story: spec sheet with 0 to 100 in 3.2 seconds and 520 km range',
          'Story: a car with four colour swatches and the headline Pick your colour', 'Story: car front view with a Book a test drive button']) },
      { id: 'story-nari-studio', slug: 'nari-studio', category: 'story', title: 'Nari Studio', year: null, tools: [], sample: true,
        description: 'Fall drop 01: four stories for a fashion label, with illustration, a lookbook, a sale and a quote.',
        files: stories('nari', ['Fall Drop 01', 'The lookbook', 'Thirty percent off', 'Wear your mood'], [
          'Story: fashion illustration of a figure in a long coat with the headline Fall Drop 01', 'Story: a lookbook of three illustrated outfits',
          'Story: bold 30% off sale typography on terracotta', 'Story: the quote Wear your mood beside a line drawing of a dress']) },
      { id: 'story-yuzu-fizz', slug: 'yuzu-fizz', category: 'story', title: 'Yuzu Fizz', year: null, tools: [], sample: true,
        description: 'Summer flavours: four stories for a soda brand, from a bursting can to a buy-two-get-one promo.',
        files: stories('yuzu', ['Fizz time', 'Flavour menu', 'Can A or can B?', 'Buy 2, get 1'], [
          'Story: a soda can bursting with citrus and the headline Fizz Time', 'Story: a flavour menu with yuzu, lychee and peach',
          'Story: a poll asking which can, A or B', 'Story: Buy 2 get 1 free promo with three cans']) },
      { id: 'story-pixel-pulse', slug: 'pixel-pulse', category: 'story', title: 'Pixel Pulse', year: null, tools: [], sample: true,
        description: 'Season 2 launch: four stories for a game, with a tournament bracket, a character select and patch notes.',
        files: stories('pixel', ['Press Start', 'Cup Night', 'Pick your hero', 'Version 2.0'], [
          'Story: a pixel hero leaping over neon platforms with the headline Press Start', 'Story: a Cup Night tournament bracket of eight teams',
          'Story: a character select screen with four pixel heroes', 'Story: Version 2.0 patch notes with a pixel hero and sword']) },
      { id: 'story-nimbus-mobile', slug: 'nimbus-mobile', category: 'story', title: 'Nimbus Mobile', year: null, tools: [], sample: true,
        description: '11.11 mega sale: four stories for a phone shop, from a floating phone to a swipe-up button.',
        files: stories('nimbus', ['New phone, new you', 'Three features', '11.11 mega sale', 'Swipe up'], [
          'Story: a smartphone floating among clouds with the headline New phone, new you', 'Story: three phone features, camera, battery and 5G',
          'Story: 11.11 mega sale with a countdown strip', 'Story: two hands passing a phone with a Swipe up button']) },

      /* ---- web: the pictures are screenshots of the live sites (made by tools/shot-sites.mjs); the Homepage file is the top of that same capture, cut to 16:10 ---- */
      { id: 'web-cuthief', slug: 'cuthief', category: 'web', title: 'Cuthief', year: null, tools: [], live: 'https://cuthief.xyz/',
        description: 'Too cute to suspect: a pocket-sized pirate, a heist-style intro, a comic-panel origin story and a perfectly normal day told by the clock.', files: web('cuthief', 'Cuthief') },
      { id: 'web-pigogo', slug: 'pigogo', category: 'web', title: 'Pigogo', year: null, tools: [], live: 'https://pigogo.xyz/',
        description: 'Fresh cut, pink attitude. A chill pig with a legendary bowl cut: a barber-chair intro, a three-chapter haircut story and a day on a clock.', files: web('pigogo', 'Pigogo') },
      { id: 'web-slownobi', slug: 'slownobi', category: 'web', title: 'Slownobi', year: null, tools: [], live: 'https://slownobi.xyz/',
        description: 'The slowest ninja alive, somehow always first. A loader at ninja pace, a forest speed ranking and a whole day in one slow turn.', files: web('slownobi', 'Slownobi') },
      { id: 'web-chickenrekt', slug: 'chicken-rekt', category: 'web', title: 'Chicken Rekt', year: null, tools: [], live: 'https://chickenrekt.xyz/',
        description: 'Slept through the alarm, showed up anyway: a very tired chicken in a torn hoodie, a split-screen morning of big plans, a daily routine and the Rekt Squad group chat.', files: homeOnly('chickenrekt', 'Chicken Rekt') },
      { id: 'web-doomspy', slug: 'doomspy', category: 'web', title: 'Doomspy', year: null, tools: [], live: 'https://doomspy.xyz/',
        description: 'A little coin at the bottom of an old wishing well, already plotting the comeback climb. A story website with a deep-well intro, tumbling coins and a playful hero.', files: homeOnly('doomspy', 'Doomspy') }
    ]
  };
  // The stories behind the feeds are written once, in BLAN.worlds.posters ("A Few Feed Faves"): the file pages read them from there.
  const told = BLAN.worlds.posters.projects;
  BLAN.catalog.projects.filter((p) => p.category === 'feed').forEach((p) => {
    const t = told.find((x) => x.title === p.title);
    if (!t) return;
    p.mood = t.mood;
    p.notes = [['The spark', t.spark], ['The mess', t.mess], ['The magic', t.magic]];
    // and the other way round: the home page's detail view reads the industry, tools and notes from the catalog
    t.sector = p.sector; t.tools = p.tools; t.remarks = p.remarks; t.bg = p.files[0].bg;
  });
  // the industry of a story brand is written once, in the Story Time book
  BLAN.catalog.projects.filter((p) => p.category === 'story').forEach((p) => {
    const book = BLAN.worlds.mags.collections.find((b) => b.brand === p.title);
    if (book && book.industry && !p.sector) p.sector = book.industry;
  });
  // TEMPORARY: every feed project without a second design gets a stand-in one, the first design of the next project with that project's words,
  // so the Previous / Next of the detail view can be tried on every feed. Remove this block when the real designs are added.
  const feeds = BLAN.catalog.projects.filter((p) => p.category === 'feed');
  const firsts = feeds.map((p) => ({ file: p.files[0], from: p }));
  feeds.forEach((p, i) => {
    if (p.files.length > 1) return;
    const { file, from } = firsts[(i + 1) % firsts.length];
    p.files.push({ ...file, id: 'design-2', title: `${from.title} (stand-in)`, headline: from.title, sector: from.sector, description: from.description, notes: from.notes, tools: from.tools });
  });
})();
