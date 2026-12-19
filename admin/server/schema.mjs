/* The server's check of everything the dashboard sends. Unknown fields are refused, addresses must be https or the site's own files,
   and the rules that keep every section of the public site working are enforced here, not only in the browser. */
const bad = (why) => { throw Object.assign(new Error(why), { status: 400 }); };

const text = (max = 1200) => (v, at) => (typeof v === 'string' && v.length <= max ? v : bad(`${at}: teks tidak valid`));
const need = (max = 200) => (v, at) => (text(max)(v, at).trim() ? v : bad(`${at}: wajib diisi`));
const yes = (v, at) => (typeof v === 'boolean' ? v : bad(`${at}: harus ya/tidak`));
const num = (v, at) => (Number.isFinite(v) && v >= 0 && v < 100000 ? v : bad(`${at}: angka tidak valid`));
const nul = (check) => (v, at) => (v === null ? null : check(v, at));
const hex = (v, at) => (typeof v === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v) ? v : bad(`${at}: warna harus #rrggbb`));
const web = (v, at) => (typeof v === 'string' && v.length <= 500 && /^https:\/\/[^\s"'<>\\]+$/.test(v) ? v : bad(`${at}: harus alamat https://`));
const media = (v, at) => (typeof v === 'string' && !v.includes('..') && /^(assets|admin-uploads)\/[\w./-]+$/.test(v) ? v : web(v, at));
const slug = (v, at) => (typeof v === 'string' && /^[a-z0-9][a-z0-9-]{0,60}$/.test(v) ? v : bad(`${at}: hanya huruf kecil, angka, strip`));
const list = (check, max = 40) => (v, at) => (Array.isArray(v) && v.length <= max ? v.map((x, i) => check(x, `${at}[${i}]`)) : bad(`${at}: daftar tidak valid`));
const shape = (fields, required = []) => (v, at) => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) bad(`${at}: data tidak valid`);
  for (const k of required) if (v[k] === undefined) bad(`${at}.${k}: wajib ada`);
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Object.hasOwn(fields, k) ? fields[k](x, `${at}.${k}`) : bad(`${at}.${k}: kolom tidak dikenal`)]));
};

const category = (v, at) => (['feed', 'story', 'web'].includes(v) ? v : bad(`${at}: kategori`));
const pair = list(num, 4);
const file = shape({ id: slug, title: need(120), asset: media, thumb: media, tw: num, bg: hex, headline: text(120), sector: text(120), mood: text(200), description: text(), notes: list(list(text(), 2), 6), tools: list(text(80), 30), remarks: text(), alt: text(400), width: num, height: num, format: text(80) }, ['id', 'title', 'asset', 'thumb']);
const show = shape({ title: need(), sample: yes, colors: list(hex, 6), handle: text(60), tint: hex, cols: list(pair), rows: list(pair), show: num, w: num, h: num, img: media,
  mood: text(200), alt: text(400), spark: text(), mess: text(), magic: text(), sector: text(120), tools: list(text(80), 30), remarks: text(), bg: hex, card: media }, ['title', 'img']);
const book = shape({ brand: need(), project: text(200), industry: text(80), color: hex, ink: hex, accent: hex, sample: yes,
  stories: list(shape({ img: media, alt: text(400) }, ['img'])) }, ['brand', 'stories']);
const chapter = shape({ title: need(), kind: text(120), year: nul(text(12)), deco: (v, at) => (['thief', 'pig', 'ninja', 'bath', 'bloom', 'kopi', 'orbit', 'clay', ''].includes(v) ? v : bad(`${at}: dekorasi tidak dikenal`)),
  bg: hex, accent: hex, ink: hex, desc: text(), url: web, host: text(200), mode: (v, at) => (v === 'live' || v === 'shot' ? v : bad(`${at}: live atau shot`)),
  thumb: media, shot: media, live: web, sample: yes }, ['title', 'url']);
const catalog = shape({ id: slug, slug, category, sector: text(120), title: need(), year: nul(text(12)), sample: yes,
  description: text(), files: list(file), cover: slug, live: web, mood: text(200), notes: list(list(text(), 2), 6), tools: list(text(80), 30), remarks: text() }, ['id', 'slug', 'category', 'title', 'files']);
const record = shape({ id: slug, category, visible: yes, featured: yes,
  surfaces: shape({ show, book, chapter, catalog }, ['catalog']) }, ['id', 'category', 'visible', 'surfaces']);

export function validate(projects) {
  const clean = list(record, 200)(projects, 'projects');
  const ids = new Set(), slugs = new Set();
  for (const p of clean) {
    const s = p.surfaces, name = s.catalog.title;
    if (ids.has(p.id)) bad(`${name}: id ganda`);
    ids.add(p.id);
    const key = `${p.category}/${s.catalog.slug}`;
    if (slugs.has(key)) bad(`${name}: alamat (slug) sudah dipakai`);
    slugs.add(key);
    if (s.catalog.category !== p.category) bad(`${name}: kategori tidak cocok`);
    if (!s.catalog.files.length) bad(`${name}: minimal satu gambar`);
    if (s.catalog.cover && !s.catalog.files.some((f) => f.id === s.catalog.cover)) bad(`${name}: cover tidak ada di daftar gambar`);
    if (p.category === 'feed' && !s.show) bad(`${name}: data showcase hilang`);
    if (p.category === 'story' && !s.book?.stories.length) bad(`${name}: data Story Time hilang`);
  }
  const shown = (c) => clean.filter((p) => p.category === c && p.visible);
  if (!shown('feed').some((p) => p.featured)) bad('Minimal satu project Feed harus tampil di A Few Feed Faves');
  if (shown('feed').filter((p) => p.featured).length > 4) bad('A Few Feed Faves memuat paling banyak 4 project');
  if (!shown('story').length) bad('Minimal satu project Instastory harus tampil');
  if (!shown('web').some((p) => p.surfaces.chapter)) bad('Minimal satu project Web di Web Chapters harus tampil');
  return clean;
}

export const imagesOf = (projects = []) => new Set(projects.flatMap((p) => [
  p.surfaces.show?.img, p.surfaces.chapter?.thumb, p.surfaces.chapter?.shot,
  ...(p.surfaces.book?.stories || []).map((s) => s.img),
  ...p.surfaces.catalog.files.flatMap((f) => [f.asset, f.thumb]),
].filter(Boolean)));
