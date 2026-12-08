// Isometric furniture, drawn as inline SVG in a 100×100 box. The floor square
// is the diamond from (6,40) to (94,84); x runs to the lower right, y to the
// lower left and z up.

const S = 44, Y0 = 40;
const P = (x, y, z) => [50 + (x - y) * S, Y0 + ((x + y) * S) / 2 - z * S];
const pts = (...ps) => ps.map((p) => p.map((n) => +n.toFixed(1)).join(',')).join(' ');
const poly = (fill, ...ps) => `<polygon points="${pts(...ps)}" fill="${fill}"/>`;

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0');
  return `#${ch(n >> 16)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}

// A box from (x,y,z) of size (w,d,h): top, front-left (y = far side) and
// front-right (x = far side) faces.
function box(x, y, z, w, d, h, col) {
  const x1 = x + w, y1 = y + d, z1 = z + h;
  const st = `stroke="${shade(col, 0.55)}" stroke-width=".7" stroke-linejoin="round"`;
  return `<g ${st}>`
    + `<polygon points="${pts(P(x, y1, z), P(x1, y1, z), P(x1, y1, z1), P(x, y1, z1))}" fill="${shade(col, 0.82)}"/>`
    + `<polygon points="${pts(P(x1, y, z), P(x1, y1, z), P(x1, y1, z1), P(x1, y, z1))}" fill="${shade(col, 0.66)}"/>`
    + `<polygon points="${pts(P(x, y, z1), P(x1, y, z1), P(x1, y1, z1), P(x, y1, z1))}" fill="${col}"/>`
    + '</g>';
}
// a rectangle on the front-left face plane y = const
const faceY = (y, xa, xb, za, zb, fill) => poly(fill, P(xa, y, za), P(xb, y, za), P(xb, y, zb), P(xa, y, zb));
const shadow = (rx = 40, ry = 15, cy = 64) => `<ellipse cx="50" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000" opacity=".16"/>`;

const WOOD = '#9a6a3f', DARK_WOOD = '#6b4529';

function table() {
  const legs = [[0.12, 0.12], [0.8, 0.12], [0.12, 0.8], [0.8, 0.8]].map(([x, y]) => box(x, y, 0, 0.08, 0.08, 0.42, DARK_WOOD));
  return shadow(38, 16) + legs.join('') + box(0.06, 0.06, 0.42, 0.88, 0.88, 0.08, '#b5834f');
}

function bed() {
  return shadow(40, 17)
    + box(0.08, 0.04, 0, 0.84, 0.08, 0.58, DARK_WOOD) // headboard
    + box(0.08, 0.12, 0, 0.84, 0.8, 0.2, WOOD) // frame
    + box(0.1, 0.14, 0.2, 0.8, 0.76, 0.09, '#f3ede2') // mattress
    + box(0.2, 0.18, 0.29, 0.6, 0.18, 0.07, '#ffffff') // pillow
    + box(0.09, 0.44, 0.2, 0.82, 0.48, 0.13, '#5b7fb8') // blanket
    + box(0.09, 0.44, 0.33, 0.82, 0.07, 0.001, '#e9eef7'); // turned-down sheet
}

function shelf() {
  const x0 = 0.04, x1 = 0.96, y0 = 0.2, y1 = 0.58;
  let s = shadow(42, 15, 64) + box(x0, y0, 0, x1 - x0, y1 - y0, 0.98, '#7a4f2e');
  const fy = y1 + 0.002;
  const levels = [[0.06, 0.33], [0.38, 0.64], [0.69, 0.93]];
  const colors = ['#c0392b', '#2e86ab', '#e1b12c', '#3c9d5d', '#8e5cc4', '#d35400', '#34495e', '#e0607e'];
  levels.forEach(([za, zb], li) => {
    s += faceY(fy, x0 + 0.05, x1 - 0.05, za, zb, '#3b2516');
    let x = x0 + 0.07, k = li * 3;
    const widths = [0.07, 0.09, 0.06, 0.08, 0.1, 0.07, 0.06, 0.09];
    while (x < x1 - 0.14) {
      const w = widths[k % widths.length];
      const top = zb - 0.02 - ((k * 7) % 5) * 0.012;
      s += faceY(fy + 0.001, x, x + w - 0.012, za, top, colors[k % colors.length]);
      x += w;
      k++;
    }
  });
  return s;
}

function crates() {
  const c = '#c49a5c';
  return shadow(42, 17)
    + box(0.06, 0.08, 0, 0.42, 0.42, 0.38, c)
    + box(0.54, 0.12, 0, 0.38, 0.38, 0.32, shade(c, 0.93))
    + box(0.12, 0.14, 0.38, 0.32, 0.32, 0.3, shade(c, 1.06))
    + box(0.3, 0.54, 0, 0.42, 0.38, 0.34, c);
}

function barrel(x, y, h, col) {
  const [bx, by] = P(x, y, 0), rx = 15, ry = 7.5, top = by - h * S;
  const hoop = (yy) => `<path d="M${bx - rx} ${yy}A${rx} ${ry} 0 0 0 ${bx + rx} ${yy}" fill="none" stroke="#3a3a3a" stroke-width="1.6"/>`;
  return `<path d="M${bx - rx} ${top}V${by}A${rx} ${ry} 0 0 0 ${bx + rx} ${by}V${top}Z" fill="${col}" stroke="${shade(col, 0.55)}" stroke-width=".7"/>`
    + `<path d="M${bx - 4} ${top + 4}V${by + 6}" stroke="#fff" stroke-opacity=".18" stroke-width="5"/>`
    + hoop(top + 6) + hoop(by - 5)
    + `<ellipse cx="${bx}" cy="${top}" rx="${rx}" ry="${ry}" fill="${shade(col, 1.18)}" stroke="${shade(col, 0.55)}" stroke-width=".7"/>`
    + `<ellipse cx="${bx}" cy="${top}" rx="${rx - 3}" ry="${ry - 1.5}" fill="none" stroke="${shade(col, 0.8)}" stroke-width=".8"/>`;
}
function barrels() {
  return shadow(42, 17) + barrel(0.28, 0.26, 0.6, '#8b5a2b') + barrel(0.74, 0.34, 0.5, '#7d4f24') + barrel(0.38, 0.72, 0.52, '#94622f');
}

function rock() {
  return shadow(40, 14, 68)
    + '<path d="M16 66L22 44L38 30L58 28L76 40L84 62L66 74L34 76Z" fill="#8f9196"/>'
    + '<path d="M38 30L58 28L76 40L56 46L30 42Z" fill="#b3b5ba"/>'
    + '<path d="M56 46L76 40L84 62L66 74Z" fill="#6f7176"/>'
    + '<path d="M22 44L30 42L56 46L66 74L34 76L16 66Z" fill="#8f9196" opacity=".6"/>'
    + '<path d="M70 70L82 64L90 72L80 80L70 78Z" fill="#7d7f84"/>';
}

function palm() {
  const leaf = (d, c) => `<path d="${d}" fill="${c}" stroke="#2f6b2a" stroke-width=".8"/>`;
  return shadow(34, 12, 70)
    + '<ellipse cx="50" cy="68" rx="14" ry="5" fill="#d9c08a"/>'
    + '<path d="M46 68C47 50 50 34 57 20L62 22C56 36 53 52 54 68Z" fill="#9b7448" stroke="#6b4b2a" stroke-width=".8"/>'
    + '<g stroke="#6b4b2a" stroke-width=".8" opacity=".6"><path d="M47 60h7M48 52h7M50 44h6M52 36h6M55 28h5"/></g>'
    + leaf('M59 21C48 10 30 12 18 26C32 18 46 18 59 23Z', '#4caf50')
    + leaf('M59 21C70 8 86 10 94 24C82 16 70 16 60 23Z', '#43a047')
    + leaf('M59 21C52 26 40 34 34 50C44 38 52 30 60 24Z', '#5cbf60')
    + leaf('M60 21C68 28 76 38 80 52C72 40 66 32 59 24Z', '#3e9a42')
    + leaf('M58 20C56 12 60 4 70 2C64 8 62 14 61 21Z', '#66c46a')
    + '<circle cx="56" cy="25" r="3" fill="#6b4226"/><circle cx="61" cy="26" r="3" fill="#5a3720"/>';
}

function cactus() {
  const g = '#4f9a4a', d = '#2f6b2a';
  return shadow(30, 11, 70)
    + '<ellipse cx="50" cy="68" rx="16" ry="6" fill="#d8b77c"/>'
    + `<path d="M43 68V22a7 7 0 0 1 14 0V68Z" fill="${g}" stroke="${d}" stroke-width="1"/>`
    + `<path d="M43 48H35a6 6 0 0 1-6-6V32a4 4 0 0 1 8 0v8h6Z" fill="${g}" stroke="${d}" stroke-width="1"/>`
    + `<path d="M57 40h7v-10a4 4 0 0 1 8 0v12a6 6 0 0 1-6 6h-9Z" fill="${g}" stroke="${d}" stroke-width="1"/>`
    + `<path d="M50 18V66M46.5 24V66M53.5 24V66" stroke="${d}" stroke-width=".7" opacity=".55"/>`
    + '<circle cx="50" cy="15" r="3.2" fill="#e85d8a"/><circle cx="50" cy="15" r="1.2" fill="#ffd34d"/>';
}

function bush() {
  const c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  return shadow(40, 15, 66)
    + c(32, 54, 16, '#3e8e41') + c(68, 54, 16, '#3a8a3d') + c(50, 40, 20, '#4caf50')
    + c(40, 62, 15, '#43a047') + c(60, 62, 15, '#3e9a42')
    + c(44, 34, 7, '#6cc070') + c(60, 44, 5, '#6cc070') + c(34, 50, 5, '#5cb860')
    + c(56, 32, 2.4, '#e53935') + c(38, 46, 2.2, '#e53935') + c(66, 56, 2.4, '#e53935');
}

function chair() {
  const legs = [[0.16, 0.2], [0.76, 0.2], [0.16, 0.78], [0.76, 0.78]].map(([x, y]) => box(x, y, 0, 0.07, 0.07, 0.42, DARK_WOOD));
  return shadow(36, 14)
    + legs.join('')
    + box(0.16, 0.12, 0.42, 0.07, 0.07, 0.62, DARK_WOOD) // back posts
    + box(0.76, 0.12, 0.42, 0.07, 0.07, 0.62, DARK_WOOD)
    + box(0.23, 0.13, 0.62, 0.53, 0.05, 0.09, WOOD) // back rails
    + box(0.23, 0.13, 0.88, 0.53, 0.05, 0.14, WOOD)
    + box(0.12, 0.14, 0.42, 0.76, 0.74, 0.08, '#b5834f') // seat
    + box(0.17, 0.2, 0.5, 0.66, 0.62, 0.05, '#c0504a'); // cushion
}

function plant() {
  const [bx, by] = P(0.5, 0.5, 0), top = by - 0.42 * S, rx = 17, ry = 8.5;
  const leaf = (d, c) => `<path d="${d}" fill="${c}" stroke="#2f6b2a" stroke-width=".8" stroke-linejoin="round"/>`;
  const L = (dx, dy, w, c) => leaf(`M${bx} ${top}Q${bx + dx * 0.2 - w} ${top + dy * 0.6} ${bx + dx} ${top + dy}Q${bx + dx * 0.6 + w} ${top + dy * 0.2} ${bx} ${top}Z`, c);
  return shadow(26, 10, by)
    + `<path d="M${bx - rx} ${top}L${bx - rx * 0.72} ${by - 2}A${rx * 0.72} ${ry * 0.72} 0 0 0 ${bx + rx * 0.72} ${by - 2}L${bx + rx} ${top}Z" fill="#c8693f" stroke="#8a4425" stroke-width=".8"/>`
    + `<path d="M${bx - rx * 0.6} ${top + 4}L${bx - rx * 0.45} ${by - 4}" stroke="#fff" stroke-opacity=".2" stroke-width="4"/>`
    + `<ellipse cx="${bx}" cy="${top}" rx="${rx}" ry="${ry}" fill="#d97a4e" stroke="#8a4425" stroke-width=".8"/>`
    + `<ellipse cx="${bx}" cy="${top + 1}" rx="${rx - 3}" ry="${ry - 2}" fill="#4a3223"/>`
    + L(-36, 0, 7, '#43a047') + L(36, 2, 7, '#3e9a42') + L(-32, -18, 8, '#3e9a42') + L(32, -16, 8, '#3a8a3d')
    + L(-20, -38, 8, '#4caf50') + L(22, -36, 8, '#43a047') + L(-4, -48, 7, '#5cbf60') + L(8, -44, 6, '#66c46a');
}

function rug() {
  // an oval rug lying on the floor: in isometric view a circle is a 2:1 ellipse
  const e = (rx, f, extra = '') => `<ellipse cx="50" cy="62" rx="${rx}" ry="${rx / 2}" fill="${f}" ${extra}/>`;
  return e(44, '#7a2f2a') + e(42.5, '#b5524a') + e(35, '#e2b65c') + e(32, '#a8443d') + e(14, '#e2b65c') + e(10.5, '#2f4f7a')
    + '<g stroke="#e2b65c" stroke-width="1.4" opacity=".8"><path d="M50 46v-4M50 78v4M76 62h5M24 62h-5"/></g>';
}

function towel() {
  return box(0.16, 0.12, 0, 0.68, 0.25, 0.025, '#e85d5d')
    + box(0.16, 0.37, 0, 0.68, 0.26, 0.025, '#f7f3ea')
    + box(0.16, 0.63, 0, 0.68, 0.25, 0.025, '#3fa7d6');
}

function hammock() {
  const post = (x) => box(x, 0.44, 0, 0.08, 0.08, 0.78, DARK_WOOD);
  const [ax, ay] = P(0.08, 0.48, 0.66), [bx, by] = P(0.9, 0.48, 0.66);
  const [mx, my] = P(0.5, 0.5, -0.2);
  const fabric = `<path d="M${ax} ${ay - 3}Q${mx} ${my - 14} ${bx} ${by - 3}L${bx} ${by + 4}Q${mx} ${my + 8} ${ax} ${ay + 4}Z" fill="#e8a33d" stroke="#a86b1c" stroke-width="1"/>`;
  const stripe = (o, c) => `<path d="M${ax} ${ay + o}Q${mx} ${my - 4 + o * 1.6} ${bx} ${by + o}" fill="none" stroke="${c}" stroke-width="2.2"/>`;
  return shadow(42, 14) + post(0.02) + fabric + stripe(-1, '#c0392b') + stripe(2.5, '#f7f3ea') + post(0.88);
}

function hay() {
  const c = '#e2c35a';
  const line = (x) => {
    const a = P(x, 0.18, 0.4), b = P(x, 0.78, 0.4), d = P(x, 0.78, 0);
    return `<path d="M${a.join(' ')}L${b.join(' ')}L${d.join(' ')}" fill="none" stroke="#8a6a2a" stroke-width="1.4"/>`;
  };
  const straw = '<g stroke="#b8963a" stroke-width=".8" opacity=".7"><path d="M24 58l5 2M34 66l4 1M60 66l5-2M72 58l4-2M44 40l5 1M58 44l4-1M30 50l4 1"/></g>';
  return shadow(40, 16) + box(0.12, 0.18, 0, 0.76, 0.6, 0.4, c) + straw + line(0.36) + line(0.64);
}

function deckchair() {
  const xs = [0.24, 0.41, 0.58, 0.76];
  const cols = ['#3a7bd5', '#f4f1ea', '#3a7bd5'];
  const back = (i) => poly(cols[i], P(xs[i], 0.2, 0.66), P(xs[i + 1], 0.2, 0.66), P(xs[i + 1], 0.55, 0.2), P(xs[i], 0.55, 0.2));
  const seat = (i) => poly(shade(cols[i], 0.9), P(xs[i], 0.55, 0.2), P(xs[i + 1], 0.55, 0.2), P(xs[i + 1], 0.88, 0.25), P(xs[i], 0.88, 0.25));
  const rail = (x) => {
    const pp = [P(x, 0.18, 0.7), P(x, 0.55, 0.18), P(x, 0.9, 0.26)];
    const legs = [[P(x, 0.55, 0.18), P(x, 0.6, 0)], [P(x, 0.9, 0.26), P(x, 0.92, 0)], [P(x, 0.3, 0.52), P(x, 0.1, 0)]];
    return `<path d="M${pp.map((p) => p.join(' ')).join('L')}${legs.map(([a, b]) => `M${a.join(' ')}L${b.join(' ')}`).join('')}" fill="none" stroke="${WOOD}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  return shadow(34, 13) + rail(0.22) + [0, 1, 2].map(back).join('') + [0, 1, 2].map(seat).join('') + rail(0.78);
}

const DRAW = { chair, plant, rug, table, bed, shelf, crates, barrels, rock, palm, cactus, bush, towel, hammock, hay, deckchair };
const cache = new Map();

// SVG markup for a skin, or null when the skin is an emoji or CSS.
export function art(skin) {
  if (!DRAW[skin]) return null;
  if (!cache.has(skin)) cache.set(skin, `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${DRAW[skin]()}</svg>`);
  return cache.get(skin);
}
