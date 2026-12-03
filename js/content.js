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
      { id: 'logo', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s6.webp', tint: '#ffe0c2', name: 'Logo Design', detail: '2 logo concepts', line: 'A mark for your brand, with two concepts to choose from.',
        imgs: ['https://img.adhityaalba.com/blancanvas/assets-work-id-kopi.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-id-orbit.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-id-bloom.webp'], deliverables: ['2 logo concepts', 'Soft file'] },
      { id: 'card', icon: 'https://img.adhityaalba.com/blancanvas/assets-services-s7.webp', tint: '#d9e6ff', name: 'Business Card Design', line: 'Business cards that carry your brand.',
        imgs: ['https://img.adhityaalba.com/blancanvas/assets-work-id-orbit.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-id-kopi.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-pack-all.webp'], deliverables: ['Business card design', 'Soft file'] },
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
    posters: ['https://img.adhityaalba.com/blancanvas/assets-work-swipe-1.webp', 'Feeds to swipe through'],
    snacks: ['https://img.adhityaalba.com/blancanvas/assets-mascot-feed-love.webp', 'Snacks for Blan'],
    desk: ['https://img.adhityaalba.com/blancanvas/assets-work-id-orbit.webp', 'Identities on a messy desk'],
    creatures: ['https://img.adhityaalba.com/blancanvas/assets-work-char-noodle.webp', 'Characters as trading cards'],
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
      { company: 'Trims Creative', role: 'Freelance Graphic Designer', period: '01,26 - 10,26', art: 'studio',
        about: 'Created strategic social media designs and cross-platform content to strengthen brand identity and expand audience reach.',
        skills: ['Social Media Design', 'Content Strategy', 'Visual Identity'] },
      { company: 'Blancanvas.lab', role: 'Freelance SEO Content Writer', period: '02,26 - 06,26', art: 'writer',
        about: 'Crafted informative and soft-selling articles, successfully ranking 4 out of 6 campaigns on the first page of Google Search.',
        skills: ['SEO Writing', 'Content Writing', 'Soft Selling'] },
      { company: 'Circle Phones', role: 'Graphic Designer', period: '08,24 - 11,24', art: 'social',
        address: 'Jl. Kyai Saleh, Mugassari, Semarang Sel, Kota Semarang',
        about: 'Designed digital marketing assets and developed content plans to support offline sales and strengthen brand identity.',
        skills: ['Digital Marketing Design', 'Content Planning', 'Brand Identity'] },
      { company: 'PT Parcelin Creative Indonesia', role: 'Graphic Design Intern', period: '10,23 - 12,23', art: 'swatch',
        address: 'Jl. Soekarno Hatta No.46, Kalicari, Kec. Pedurungan, Kota Semarang',
        about: 'Contributed to strengthening the company’s visual identity through strategic internal design execution.',
        skills: ['Graphic Design', 'Visual Identity', 'Internal Design'] },
      { company: 'Visit Indonesia', role: 'UI Design Intern', period: '10,21 - 01,22', art: 'ui',
        about: 'Redesigned the website interface to create a modern, fresh look and improve the overall user experience.',
        skills: ['UI Design', 'Web Redesign', 'User Experience'] }
    ]
  },

  worlds: {
    /* SWIPE SOCIETY (the stack of cards). These four feed grids are PLACEHOLDERS made for the preview: swap each `img` for a real
       feed design from your portfolio (portrait pictures with a 2:3 shape fit the cards best) and rewrite the words beside it. */
    posters: {
      label: 'Swipe Society', kind: 'Feed design', color: '#ff4b2b', thumb: 'https://img.adhityaalba.com/blancanvas/assets-work-swipe-1.webp',
      projects: [
        { title: 'Slow Mornings', img: 'https://img.adhityaalba.com/blancanvas/assets-work-swipe-1.webp', mood: 'warm, cosy, creamy',
          alt: 'Instagram feed grid for a coffee brand: latte art, coffee beans, a menu card and warm quote posts',
          spark: 'Sample feed: a cosy coffee brand where twelve posts still feel like one voice.',
          mess: 'Photos, quotes and menu cards fought for space until a simple rhythm settled it.',
          magic: 'A warm palette and one type style tie every tile together.' },
        { title: 'Street Future', img: 'https://img.adhityaalba.com/blancanvas/assets-work-swipe-2.webp', mood: 'loud, black and lime',
          alt: 'Instagram feed grid for a streetwear brand in black and lime with sneakers, graffiti and a drop date',
          spark: 'Sample feed: a streetwear drop that reads as a poster wall.',
          mess: 'Big type and busy collage kept stealing the show from the sneakers.',
          magic: 'Black, lime and white only, so the grid hits hard from far away.' },
        { title: 'Glow From Within', img: 'https://img.adhityaalba.com/blancanvas/assets-work-swipe-3.webp', mood: 'soft, calm, pastel',
          alt: 'Instagram feed grid for a skincare brand in sage, peach and cream with product photos and gentle quotes',
          spark: 'Sample feed: a skincare brand that feels like a slow breath.',
          mess: 'Too many products made it clinical; quiet quote tiles gave it room to rest.',
          magic: 'Pastel blocks alternate with photos so the eye always has a place to land.' },
        { title: 'Roam Far', img: 'https://img.adhityaalba.com/blancanvas/assets-work-swipe-4.webp', mood: 'bright, playful, bold',
          alt: 'Instagram feed grid for a travel brand in blue, yellow and red with destination photos and illustrated maps',
          spark: 'Sample feed: a travel brand that wants you to pack tonight.',
          mess: 'Postcards, maps and tips all shouted at once until colour blocks took turns.',
          magic: 'Primary colours and chunky type make every tile read in half a second.' }
      ]
    },
    desk: {
      label: 'Name Tags', kind: 'Brand identity', color: '#17a862', thumb: 'https://img.adhityaalba.com/blancanvas/assets-work-id-orbit.webp',
      projects: [
        { title: 'Kopi Kucing', img: 'https://img.adhityaalba.com/blancanvas/assets-work-id-kopi.webp', mood: 'purring, caffeinated',
          alt: 'Coffee shop identity on cups, bags and cards with a curled black cat mark',
          spark: 'A coffee shop with a resident cat. The cat curls up exactly like a bean.',
          mess: 'Ninety cats. Some looked like croissants.',
          magic: 'A one-colour mark that stamps, embroiders and enamels without losing the nap.' },
        { title: 'Orbit Bikes', img: 'https://img.adhityaalba.com/blancanvas/assets-work-id-orbit.webp', mood: 'quick and cheerful',
          alt: 'Bicycle workshop identity on a shirt, tote, bottle and stickers',
          spark: 'Two wheels, one loop. A repair shop is where bikes come back around.',
          mess: 'The orbit ring kept looking like a planet until it learned to hold the frame.',
          magic: 'Cobalt and lime that read from the saddle, plus a sticker set riders actually use.' },
        { title: 'Bloom & Bolt', img: 'https://img.adhityaalba.com/blancanvas/assets-work-id-bloom.webp', mood: 'practical, petal-soft',
          alt: 'Identity for a flower and hardware shop with a flower-and-hex-bolt mark',
          spark: 'One counter sells peonies and wing nuts. The brand must love both equally.',
          mess: 'Too floral: lost the plumbers. Too steel: lost the brides.',
          magic: 'A bolt at the heart of a bloom, in forest, pink and mustard.' }
      ]
    },
    creatures: {
      label: 'Creature Feature', kind: 'Character design', color: '#2845f0', thumb: 'https://img.adhityaalba.com/blancanvas/assets-work-char-noodle.webp',
      projects: [
        { title: 'Pip', img: 'https://img.adhityaalba.com/blancanvas/assets-work-char-pip.webp', mood: 'paint drop · troublemaker', stats: { Chaos: 92, Snacks: 40, Courage: 75 },
          alt: 'Pip, a glossy blue paint droplet with a roller brush',
          spark: 'The first drop that falls on a clean floor, given legs.',
          mess: 'Too round and it was a berry. The pointed tip made it paint.',
          magic: 'A silhouette you can draw in one stroke and a grin that implies a plan.' },
        { title: 'Gusto', img: 'https://img.adhityaalba.com/blancanvas/assets-work-char-gusto.webp', mood: 'storm cloud · secretly kind', stats: { Chaos: 55, Snacks: 63, Courage: 38 },
          alt: 'Gusto, a grumpy lavender cloud in yellow rain boots',
          spark: 'A cloud that is annoyed about having to rain.',
          mess: 'Crossing arms on a cloud is an engineering problem.',
          magic: 'Yellow boots: the one hint that Gusto enjoys puddles after all.' },
        { title: 'Noodle', img: 'https://img.adhityaalba.com/blancanvas/assets-work-char-noodle.webp', mood: 'very long dog · artist', stats: { Chaos: 70, Snacks: 99, Courage: 51 },
          alt: 'Noodle, a very long orange dog tied in a knot, wearing a beret',
          spark: 'A dog so long it can only sit in cursive.',
          mess: 'Untangling the knot in drawings took longer than tying it.',
          magic: 'Every pose is a new loop, so the character doubles as a type-friendly shape.' },
        { title: 'Captain Rubbit', img: 'https://img.adhityaalba.com/blancanvas/assets-work-char-rubbit.webp', mood: 'eraser · hero, shrinking', stats: { Chaos: 18, Snacks: 12, Courage: 100 },
          alt: 'Captain Rubbit, a determined pink eraser with a paper cape',
          spark: 'A hero who gets smaller every time they save the day.',
          mess: 'The brow had to do all the acting. No mouth was needed beyond a frown.',
          magic: 'A paper cape and a trail of crumbs tell the whole sad, brave story.' }
      ]
    },
    /* STORY TIME! (the book). One book per brand or project, one page per Instagram Story.
       These five books are SAMPLES made as placeholders, so each page and the cover say so. To use your own work:
       replace, add, remove or reorder items in `collections`; the tabs, the book and the page counter follow the list.
       A collection takes:
         brand, project, industry   the words on the cover, the tab and the note under the book
         color, ink, accent         the cover colour, the text colour on it, and a small accent
         sample                     true shows the "Sample" stamp and tags; delete it for real work
         stories                    the pages: { img, alt }. Use 9:16 pictures (1080 x 1920 is ideal); they are shown whole, never cropped */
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
    jeans: { w: 941, x: 220, s: 440 }, wave: { w: 512, x: 94, s: 232 }, wow: { w: 386, x: 51, s: 283 },
    think: { w: 357, x: 30, s: 266 }, jump: { w: 636, x: 191, s: 265 }, paint: { w: 872, x: 131, s: 290 },
    sit: { w: 574, x: 124, s: 325 }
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

  /* FEED BLAN! (the vending machine game). Nine snacks in a 3 x 3 grid, read left to right, top to bottom: A1 A2 A3, B1 B2 B3, C1 C2 C3.
     `pose` is the picture of Blan after eating it (a file in assets/mascot), `anim` the little dance (jitter, bounce, float, chomp,
     slurp, fizz, shiver, wiggle), and `lines` the things he might say. One is picked at random. */
  feed: {
    start: 'Psst… I’m hungry. Pick a snack!',
    idle: ['Still hungry… what else?', 'My creativity tank is waiting.', 'Another one? Please?'],
    done: '9 out of 9! I’m officially full of ideas. Thank you!',
    idlePose: 'jeans', donePose: 'feed-love',
    items: [
      { name: 'Coffee', pose: 'feed-buzz', anim: 'jitter', lines: ['Caffeine unlocked. I can see colours in HEX now!', 'One sip and my brain opened 47 tabs.', 'Is it normal to vibrate? Asking for a deadline.'] },
      { name: 'Donut', pose: 'feed-love', anim: 'bounce', lines: ['Sweet! Now every layer is perfectly aligned.', 'A donut is just a circle tool with sprinkles.', 'Sprinkles on top, creativity on tap!'] },
      { name: 'Matcha', pose: 'feed-zen', anim: 'float', lines: ['Zen mode: on. Even the kerning feels calm.', 'Matcha moment. Ctrl+Z for stress.', 'Breathe in, export out.'] },
      { name: 'Pizza', pose: 'feed-chew', anim: 'chomp', lines: ['Pizza first, brand guidelines later.', 'Cheese pull level: infinite.', 'Best triangle tool ever made.'] },
      { name: 'Noodles', pose: 'feed-chew', anim: 'slurp', lines: ['Slurp! Long noodles, longer to-do list.', 'Noodles: the original vector path.', 'Slurping at 60 frames per second.'] },
      { name: 'Soda', pose: 'wow', anim: 'fizz', lines: ['BURP! Pardon my pixels.', 'Fizzy ideas incoming!', 'That hit like a hard refresh.'] },
      { name: 'Ice Cream', pose: 'feed-freeze', anim: 'shiver', lines: ['Brain freeze! My ideas are in cold storage.', 'Too cold, too good. Save as: cone.psd.', 'Ooh, my forehead just lost its layers.'] },
      { name: 'Burger', pose: 'feed-chew', anim: 'chomp', lines: ['A stack of layers I actually enjoy organising.', 'Big burger, bigger ideas.', 'Bun, patty, cheese. Grouped and named!'] },
      { name: 'Cookies', pose: 'feed-love', anim: 'wiggle', lines: ['Crunch! Chips are just tiny dots of joy.', 'Cookies: the best kind of cache.', 'Accept all cookies. Yes, all of them.'] }
    ]
  },

  guide: {
    universe: { img: 'wow', lines: ['Fling the planets. They love it.', 'Tap a planet to land there.'] },
    posters: { img: 'jeans', lines: ['Grab the top feed and yeet it sideways.', 'Swipe left, swipe right, repeat.'] },
    snacks: { img: 'wow', lines: ['Letter, number, then PUSH.', 'Try them all. Blan is always hungry.'] },
    desk: { img: 'think', lines: ['Move anything. I’ll pretend I had it organised.', '“Tidy up” is a rumour.'] },
    designdeck: { img: 'jump', lines: ['Grab a ticket. Every design has a vibe.', 'Shuffle! Nobody likes a fixed order.'] },
    creatures: { img: 'jump', lines: ['Flip them over. Captain Rubbit is shy.', 'Shuffle! Nobody likes a fixed order.'] },
    mags: { img: 'sit', lines: ['Turn the page. Tap a story to see it big.', 'Five brands, twenty stories, zero cropping.'] },
    chapters: { img: 'think', lines: ['Keep scrolling. Every scroll is a new chapter.', 'Hit Explore Website to step inside one.'] }
  },

  /* WEB CHAPTERS: one website per chapter. These four are PLACEHOLDERS until real projects arrive.
     Add, remove or reorder items freely: the chapters, the progress numbers and the scroll length all follow this list.
     Each project takes:
       title, kind, year, desc   the words in the chapter
       url                       the page shown in the preview (a path in this site, or a full https:// address)
       host                      what the address bar shows (optional; otherwise it is taken from url)
       mode                      'live' = the page is embedded in an iframe (default)
                                 'shot' = a tall screenshot you can scroll, for sites that refuse to be embedded
       shot                      the tall screenshot for mode 'shot' (any width, the whole page top to bottom)
       thumb                     a picture for the chapter when the page cannot be shown live (optional)
       live                      a full address; adds an "Open live site" button to the preview
       bg, accent, ink           the chapter's colours: background, accent (offsets, outlines) and text
       deco                      the chapter's little decorations: 'bloom', 'kopi', 'orbit' or 'clay'
       sample                    true shows a "Sample" tag; delete it for a real project */
  chapters: {
    projects: [
      { title: 'Bloom & Co.', kind: 'Florist website', year: '2025', sample: true, deco: 'bloom', bg: '#ffd3e6', accent: '#ff3d8b', ink: '#3b1126',
        desc: 'A cheerful shop site where every petal is a button.',
        url: 'assets/sites/bloom.html', host: 'bloomandco.example', mode: 'live' },
      { title: 'Kopi Kilat', kind: 'Coffee brand site', year: '2025', sample: true, deco: 'kopi', bg: '#ffd84d', accent: '#e8452c', ink: '#2a1608',
        desc: 'Fast coffee, slow Sundays, one very bold homepage.',
        url: 'assets/sites/kopi.html', host: 'kopikilat.example', mode: 'live' },
      { title: 'Orbit Studio', kind: 'Agency landing page', year: '2024', sample: true, deco: 'orbit', bg: '#2538e6', accent: '#5fffd0', ink: '#f2f4ff',
        desc: 'A little studio site that orbits around its work.',
        url: 'assets/sites/orbit.html', host: 'orbitstudio.example', mode: 'live' },
      { title: 'Clay Club', kind: 'Shop redesign', year: '2024', sample: true, deco: 'clay', bg: '#f2a27f', accent: '#2f5d46', ink: '#2b1a12',
        desc: 'A ceramic shop shown as a scrollable screenshot, with a link to open the real thing.',
        shot: 'https://img.adhityaalba.com/blancanvas/assets-screen-shot-clay.webp', thumb: 'https://img.adhityaalba.com/blancanvas/assets-screen-shot-clay.webp', host: 'clayclub.example', mode: 'shot', live: 'https://example.com' }
    ]
  }
};
