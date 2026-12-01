/* ------------------------------------------------------------------
   Everything you are likely to change lives in this file.
   The projects below are CONCEPT SAMPLES. Swap `img` and the text
   for real work; every scene rebuilds itself from this data.
   ------------------------------------------------------------------ */
window.BLAN = {
  /* CONTACT: every value here is a PLACEHOLDER. Replace them with real ones.
     Rows that still hold a placeholder are tagged "sample" on the page and do not link anywhere.
     The postcard form opens a mail draft addressed to `email`. */
  contact: {
    email: 'hello@example.com',
    whatsapp: '+62 8xx xxxx xxxx',
    phone: '+62 21 xxxx xxxx',
    address: ['Your studio address', 'City, Country'],
    hours: [['Monday to Friday', '09.00 to 17.00'], ['Weekend', 'doodling, back Monday']],
    city: 'Jakarta',
    timezone: 'Asia/Jakarta',
    socials: [
      { name: 'Instagram', handle: '@yourhandle', url: '' },
      { name: 'Behance', handle: 'yourname', url: '' },
      { name: 'LinkedIn', handle: 'yourname', url: '' }
    ]
  },

  /* PRICE LIST: every price, duration and revision count below is a SAMPLE.
     Put your real numbers here, then set `sample` to false to remove the "sample prices" tags.
     Each service needs one plan per tier, in the same order as `tiers`. */
  pricing: {
    sample: true,
    currency: 'IDR',
    locale: 'id-ID',
    tiers: [
      { name: 'Sketch', line: 'One clear idea' },
      { name: 'Studio', line: 'Room to explore', pick: true },
      { name: 'Splash', line: 'The whole world' }
    ],
    services: [
      { id: 'poster', name: 'Poster design', line: 'Event, campaign and art posters.', color: '#ff4b2b',
        imgs: ['assets/work/poster-jazz.webp', 'assets/work/poster-robot.webp', 'assets/work/poster-rain.webp'],
        plans: [
          { price: 350000, days: 3, revisions: 1, includes: ['1 concept', '1 poster size', 'Print and screen files'] },
          { price: 750000, days: 5, revisions: 2, includes: ['2 concepts', '3 sizes', 'Custom lettering', 'Print and screen files'] },
          { price: 1500000, days: 8, revisions: 3, includes: ['3 concepts', 'Full size set', 'Custom illustration', 'Animated version'] }
        ] },
      { id: 'packaging', name: 'Packaging', line: 'Boxes, cans, labels and pouches.', color: '#ffc414',
        imgs: ['assets/work/pack-fizz.webp', 'assets/work/pack-moon.webp', 'assets/work/pack-zap.webp'],
        plans: [
          { price: 1200000, days: 7, revisions: 1, includes: ['1 product', '1 concept', 'Print-ready dieline'] },
          { price: 2800000, days: 12, revisions: 2, includes: ['Up to 3 variants', '2 concepts', 'Dielines', '3D mockups'] },
          { price: 5500000, days: 20, revisions: 3, includes: ['Up to 6 variants', 'Mascot or illustration', 'Mockups and shelf view', 'Print supervision notes'] }
        ] },
      { id: 'identity', name: 'Brand identity', line: 'Logos, colours, type and the rules.', color: '#17a862',
        imgs: ['assets/work/id-orbit.webp', 'assets/work/id-kopi.webp', 'assets/work/id-bloom.webp'],
        plans: [
          { price: 1500000, days: 7, revisions: 2, includes: ['Logo', 'Colour palette', 'Type pairing'] },
          { price: 3500000, days: 14, revisions: 3, includes: ['Logo system', 'Mini brand guide', 'Business stationery', 'Social templates'] },
          { price: 7500000, days: 25, revisions: 4, includes: ['Full identity system', 'Complete brand guide', 'Packaging or merch set', 'Launch kit'] }
        ] },
      { id: 'character', name: 'Character & mascot', line: 'A face and a personality for your brand.', color: '#2845f0',
        imgs: ['assets/work/char-noodle.webp', 'assets/work/char-pip.webp', 'assets/work/char-gusto.webp'],
        plans: [
          { price: 600000, days: 5, revisions: 1, includes: ['1 character', '1 pose', 'Transparent files'] },
          { price: 1600000, days: 10, revisions: 2, includes: ['1 character', '5 poses', 'Expression sheet', 'Sticker pack'] },
          { price: 3200000, days: 18, revisions: 3, includes: ['Character family', '10 poses', 'Character guide', 'Short animation'] }
        ] },
      { id: 'editorial', name: 'Editorial', line: 'Magazines, zines, books and reports.', color: '#ff77b7',
        imgs: ['assets/work/mag-hunger.webp', 'assets/work/mag-hands.webp', 'assets/work/mag-noise.webp'],
        plans: [
          { price: 500000, days: 4, revisions: 1, includes: ['1 cover design', 'Print-ready file'] },
          { price: 1750000, days: 10, revisions: 2, includes: ['Cover', 'Up to 16 pages', 'Layout grid and styles'] },
          { price: 4000000, days: 20, revisions: 3, includes: ['Cover', 'Up to 48 pages', 'Illustrated openers', 'Digital edition'] }
        ] }
    ],
    // `percent` is added on the services total; `price` is a flat amount.
    addons: [
      { id: 'rush', name: 'Rush delivery', percent: 30 },
      { id: 'source', name: 'Source files', price: 250000 },
      { id: 'revision', name: 'Extra revision round', price: 150000 },
      { id: 'social', name: 'Social media kit', price: 400000 }
    ]
  },

  // Preview picture and one-liner for each stop in the menu.
  menu: {
    canvas: ['assets/mascot/jeans.webp', 'Paint the blank canvas'],
    blan: ['assets/mascot/wave.webp', 'Moods, outfits and secrets'],
    universe: ['assets/mascot/paint.webp', 'Five worlds in orbit'],
    posters: ['assets/work/poster-jazz.webp', 'Posters you can throw'],
    snacks: ['assets/work/pack-fizz.webp', 'Packaging from a vending machine'],
    desk: ['assets/work/id-orbit.webp', 'Identities on a messy desk'],
    creatures: ['assets/work/char-noodle.webp', 'Characters as trading cards'],
    mags: ['assets/work/mag-hunger.webp', 'A magazine that turns'],
    adventure: ['assets/story/story-3.webp', 'A story in four chapters'],
    pricing: ['assets/work/pack-moon.webp', 'Services, packages and prices'],
    hello: ['assets/mascot/fly.webp', 'Send a postcard'],
    contact: ['assets/mascot/phone.webp', 'Email, chat and socials']
  },

  worlds: {
    posters: {
      label: 'Loud Paper', kind: 'Poster design', color: '#ff4b2b', thumb: 'assets/work/poster-market.webp',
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
    snacks: {
      label: 'Shelf Life', kind: 'Packaging', color: '#ffc414', thumb: 'assets/work/pack-fizz.webp',
      projects: [
        { code: 'A1', title: 'Fizz Monsters', img: 'assets/work/pack-fizz.webp', mood: 'loud, carbonated',
          alt: 'Three soda cans, each with a different fuzzy monster',
          spark: 'Every flavour is a creature. You don’t pick a drink, you pick a friend.',
          mess: 'The purple monster looked too scary, so it got eyebrows of mild concern.',
          magic: 'One layout, three personalities, instantly sortable from across an aisle.' },
        { code: 'A2', title: 'Moon Crumbs', img: 'assets/work/pack-moon.webp', mood: 'bedtime, but crunchy',
          alt: 'Blue cookie box with a sleepy crescent moon nibbling a cookie',
          spark: 'The moon has bite marks. Somebody should explain why.',
          mess: 'Round box, tall box, box shaped like a moon (it rolled off the table).',
          magic: 'A deep night blue that makes the warm biscuit tones glow.' },
        { code: 'B1', title: 'Sleepy Leaf', img: 'assets/work/pack-tea.webp', mood: 'soft, unhurried',
          alt: 'Green tea tin with an illustrated leaf asleep in a hammock',
          spark: 'An evening tea whose mascot is already doing what you want to do.',
          mess: 'The nightcap took longer than the logo. Worth it.',
          magic: 'Lots of breathing room on the label, so the shelf feels quieter around it.' },
        { code: 'B2', title: 'Zap! Sambal', img: 'assets/work/pack-zap.webp', mood: 'extremely awake',
          alt: 'Chili sauce bottle with a comic label of a screaming red pepper',
          spark: 'The label should look the way the first spoonful feels.',
          mess: 'Lightning bolts were added until someone flinched, then one was removed.',
          magic: 'Comic-book energy with a type lockup that survives a tiny bottle.' }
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
      label: 'Page Turners', kind: 'Editorial design', color: '#ff77b7', thumb: 'assets/work/mag-hunger.webp',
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

  adventure: [
    { img: 'assets/story/story-1.webp', title: 'The blank', text: 'Every idea starts as nothing. A big, bright, slightly terrifying nothing.', alt: 'Blan scratching their head in front of an enormous blank canvas' },
    { img: 'assets/story/story-2.webp', title: 'The spark', text: 'Then something small and strange shows up. I don’t ask where it came from. I follow it.', alt: 'Blan reaching for a tiny glowing paint creature' },
    { img: 'assets/story/story-3.webp', title: 'The mess', text: 'Forty sketches, three coffees, one scissors incident. This is the good part.', alt: 'Blan tumbling through a whirlwind of paint, pencils and paper' },
    { img: 'assets/story/story-4.webp', title: 'The extraordinary', text: 'Suddenly it’s a world. It has weather. It has a character. And it’s yours.', alt: 'Blan standing proudly as a colourful world bursts out of the canvas' }
  ],

  moods: [
    { id: 'cool', label: 'Chill', img: 'jeans', shout: 'ahem.', line: 'Arms crossed means I’m listening. Tap my things to hear about them.', bg: '#8fb8f2' },
    { id: 'wave', label: 'Hello', img: 'wave', shout: 'HIII', line: 'Oh! A visitor! Quick, act like the studio is always this clean.', bg: '#ffc414' },
    { id: 'think', label: 'Hmm', img: 'think', shout: 'hmm…', line: 'What if the logo… was also a sandwich? Hold on.', bg: '#b78cff' },
    { id: 'wow', label: 'Whoa', img: 'wow', shout: 'WHOA', line: 'Did you SEE that colour combination? I need to sit down.', bg: '#ff77b7' },
    { id: 'jump', label: 'Yes!', img: 'jump', shout: 'YES!', line: 'First try! (It was the twelfth try.)', bg: '#ff4b2b' },
    { id: 'paint', label: 'In the zone', img: 'paint', shout: 'SWOOSH', line: 'Stand back. This brush has a mind of its own.', bg: '#a6e22e' },
    { id: 'sit', label: 'Sketching', img: 'sit', shout: 'shh.', line: 'Drawing. Tongue out. Do not disturb the tongue.', bg: '#ffd9a8' }
  ],

  // Where Blan's head sits in each pose (source pixels), used by the corner guide.
  heads: {
    jeans: { w: 941, x: 220, s: 440 }, wave: { w: 512, x: 94, s: 232 }, wow: { w: 386, x: 51, s: 283 },
    think: { w: 357, x: 30, s: 266 }, jump: { w: 636, x: 191, s: 265 }, paint: { w: 872, x: 131, s: 290 },
    sit: { w: 574, x: 124, s: 325 }
  },

  guide: {
    universe: { img: 'wow', lines: ['Fling the planets. They love it.', 'Tap a planet to land there.'] },
    posters: { img: 'jeans', lines: ['Grab the top poster and yeet it sideways.', 'The fish in the hat says hello.'] },
    snacks: { img: 'wow', lines: ['Letter first, then number. Or just tap a snack.', 'B2 is spicy. You were warned.'] },
    desk: { img: 'think', lines: ['Move anything. I’ll pretend I had it organised.', '“Tidy up” is a rumour.'] },
    creatures: { img: 'jump', lines: ['Flip them over. Captain Rubbit is shy.', 'Shuffle! Nobody likes a fixed order.'] },
    mags: { img: 'sit', lines: ['Tap the cover to turn the page.', 'Issue 03 is best read loudly.'] }
  }
};
