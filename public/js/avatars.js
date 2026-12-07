// Cartoon avatars, drawn as inline SVG. Traits are picked from a hash of the
// person's name, so a character looks the same in every case. The shirt and
// background use the person's colour (CSS var --pc on the parent element).
// The victim gets a dead look: pale skin, X eyes, a wobbly mouth and a halo.

const SKIN = ['#fde0c5', '#f6cfa6', '#eab98c', '#d49a6a', '#b07246', '#8a5432', '#ffe3cf'];
const HAIR = ['#2b1b12', '#4a2c18', '#7a4a24', '#c8913f', '#e3c27a', '#a6402a', '#1e1e24', '#8d8d93', '#ece6d8', '#5b3a86'];
const STYLES = ['short', 'short', 'bob', 'long', 'long', 'bun', 'curly', 'spiky', 'bald', 'side', 'side', 'pony', 'afro'];
const EXTRAS = ['none', 'none', 'glasses', 'tophat', 'bowtie', 'earrings', 'monocle', 'beret', 'freckles', 'scarf', 'round'];
const MOUTHS = ['smile', 'smile', 'smirk', 'smirk', 'flat', 'grin', 'o'];

const cache = new Map();

function hash(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}

export function avatar(person) {
  const key = (person.victim ? '†' : '') + person.name;
  if (!cache.has(key)) cache.set(key, draw(person));
  return cache.get(key);
}

function draw(person) {
  let a = hash(person.name);
  const rand = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const take = (arr) => arr[Math.floor(rand() * arr.length)];
  const dead = !!person.victim;
  const skin = dead ? '#cfd8cc' : take(SKIN);
  const hair = take(HAIR);
  const style = take(STYLES);
  const extra = dead ? take(['none', 'bowtie', 'scarf']) : take(EXTRAS);
  const mouth = take(MOUTHS);
  const ink = '#2a1f1a';
  const s = [];

  // background + shirt in the person's colour
  s.push('<rect width="64" height="64" style="fill:var(--pc)"/><rect width="64" height="64" fill="#fff" opacity=".55"/>');
  if (dead) s.push('<rect width="64" height="64" fill="#7f8c86" opacity=".35"/>');
  if (style === 'long' || style === 'pony') s.push(`<path d="M14 30C13 11 51 11 50 30L52 54C44 58 20 58 12 54Z" fill="${hair}"/>`);
  if (style === 'afro') s.push(`<circle cx="32" cy="25" r="20" fill="${hair}"/>`);
  s.push('<path d="M7 66C9 51 19 46 32 46S55 51 57 66Z" style="fill:var(--pc)"/>');
  s.push('<path d="M26 46L32 53L38 46Z" fill="#fff" opacity=".75"/>');
  s.push(`<rect x="27" y="38" width="10" height="10" rx="3" fill="${skin}"/>`);
  if (extra === 'scarf') s.push('<path d="M22 45Q32 52 42 45L41 49Q32 56 23 49Z" fill="#c0392b"/><rect x="34" y="48" width="5" height="9" rx="2" fill="#c0392b"/>');
  if (extra === 'bowtie') s.push(`<path d="M32 48L25 44V52ZM32 48L39 44V52Z" fill="${dead ? '#333' : '#c0392b'}"/><circle cx="32" cy="48" r="1.8" fill="#222"/>`);

  // head + ears
  s.push(`<circle cx="18" cy="31" r="3.4" fill="${skin}"/><circle cx="46" cy="31" r="3.4" fill="${skin}"/>`);
  s.push(`<ellipse cx="32" cy="30" rx="14" ry="15.5" fill="${skin}"/>`);

  // hair, front
  const front = {
    short: `<path d="M17.5 28C16 13 48 13 46.5 28C44 21 37 19 32 19.5C26 19 20 21.5 17.5 28Z" fill="${hair}"/>`,
    bob: `<path d="M16 32C14 11 50 11 48 32V41H44V25C38 21 26 21 20 25V41H16Z" fill="${hair}"/>`,
    long: `<path d="M17 30C16 13 48 13 47 30C45 22 40 19 32 20C25 19 19 22 17 30Z" fill="${hair}"/>`,
    pony: `<path d="M17 28C16 13 48 13 47 28C42 20 22 20 17 28Z" fill="${hair}"/>`,
    bun: `<circle cx="32" cy="12" r="6" fill="${hair}"/><path d="M17.5 28C16 14 48 14 46.5 28C42 20 22 20 17.5 28Z" fill="${hair}"/>`,
    curly: [[19, 22], [23, 17], [29, 15], [35, 15], [41, 17], [45, 22], [17, 28], [47, 28]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.2" fill="${hair}"/>`).join(''),
    spiky: `<path d="M17 28L16 15L22 19L24 10L29 17L33 8L36 17L42 10L43 19L49 15L47 28C42 21 22 21 17 28Z" fill="${hair}"/>`,
    bald: '<ellipse cx="26" cy="19" rx="4" ry="2" fill="#fff" opacity=".35"/>',
    side: `<path d="M17 29C15 12 49 12 47 29C46 23 44 20 40 19C33 22 24 22 17 29Z" fill="${hair}"/>`,
    afro: `<path d="M18 26C20 16 44 16 46 26C40 22 24 22 18 26Z" fill="${hair}"/>`,
  }[style];
  s.push(front);

  // face
  if (dead) {
    s.push(`<g stroke="${ink}" stroke-width="2.2" stroke-linecap="round"><path d="M24 28L29 33M29 28L24 33M35 28L40 33M40 28L35 33"/></g>`);
    s.push(`<path d="M26 40q1.5-2 3 0t3 0t3 0t3 0" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`);
    s.push('<path d="M34 41q2 4 4 0" fill="#e57373" stroke="#b44" stroke-width=".8"/>');
  } else {
    s.push(`<circle cx="26.5" cy="31" r="2" fill="${ink}"/><circle cx="37.5" cy="31" r="2" fill="${ink}"/>`);
    s.push('<circle cx="27.2" cy="30.3" r=".6" fill="#fff"/><circle cx="38.2" cy="30.3" r=".6" fill="#fff"/>');
    s.push(`<path d="M23.5 26.5q3-1.6 6 0M34.5 26.5q3-1.6 6 0" fill="none" stroke="${ink}" stroke-width="1.3" stroke-linecap="round" opacity=".8"/>`);
    s.push('<circle cx="22.5" cy="36" r="2.6" fill="#ff7a7a" opacity=".25"/><circle cx="41.5" cy="36" r="2.6" fill="#ff7a7a" opacity=".25"/>');
    const m = {
      smile: 'M27.5 38.5q4.5 4 9 0',
      smirk: 'M28 39.5q5 2 8.5-2',
      flat: 'M28.5 39.5h7',
      grin: 'M27 38h10q-5 6-10 0Z',
      o: null,
    }[mouth];
    if (m) s.push(`<path d="${m}" fill="${mouth === 'grin' ? '#fff' : 'none'}" stroke="${ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`);
    else s.push(`<ellipse cx="32" cy="39.5" rx="2" ry="2.4" fill="${ink}"/>`);
  }
  s.push(`<path d="M31.5 32.5q-1.2 3 .8 3.6" fill="none" stroke="${ink}" stroke-width="1" opacity=".4" stroke-linecap="round"/>`);

  // extras
  if (extra === 'glasses' || extra === 'round') {
    const r = extra === 'round' ? 5 : 4.3;
    s.push(`<g fill="none" stroke="${ink}" stroke-width="1.5"><circle cx="26.5" cy="31" r="${r}"/><circle cx="37.5" cy="31" r="${r}"/><path d="M${26.5 + r} 31h${11 - 2 * r}M18.5 30l${8 - r} 1M45.5 30l-${8 - r} 1"/></g>`);
  }
  if (extra === 'monocle') s.push(`<circle cx="37.5" cy="31" r="4.6" fill="#fff" fill-opacity=".2" stroke="#c9a227" stroke-width="1.5"/><path d="M41.5 34q3 8-2 14" fill="none" stroke="#c9a227" stroke-width=".8"/>`);
  if (extra === 'earrings') s.push('<circle cx="17.5" cy="36" r="1.8" fill="#f2c230"/><circle cx="46.5" cy="36" r="1.8" fill="#f2c230"/>');
  if (extra === 'freckles') s.push(`<g fill="#a0522d" opacity=".55"><circle cx="23" cy="35" r=".8"/><circle cx="25.5" cy="36.5" r=".8"/><circle cx="21.5" cy="37" r=".7"/><circle cx="41" cy="35" r=".8"/><circle cx="38.5" cy="36.5" r=".8"/><circle cx="42.5" cy="37" r=".7"/></g>`);
  if (extra === 'tophat') s.push('<rect x="21" y="2" width="22" height="15" rx="1.5" fill="#222"/><rect x="21" y="13" width="22" height="3" fill="#8e2a2a"/><rect x="15" y="16" width="34" height="3.5" rx="1.7" fill="#222"/>');
  if (extra === 'beret') s.push('<path d="M15 21Q20 8 38 10Q50 12 48 20Q32 16 15 21Z" fill="#b03a48"/><circle cx="33" cy="9.5" r="1.6" fill="#b03a48"/>');

  if (dead) s.push('<ellipse cx="32" cy="6" rx="11" ry="3" fill="none" stroke="#f2c230" stroke-width="2.4"/>');
  return `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${s.join('')}</svg>`;
}
