/* PAGE LOADING, two kinds. js/catalog.js (the router) is the only caller and picks one, so they are never on screen together.
     B.pageload.run(draw)     entering a category (or the home page) from outside it: the wordmark screen, 1.5s
     B.pageload.light(draw)   moving about inside a category: a thin bar along the top; nothing is covered, held back or locked
     B.pageload.redraw(draw)  a move inside the category while the wordmark screen is still up: only what is under it changes
     B.pageload.covering()    the wordmark screen is up
     B.pageload.pending()     it is up and the new page has not been drawn yet
   draw() puts the page in place and returns what to do once the visitor can see it. A new call replaces the old one and its timers.
   Pictures are never waited for before showing a page: whatever is still on its way keeps a placeholder and the top bar.
   Styles and timelines: css/transition.css.

   The wordmark is drawn from outlines (Helvetica Neue Bold, spacing -0.045em), not typed, so every device shows the same letters. */
(() => {
  const B = window.Blancanvas;
  if (!B) return;
  const { el } = B;
  const TOTAL = 1500, PAINT = 40;      // PAINT: the cover is on screen before the page underneath is touched
  const GIVE_UP = 12000;               // the bar does not outlive a picture that never answers
  const NS = 'http://www.w3.org/2000/svg';
  const SCROLLS = new Set([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End']);
  const VIEWBOX = '54 -714 4920 727';
  const LETTERS = [
    'M433 -258Q433 -226 426 -196Q419 -166 404 -143Q389 -120 367 -107Q344 -93 312 -93Q281 -93 258 -107Q235 -120 220 -143Q205 -166 198 -196Q191 -226 191 -258Q191 -291 198 -321Q205 -351 220 -374Q235 -397 258 -411Q281 -424 312 -424Q344 -424 367 -411Q389 -397 404 -374Q419 -351 426 -321Q433 -291 433 -258ZM54 -714L54 0L189 0L189 -66L191 -66Q214 -23 259 -5Q304 13 361 13Q400 13 438 -3Q476 -19 507 -52Q537 -85 556 -137Q575 -188 575 -259Q575 -330 556 -382Q537 -433 507 -466Q476 -499 438 -515Q400 -531 361 -531Q313 -531 269 -513Q224 -494 198 -454L196 -454L196 -714Z',
    'M624 -714L624 0L766 0L766 -714Z',
    'M827 -358Q830 -408 852 -441Q874 -474 908 -494Q942 -514 985 -523Q1027 -531 1070 -531Q1109 -531 1149 -526Q1189 -520 1222 -504Q1255 -488 1276 -460Q1297 -431 1297 -384L1297 -115Q1297 -80 1301 -48Q1305 -16 1315 0L1171 0Q1167 -12 1165 -25Q1162 -37 1161 -50Q1127 -15 1081 -1Q1035 13 987 13Q950 13 918 4Q886 -5 862 -24Q838 -43 825 -72Q811 -101 811 -141Q811 -185 827 -214Q842 -242 867 -259Q891 -276 923 -285Q954 -293 986 -298Q1018 -303 1049 -306Q1080 -309 1104 -315Q1128 -321 1142 -333Q1156 -344 1155 -366Q1155 -389 1148 -403Q1140 -416 1128 -424Q1115 -431 1099 -434Q1082 -436 1063 -436Q1021 -436 997 -418Q973 -400 969 -358ZM1155 -253Q1146 -245 1133 -241Q1119 -236 1104 -233Q1088 -230 1071 -228Q1054 -226 1037 -223Q1021 -220 1006 -215Q990 -210 979 -202Q967 -193 960 -180Q953 -167 953 -147Q953 -128 960 -115Q967 -102 979 -95Q991 -87 1007 -84Q1023 -81 1040 -81Q1082 -81 1105 -95Q1128 -109 1139 -129Q1150 -148 1153 -168Q1155 -188 1155 -200Z',
    'M1362 -517L1362 0L1504 0L1504 -271Q1504 -350 1530 -385Q1556 -419 1614 -419Q1665 -419 1685 -388Q1705 -356 1705 -292L1705 0L1847 0L1847 -318Q1847 -366 1839 -406Q1830 -445 1809 -473Q1788 -500 1752 -516Q1715 -531 1658 -531Q1613 -531 1570 -511Q1527 -490 1500 -445L1497 -445L1497 -517Z',
    'M2262 -335L2401 -335Q2398 -385 2377 -422Q2356 -458 2323 -483Q2289 -507 2247 -519Q2204 -531 2158 -531Q2095 -531 2046 -510Q1997 -489 1963 -452Q1929 -414 1912 -363Q1894 -311 1894 -251Q1894 -193 1913 -145Q1932 -96 1966 -61Q2000 -26 2049 -7Q2097 13 2155 13Q2258 13 2324 -41Q2390 -95 2404 -198L2267 -198Q2260 -150 2233 -122Q2205 -93 2154 -93Q2121 -93 2098 -108Q2075 -123 2062 -147Q2048 -170 2042 -199Q2036 -228 2036 -256Q2036 -285 2042 -315Q2048 -344 2063 -369Q2077 -393 2100 -409Q2123 -424 2157 -424Q2248 -424 2262 -335Z',
    'M2433 -358Q2436 -408 2458 -441Q2480 -474 2514 -494Q2548 -514 2591 -523Q2633 -531 2676 -531Q2715 -531 2755 -526Q2795 -520 2828 -504Q2861 -488 2882 -460Q2903 -431 2903 -384L2903 -115Q2903 -80 2907 -48Q2911 -16 2921 0L2777 0Q2773 -12 2771 -25Q2768 -37 2767 -50Q2733 -15 2687 -1Q2641 13 2593 13Q2556 13 2524 4Q2492 -5 2468 -24Q2444 -43 2431 -72Q2417 -101 2417 -141Q2417 -185 2433 -214Q2448 -242 2473 -259Q2497 -276 2529 -285Q2560 -293 2592 -298Q2624 -303 2655 -306Q2686 -309 2710 -315Q2734 -321 2748 -333Q2762 -344 2761 -366Q2761 -389 2754 -403Q2746 -416 2734 -424Q2721 -431 2705 -434Q2688 -436 2669 -436Q2627 -436 2603 -418Q2579 -400 2575 -358ZM2761 -253Q2752 -245 2739 -241Q2725 -236 2710 -233Q2694 -230 2677 -228Q2660 -226 2643 -223Q2627 -220 2612 -215Q2596 -210 2585 -202Q2573 -193 2566 -180Q2559 -167 2559 -147Q2559 -128 2566 -115Q2573 -102 2585 -95Q2597 -87 2613 -84Q2629 -81 2646 -81Q2688 -81 2711 -95Q2734 -109 2745 -129Q2756 -148 2759 -168Q2761 -188 2761 -200Z',
    'M2968 -517L2968 0L3110 0L3110 -271Q3110 -350 3136 -385Q3162 -419 3220 -419Q3271 -419 3291 -388Q3311 -356 3311 -292L3311 0L3453 0L3453 -318Q3453 -366 3445 -406Q3436 -445 3415 -473Q3394 -500 3358 -516Q3321 -531 3264 -531Q3219 -531 3176 -511Q3133 -490 3106 -445L3103 -445L3103 -517Z',
    'M3802 0L3977 -517L3836 -517L3727 -164L3725 -164L3616 -517L3467 -517L3644 0Z',
    'M3985 -358Q3988 -408 4010 -441Q4032 -474 4066 -494Q4100 -514 4143 -523Q4185 -531 4228 -531Q4267 -531 4307 -526Q4347 -520 4380 -504Q4413 -488 4434 -460Q4455 -431 4455 -384L4455 -115Q4455 -80 4459 -48Q4463 -16 4473 0L4329 0Q4325 -12 4323 -25Q4320 -37 4319 -50Q4285 -15 4239 -1Q4193 13 4145 13Q4108 13 4076 4Q4044 -5 4020 -24Q3996 -43 3983 -72Q3969 -101 3969 -141Q3969 -185 3985 -214Q4000 -242 4025 -259Q4049 -276 4081 -285Q4112 -293 4144 -298Q4176 -303 4207 -306Q4238 -309 4262 -315Q4286 -321 4300 -333Q4314 -344 4313 -366Q4313 -389 4306 -403Q4298 -416 4286 -424Q4273 -431 4257 -434Q4240 -436 4221 -436Q4179 -436 4155 -418Q4131 -400 4127 -358ZM4313 -253Q4304 -245 4291 -241Q4277 -236 4262 -233Q4246 -230 4229 -228Q4212 -226 4195 -223Q4179 -220 4164 -215Q4148 -210 4137 -202Q4125 -193 4118 -180Q4111 -167 4111 -147Q4111 -128 4118 -115Q4125 -102 4137 -95Q4149 -87 4165 -84Q4181 -81 4198 -81Q4240 -81 4263 -95Q4286 -109 4297 -129Q4308 -148 4311 -168Q4313 -188 4313 -200Z',
    'M4630 -168L4495 -168Q4497 -116 4519 -82Q4540 -47 4574 -26Q4607 -5 4650 4Q4693 13 4738 13Q4782 13 4825 5Q4867 -4 4900 -25Q4933 -46 4954 -81Q4974 -115 4974 -166Q4974 -202 4960 -227Q4946 -251 4923 -268Q4900 -284 4871 -294Q4841 -304 4810 -311Q4780 -318 4751 -324Q4722 -330 4700 -338Q4677 -345 4663 -357Q4649 -369 4649 -388Q4649 -404 4657 -414Q4665 -423 4677 -428Q4688 -433 4702 -435Q4716 -436 4728 -436Q4766 -436 4794 -422Q4822 -407 4825 -366L4960 -366Q4956 -414 4936 -446Q4915 -477 4884 -496Q4853 -515 4814 -523Q4774 -531 4732 -531Q4690 -531 4650 -524Q4610 -516 4578 -498Q4546 -479 4527 -447Q4507 -415 4507 -365Q4507 -331 4521 -308Q4535 -284 4558 -269Q4581 -253 4611 -244Q4640 -234 4671 -227Q4747 -211 4790 -195Q4832 -179 4832 -147Q4832 -128 4823 -116Q4814 -103 4801 -96Q4787 -88 4771 -85Q4754 -81 4739 -81Q4718 -81 4699 -86Q4679 -91 4664 -102Q4649 -112 4640 -129Q4630 -145 4630 -168Z',
  ];
  let box = null, held = [], timers = [], draw = null, after = null;
  let bar = null, barTimers = [], waiting = 0;

  const svg = (name, attrs) => {
    const n = document.createElementNS(NS, name);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  };
  const drawing = (cls, viewBox, extra, ...paths) => {
    const s = svg('svg', { class: cls, viewBox, 'aria-hidden': 'true', focusable: 'false', ...extra });
    s.append(...paths);
    return s;
  };
  const screen = () => el('div', { class: 'pageload' },
    el('div', { class: 'pageload-mark' },
      drawing('pageload-word', VIEWBOX, {}, ...LETTERS.map((d, i) => { const p = svg('path', { d }); p.style.setProperty('--n', String(i)); return p; })),
      drawing('pageload-line', '8 0 559 40', { preserveAspectRatio: 'none' }, svg('path', { d: 'M10 17C120 6 344 5 565 9C446 16 230 18 102 24C87 25 91 28 150 30L139 35' }))),
    el('p', { class: 'sr', role: 'status', text: 'Loading the page' }));

  /* ---------- the top bar ---------- */
  function drop() {
    barTimers.forEach(clearTimeout); barTimers = [];
    waiting++;
    document.querySelectorAll('.pl-wait').forEach((n) => n.classList.remove('pl-wait'));
    bar?.remove(); bar = null;
  }
  function raise() {
    drop();
    bar = el('div', { class: 'pagebar', 'aria-hidden': 'true' });
    document.body.append(bar);
  }
  // stays until the pictures on screen are in, then runs to the end and goes
  function settle() {
    const mine = waiting;
    const done = () => {
      if (mine !== waiting || !bar) return;
      bar.classList.add('is-done');
      barTimers.push(setTimeout(drop, 420));
    };
    const missing = [...document.querySelectorAll('main img')].filter((img) => {
      if (img.complete) return false;
      const r = img.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    });
    let left = missing.length;
    if (!left) { barTimers.push(setTimeout(done, 0)); return; }
    missing.forEach((img) => {
      if (!img.closest('.is-loading')) img.classList.add('pl-wait');   // the archive's pictures bring their own placeholder
      const one = () => { img.classList.remove('pl-wait'); if (!--left) done(); };
      img.addEventListener('load', one, { once: true });
      img.addEventListener('error', one, { once: true });
    });
    barTimers.push(setTimeout(done, GIVE_UP));
  }

  /* ---------- the wordmark screen ---------- */
  // the page underneath cannot be scrolled or used meanwhile; everything here is undone by lift()
  const swallow = (e) => { e.preventDefault(); e.stopPropagation(); };
  const keys = (e) => { if (SCROLLS.has(e.key) && !e.altKey && !e.metaKey && !e.ctrlKey) { e.preventDefault(); e.stopImmediatePropagation(); } };
  // a menu or a preview left open would lie above the cover, and would keep the focus from the new page
  const shut = () => document.querySelectorAll('dialog[open]').forEach((d) => { d.close(); d.classList.remove('closing'); });

  function lift() {
    timers.forEach(clearTimeout); timers = [];
    removeEventListener('keydown', keys, true);
    held.forEach((n) => { n.inert = false; }); held = [];
    box?.remove(); box = null;
  }
  function paintPage() {
    const fn = draw;
    draw = null;
    if (fn) after = fn() || null;
  }
  function finish() {
    paintPage();
    const then = after;
    after = null;
    lift();
    then?.();
    if ([...document.querySelectorAll('main img')].some((img) => !img.complete && img.getBoundingClientRect().top < innerHeight && img.getBoundingClientRect().bottom > 0)) { raise(); settle(); }
  }

  function run(next) {
    lift(); drop(); shut();
    draw = next; after = null;
    box = screen();
    ['wheel', 'touchmove'].forEach((t) => box.addEventListener(t, swallow, { passive: false }));
    held = [...document.body.children].filter((n) => !n.inert && n.tagName !== 'SCRIPT' && n.tagName !== 'DIALOG');
    held.forEach((n) => { n.inert = true; });
    document.body.append(box);
    addEventListener('keydown', keys, true);
    timers = [setTimeout(paintPage, PAINT), setTimeout(finish, TOTAL)];
  }
  function light(next) {
    lift(); shut();
    draw = after = null;
    raise();
    next()?.();
    settle();
  }
  function redraw(next) {
    draw = next;
    paintPage();
  }
  addEventListener('pageshow', (e) => { if (!e.persisted) return; if (box) finish(); else drop(); });

  B.pageload = { run, light, redraw, covering: () => !!box, pending: () => !!draw };
})();
