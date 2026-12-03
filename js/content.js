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
      { id: 'feed', icon: 'assets/services/s1.webp', tint: '#ffe9a8', name: 'Feed Design', detail: 'Single post', line: 'Single post designs for your social media feed.',
        imgs: ['assets/work/pack-feed.webp', 'assets/work/concept-feed.webp', 'assets/work/deck-feed.webp'], deliverables: ['Single post design', 'Soft file'] },
      { id: 'carousel', icon: 'assets/services/s2.webp', tint: '#cfe3ff', name: 'Carousel Design', detail: '4 slides per carousel', line: 'Swipeable carousels that tell a story slide by slide.',
        imgs: ['assets/work/pack-feed.webp', 'assets/work/pack-story.webp', 'assets/work/concept-all.webp'], deliverables: ['4 slides per carousel', 'Soft file'] },
      { id: 'story', icon: 'assets/services/s3.webp', tint: '#ffd9cf', name: 'Instastory Design', detail: 'Single story', line: 'Vertical story designs made for small screens.',
        imgs: ['assets/work/pack-story.webp', 'assets/work/concept-story.webp', 'assets/work/deck-story.webp'], deliverables: ['Single story design', 'Soft file'] },
      { id: 'banner', icon: 'assets/services/s4.webp', tint: '#d6f5e3', name: 'Social Media Banner', line: 'Banners and covers for your social media profiles.',
        imgs: ['assets/work/pack-web.webp', 'assets/work/concept-web.webp', 'assets/work/deck-web.webp'], deliverables: ['Social media banner design', 'Soft file'] },
      { id: 'poster', icon: 'assets/services/s5.webp', tint: '#fff1b8', name: 'Poster Design', line: 'Event, campaign and art posters.',
        imgs: ['assets/work/poster-jazz.webp', 'assets/work/poster-robot.webp', 'assets/work/poster-rain.webp'], deliverables: ['Poster design', 'Soft file'] },
      { id: 'logo', icon: 'assets/services/s6.webp', tint: '#ffe0c2', name: 'Logo Design', detail: '2 logo concepts', line: 'A mark for your brand, with two concepts to choose from.',
        imgs: ['assets/work/id-kopi.webp', 'assets/work/id-orbit.webp', 'assets/work/id-bloom.webp'], deliverables: ['2 logo concepts', 'Soft file'] },
      { id: 'card', icon: 'assets/services/s7.webp', tint: '#d9e6ff', name: 'Business Card Design', line: 'Business cards that carry your brand.',
        imgs: ['assets/work/id-orbit.webp', 'assets/work/id-kopi.webp', 'assets/work/pack-all.webp'], deliverables: ['Business card design', 'Soft file'] },
      { id: 'monthly', icon: 'assets/services/s8.webp', tint: '#ffe9a8', name: 'Monthly Packages', packages: true, line: 'Regular feed designs every month. Pick a package and how many months.',
        imgs: ['assets/work/pack-all.webp', 'assets/work/deck-all.webp', 'assets/work/concept-all.webp'], deliverables: [] },
      { id: 'custom', icon: 'assets/services/s9.webp', tint: '#e3f5d0', name: 'Custom Design', line: 'Something that is not on the list? Describe it in your brief.',
        imgs: ['assets/work/concept-all.webp', 'assets/work/pack-all.webp', 'assets/work/deck-all.webp'], deliverables: ['A design made to your own request'] }
    ],
    packages: [
      { name: 'Basic', line: '6 Feed Designs', includes: ['6 Feed Designs per month', 'Soft file', '2 revisions per week'] },
      { name: 'Standard', line: '12 Feed Designs', includes: ['12 Feed Designs per month', '1 bonus Instagram Story per month', 'Soft file', '2 revisions per week'] },
      { name: 'Premium', line: '18 Feed Designs', includes: ['18 Feed Designs per month', '2 bonus Instagram Stories per month', 'Soft file', '2 revisions per week'] }
    ]
  },

  // Preview picture and one-liner for each stop in the menu.
  menu: {
    canvas: ['assets/mascot/jeans.webp', 'Hello, creativity!'],
    blan: ['assets/scenes/behind.webp', 'The person behind the canvas'],
    universe: ['assets/mascot/paint.webp', 'Five worlds in orbit'],
    posters: ['assets/work/poster-jazz.webp', 'Posters you can throw'],
    snacks: ['assets/mascot/feed-love.webp', 'Snacks for Blan'],
    desk: ['assets/work/id-orbit.webp', 'Identities on a messy desk'],
    creatures: ['assets/work/char-noodle.webp', 'Characters as trading cards'],
    designdeck: ['assets/work/concept-feed.webp', 'A deck of designs to flip'],
    mags: ['assets/work/mag-hunger.webp', 'A magazine that turns'],
    pricing: ['assets/work/pack-all.webp', 'Build your project brief'],
    contact: ['assets/scenes/call.webp', 'Let’s make something'],
    journey: ['assets/scenes/traveler.webp', 'Work experience, card by card']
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
    posters: {
      label: 'Social Canvas', kind: 'Poster design', color: '#ff4b2b', thumb: 'assets/work/poster-market.webp',
      projects: [
        { title: 'Jazz Under the Mango Trees', img: 'assets/work/poster-jazz.webp', mood: 'warm, brassy, slightly sticky',
          alt: 'Poster of a saxophone growing into a mango tree full of musicians',
          spark: 'A night concert in a garden. The stage was a tree, so the tree became the instrument.',
          mess: 'Early versions had so many mangoes that the saxophone vanished. Fruit was negotiated down.',
          magic: 'Three inks, heavy grain, and lettering that sways like it can hear the bass.' },
        { title: 'Tiny Robot Film Night', img: 'assets/work/poster-robot.webp', mood: 'shy and buttery',
          alt: 'Collage poster of a small robot hugging a popcorn bucket in a projector beam',
          spark: 'Outdoor cinema for small humans. The host should be someone their size.',
          mess: 'The robot went through four heads. The popcorn bucket stayed from sketch one.',
          magic: 'Cut-paper shapes and a single beam that points the eye straight at the snacks.' },
        { title: 'Sunday Market of Odd Things', img: 'assets/work/poster-market.webp', mood: 'crowded on purpose',
          alt: 'Dense illustrated market poster with a walking cactus and a fish selling buttons',
          spark: 'A market where you find what you weren’t looking for. The poster should work the same way.',
          mess: 'Sixty doodled vendors auditioned. The fish with the hat refused to leave.',
          magic: 'A maximal frame that rewards a second look, with a clear title path through the noise.' },
        { title: 'Rainy Season Reading Club', img: 'assets/work/poster-rain.webp', mood: 'quiet, splashy',
          alt: 'Typographic poster where letters become umbrellas and puddles, with a cat reading inside the letter O',
          spark: 'What if the letters were the ones trying to stay dry?',
          mess: 'The rain was too polite, then far too loud. Thin diagonals settled it.',
          magic: 'Type does the illustrating: umbrellas, puddles and one very cosy cat.' }
      ]
    },
    desk: {
      label: 'Name Tags', kind: 'Brand identity', color: '#17a862', thumb: 'assets/work/id-orbit.webp',
      projects: [
        { title: 'Kopi Kucing', img: 'assets/work/id-kopi.webp', mood: 'purring, caffeinated',
          alt: 'Coffee shop identity on cups, bags and cards with a curled black cat mark',
          spark: 'A coffee shop with a resident cat. The cat curls up exactly like a bean.',
          mess: 'Ninety cats. Some looked like croissants.',
          magic: 'A one-colour mark that stamps, embroiders and enamels without losing the nap.' },
        { title: 'Orbit Bikes', img: 'assets/work/id-orbit.webp', mood: 'quick and cheerful',
          alt: 'Bicycle workshop identity on a shirt, tote, bottle and stickers',
          spark: 'Two wheels, one loop. A repair shop is where bikes come back around.',
          mess: 'The orbit ring kept looking like a planet until it learned to hold the frame.',
          magic: 'Cobalt and lime that read from the saddle, plus a sticker set riders actually use.' },
        { title: 'Bloom & Bolt', img: 'assets/work/id-bloom.webp', mood: 'practical, petal-soft',
          alt: 'Identity for a flower and hardware shop with a flower-and-hex-bolt mark',
          spark: 'One counter sells peonies and wing nuts. The brand must love both equally.',
          mess: 'Too floral: lost the plumbers. Too steel: lost the brides.',
          magic: 'A bolt at the heart of a bloom, in forest, pink and mustard.' }
      ]
    },
    creatures: {
      label: 'Creature Feature', kind: 'Character design', color: '#2845f0', thumb: 'assets/work/char-noodle.webp',
      projects: [
        { title: 'Pip', img: 'assets/work/char-pip.webp', mood: 'paint drop · troublemaker', stats: { Chaos: 92, Snacks: 40, Courage: 75 },
          alt: 'Pip, a glossy blue paint droplet with a roller brush',
          spark: 'The first drop that falls on a clean floor, given legs.',
          mess: 'Too round and it was a berry. The pointed tip made it paint.',
          magic: 'A silhouette you can draw in one stroke and a grin that implies a plan.' },
        { title: 'Gusto', img: 'assets/work/char-gusto.webp', mood: 'storm cloud · secretly kind', stats: { Chaos: 55, Snacks: 63, Courage: 38 },
          alt: 'Gusto, a grumpy lavender cloud in yellow rain boots',
          spark: 'A cloud that is annoyed about having to rain.',
          mess: 'Crossing arms on a cloud is an engineering problem.',
          magic: 'Yellow boots: the one hint that Gusto enjoys puddles after all.' },
        { title: 'Noodle', img: 'assets/work/char-noodle.webp', mood: 'very long dog · artist', stats: { Chaos: 70, Snacks: 99, Courage: 51 },
          alt: 'Noodle, a very long orange dog tied in a knot, wearing a beret',
          spark: 'A dog so long it can only sit in cursive.',
          mess: 'Untangling the knot in drawings took longer than tying it.',
          magic: 'Every pose is a new loop, so the character doubles as a type-friendly shape.' },
        { title: 'Captain Rubbit', img: 'assets/work/char-rubbit.webp', mood: 'eraser · hero, shrinking', stats: { Chaos: 18, Snacks: 12, Courage: 100 },
          alt: 'Captain Rubbit, a determined pink eraser with a paper cape',
          spark: 'A hero who gets smaller every time they save the day.',
          mess: 'The brow had to do all the acting. No mouth was needed beyond a frown.',
          magic: 'A paper cape and a trail of crumbs tell the whole sad, brave story.' }
      ]
    },
    mags: {
      label: 'Page Turners', kind: 'Editorial design', color: '#9b6bff', thumb: 'assets/work/mag-hunger.webp',
      projects: [
        { title: 'Doodle 01: Hands', img: 'assets/work/mag-hands.webp', mood: 'inky fingers',
          alt: 'Magazine cover with a collage of a hand drawing itself',
          spark: 'An issue about making things should start with the tool we forget: the hand.',
          mess: 'Scanned scribbles, torn proofs and a suspicious amount of tape.',
          magic: 'Cobalt and tomato collage with a masthead that holds the pile together.' },
        { title: 'Doodle 02: Hunger', img: 'assets/work/mag-hunger.webp', mood: 'golden, slurpy',
          alt: 'Magazine cover with a fried egg sun above noodle hills',
          spark: 'Appetite as a landscape you could row across.',
          mess: 'The egg was a moon for a week. Breakfast won.',
          magic: 'A strict white frame around a very delicious horizon.' },
        { title: 'Doodle 03: Noise', img: 'assets/work/mag-noise.webp', mood: 'turn it UP',
          alt: 'Magazine cover crowded with megaphones and shouting mouths',
          spark: 'Can a printed page be too loud? Let’s find out.',
          mess: 'The masthead was redrawn in zigzags until it could be heard.',
          magic: 'Pink, lime and black halftone, stacked like a wall of speakers.' }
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
    posters: { img: 'jeans', lines: ['Grab the top poster and yeet it sideways.', 'The fish in the hat says hello.'] },
    snacks: { img: 'wow', lines: ['Letter, number, then PUSH.', 'Try them all. Blan is always hungry.'] },
    desk: { img: 'think', lines: ['Move anything. I’ll pretend I had it organised.', '“Tidy up” is a rumour.'] },
    designdeck: { img: 'jump', lines: ['Grab a ticket. Every design has a vibe.', 'Shuffle! Nobody likes a fixed order.'] },
    creatures: { img: 'jump', lines: ['Flip them over. Captain Rubbit is shy.', 'Shuffle! Nobody likes a fixed order.'] },
    mags: { img: 'sit', lines: ['Tap the cover to turn the page.', 'Issue 03 is best read loudly.'] }
  }
};
